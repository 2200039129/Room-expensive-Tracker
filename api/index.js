const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const winston = require('winston');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

require("dotenv").config();

const app = express();
const port = process.env.PORT || 5000;

// Resolve the public frontend base URL from env or incoming request headers
function getFrontendUrl(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const isLocalHost = !host || host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const envUrl = process.env.FRONTEND_URL ? process.env.FRONTEND_URL.replace(/\/+$/, '') : '';
  const envIsLocal = envUrl.includes('localhost') || envUrl.includes('127.0.0.1');

  if (envUrl && (isLocalHost || !envIsLocal)) {
    return envUrl;
  }
  if (host) {
    const protocol = req.headers['x-forwarded-proto'] || (isLocalHost ? 'http' : 'https');
    return `${protocol}://${host}`;
  }
  return 'http://localhost:3000';
}

const ALLOWED_SENDER_EMAIL = 'roomexpensivehub@gmail.com';

// Mail Transporter Configuration (strictly uses roomexpensivehub@gmail.com)
function getMailTransporter() {
  const envUser = (process.env.EMAIL_USER || '').trim().toLowerCase();
  if (envUser && envUser !== ALLOWED_SENDER_EMAIL) {
    return {
      error: `EMAIL_USER in environment variables is set to "${envUser}". Please update EMAIL_USER to "${ALLOWED_SENDER_EMAIL}" and set EMAIL_PASS to its 16-character Google App Password.`
    };
  }

  const emailPass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
  if (!emailPass) {
    return {
      error: `EMAIL_PASS is not configured. Please set EMAIL_PASS to the 16-character Google App Password for ${ALLOWED_SENDER_EMAIL}.`
    };
  }

  return {
    transporter: nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: {
        user: ALLOWED_SENDER_EMAIL,
        pass: emailPass
      }
    }),
    fromEmail: ALLOWED_SENDER_EMAIL
  };
}

async function sendEmail({ to, subject, html, label }) {
  const mailConfig = getMailTransporter();
  if (!mailConfig || mailConfig.error || !mailConfig.transporter) {
    return {
      success: false,
      error: mailConfig?.error || `Email service not configured for ${ALLOWED_SENDER_EMAIL}.`
    };
  }

  const mailOptions = {
    from: `"RoomExpense" <${mailConfig.fromEmail}>`,
    replyTo: mailConfig.fromEmail,
    to,
    subject,
    html
  };

  try {
    const info = await mailConfig.transporter.sendMail(mailOptions);
    logger.info(`${label} sent: ` + info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    logger.error('Nodemailer send error: ' + err.message);
    return { success: false, error: err.message };
  }
}

async function sendInvitationEmail(toEmail, inviterName, invitationLink) {
  return sendEmail({
    to: toEmail,
    subject: `${inviterName || 'A roommate'} invited you to join their household on ExpenseHub`,
    label: 'Invitation email',
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">ExpenseHub</h1>
          <p style="margin: 8px 0 0; font-size: 15px; opacity: 0.9;">Roommate Expense & Settlement Tracker</p>
        </div>
        <div style="padding: 32px 24px;">
          <h2 style="margin-top: 0; color: #1e293b; font-size: 20px;">You've been invited!</h2>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">
            <strong>${inviterName || 'Your roommate'}</strong> has invited you to join their household on ExpenseHub to easily track shared expenses, split bills, and settle balances.
          </p>
          <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin: 24px 0; border: 1px solid #e2e8f0; text-align: center;">
            <p style="margin: 0 0 16px; color: #64748b; font-size: 14px;">Click the button below to accept the invitation and join:</p>
            <a href="${invitationLink}" style="display: inline-block; background: #4f46e5; color: #ffffff; padding: 12px 28px; font-size: 15px; font-weight: 600; text-decoration: none; border-radius: 8px; box-shadow: 0 2px 4px rgba(79, 70, 229, 0.3);">
              Accept Invitation & Join
            </a>
          </div>
          <p style="color: #64748b; font-size: 13px; line-height: 1.5; margin-bottom: 8px;">
            Or copy and paste this link into your browser:
          </p>
          <p style="word-break: break-all; background: #f1f5f9; padding: 10px 12px; border-radius: 6px; font-size: 12px; color: #334155;">
            ${invitationLink}
          </p>
          <p style="color: #94a3b8; font-size: 13px; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
            ⚠️ This invitation link will expire in 7 days. If you did not expect this invitation, you can safely ignore this email.
          </p>
        </div>
      </div>
    `
  });
}

async function sendPasswordResetEmail(toEmail, userName, resetLink) {
  return sendEmail({
    to: toEmail,
    subject: 'Password Reset Request - RoomExpense',
    label: 'Password reset email',
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">RoomExpense</h1>
          <p style="margin: 8px 0 0; font-size: 15px; opacity: 0.9;">Password Reset Request</p>
        </div>
        <div style="padding: 32px 24px;">
          <h2 style="margin-top: 0; color: #1e293b; font-size: 20px;">Hello ${userName || 'there'},</h2>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">
            We received a request to reset the password for your RoomExpense account associated with <strong>${toEmail}</strong>.
          </p>
          <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin: 24px 0; border: 1px solid #e2e8f0; text-align: center;">
            <p style="margin: 0 0 16px; color: #64748b; font-size: 14px;">Click the button below to update your password:</p>
            <a href="${resetLink}" style="display: inline-block; background: #4f46e5; color: #ffffff; padding: 12px 28px; font-size: 15px; font-weight: 600; text-decoration: none; border-radius: 8px; box-shadow: 0 2px 4px rgba(79, 70, 229, 0.3);">
              Reset Password
            </a>
          </div>
          <p style="color: #64748b; font-size: 13px; line-height: 1.5; margin-bottom: 8px;">
            Or copy and paste this link into your browser:
          </p>
          <p style="word-break: break-all; background: #f1f5f9; padding: 10px 12px; border-radius: 6px; font-size: 12px; color: #334155;">
            ${resetLink}
          </p>
          <p style="color: #94a3b8; font-size: 13px; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
            ⚠️ This link will expire in 1 hour. If you did not request a password reset, you can safely ignore this email.
          </p>
        </div>
      </div>
    `
  });
}

// Logger configuration (Console only for serverless compatibility)
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Environment variables
const JWT_SECRET = process.env.JWT_SECRET || 'your-jwt-secret-key-change-this';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '37085501976-b54lfva9uchil1jq6boc6vt4jb1bqb5d.apps.googleusercontent.com';

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.options('*', cors()); // Handle preflight requests
app.use(bodyParser.json());

// Database connection
let pool;
let tablesCreated = false;

async function initializeDatabase() {
  if (pool) return pool;
  try {
    const dbHost = process.env.DB_HOST || 'gateway01.ap-northeast-1.prod.aws.tidbcloud.com';
    const dbPort = Number(process.env.DB_PORT) || 4000;
    const dbUser = process.env.DB_USER || '31TdG3Rfnhmo66i.root';
    const dbPassword = process.env.DB_PASSWORD || 'OM1ousc2YTMypwLy';
    const dbName = process.env.DB_NAME || 'test';
    const isCloudDb = dbHost && !dbHost.includes('localhost') && !dbHost.includes('127.0.0.1');

    pool = mysql.createPool({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      ssl: (isCloudDb || process.env.DB_SSL === 'true') ? {
        rejectUnauthorized: false
      } : undefined
    });

    // Test connection
    const connection = await pool.getConnection();
    logger.info('Database connected successfully');
    connection.release();

    // Create tables
    if (!tablesCreated) {
      await createTables();
      tablesCreated = true;
    }
    return pool;
  } catch (error) {
    logger.error('Database connection failed:', error);
    pool = null;
    throw error;
  }
}

async function createTables() {
  try {
    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        fullName VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255),
        googleId VARCHAR(255),
        age INT NULL,
        phone VARCHAR(50) NULL,
        gender VARCHAR(50) NULL,
        place VARCHAR(255) NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Ensure extra profile columns exist on existing users table
    try {
      const [userCols] = await pool.query('SHOW COLUMNS FROM users');
      const userColNames = userCols.map(c => c.Field);
      if (!userColNames.includes('age')) {
        await pool.query('ALTER TABLE users ADD COLUMN age INT NULL AFTER email');
        logger.info('Added age column to users table');
      }
      if (!userColNames.includes('phone')) {
        await pool.query('ALTER TABLE users ADD COLUMN phone VARCHAR(50) NULL AFTER age');
        logger.info('Added phone column to users table');
      }
      if (!userColNames.includes('gender')) {
        await pool.query('ALTER TABLE users ADD COLUMN gender VARCHAR(50) NULL AFTER phone');
        logger.info('Added gender column to users table');
      }
      if (!userColNames.includes('place')) {
        await pool.query('ALTER TABLE users ADD COLUMN place VARCHAR(255) NULL AFTER gender');
        logger.info('Added place column to users table');
      }
    } catch (colErr) {
      logger.warn('Error checking/adding users profile columns:', colErr);
    }

    // Roommates table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roommates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        userId INT NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_userId (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Check if expenses table exists and has splitAmong column
    const [tables] = await pool.query(`
      SHOW TABLES LIKE 'expenses'
    `);
    
    if (tables.length > 0) {
      // Check if splitAmong column exists
      const [columns] = await pool.query(`
        SHOW COLUMNS FROM expenses LIKE 'splitAmong'
      `);
      
      if (columns.length === 0) {
        // Add splitAmong column if it doesn't exist
        await pool.query(`
          ALTER TABLE expenses 
          ADD COLUMN splitAmong JSON AFTER date
        `);
        logger.info('Added splitAmong column to expenses table');
      }
    } else {
      // Create expenses table with splitAmong as JSON
      await pool.query(`
        CREATE TABLE IF NOT EXISTS expenses (
          id INT AUTO_INCREMENT PRIMARY KEY,
          description VARCHAR(255) NOT NULL,
          amount DECIMAL(10, 2) NOT NULL,
          paidBy INT NOT NULL,
          date DATE NOT NULL,
          splitAmong JSON,
          userId INT NOT NULL,
          createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (paidBy) REFERENCES roommates(id) ON DELETE CASCADE,
          FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
          INDEX idx_userId (userId),
          INDEX idx_paidBy (paidBy),
          INDEX idx_date (date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
    }

    // Settlements table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settlements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        fromId INT NOT NULL,
        toId INT NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        date DATE NOT NULL,
        userId INT NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (fromId) REFERENCES roommates(id) ON DELETE CASCADE,
        FOREIGN KEY (toId) REFERENCES roommates(id) ON DELETE CASCADE,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_userId (userId),
        INDEX idx_fromId (fromId),
        INDEX idx_toId (toId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Check if roommates table has email column
    try {
      const [roommateCols] = await pool.query("SHOW COLUMNS FROM roommates LIKE 'email'");
      if (roommateCols.length === 0) {
        await pool.query("ALTER TABLE roommates ADD COLUMN email VARCHAR(255) NULL AFTER name");
        logger.info('Added email column to roommates table');
      }
    } catch (colErr) {
      logger.error('Error checking/adding email column to roommates:', colErr);
    }

    // Invitations table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS invitations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        email VARCHAR(255) NOT NULL,
        token VARCHAR(255) NOT NULL UNIQUE,
        status ENUM('pending', 'accepted', 'expired', 'cancelled') DEFAULT 'pending',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expiresAt TIMESTAMP NOT NULL,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_userId (userId),
        INDEX idx_token (token)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Password Resets table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        email VARCHAR(255) NOT NULL,
        token VARCHAR(255) NOT NULL UNIQUE,
        used TINYINT(1) DEFAULT 0,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expiresAt TIMESTAMP NOT NULL,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_userId (userId),
        INDEX idx_token (token)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    logger.info('Database tables created/updated successfully');
  } catch (error) {
    logger.error('Error creating/updating tables:', error);
  }
}

// JWT Authentication Middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ 
        success: false,
        error: 'Access denied. No token provided.' 
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Verify user still exists in database
    const [users] = await pool.query(
      'SELECT id, fullName, email, age, phone, gender, place FROM users WHERE id = ?', 
      [decoded.id]
    );
    
    if (users.length === 0) {
      return res.status(401).json({ 
        success: false,
        error: 'User not found.' 
      });
    }

    req.user = users[0];
    next();
  } catch (error) {
    return res.status(403).json({ 
      success: false,
      error: 'Invalid or expired token.' 
    });
  }
};

// Lazy database initialization middleware
let dbInitPromise = null;
function ensureDatabase() {
  if (!dbInitPromise) {
    dbInitPromise = initializeDatabase().catch(err => {
      dbInitPromise = null; // allow retry on next request
      throw err;
    });
  }
  return dbInitPromise;
}

app.use(async (req, res, next) => {
  if (req.method === 'OPTIONS') return next();
  try {
    if (!pool) {
      await ensureDatabase();
    }
    next();
  } catch (err) {
    logger.error('Database middleware connection error:', err);
    return res.status(500).json({
      success: false,
      error: `Database connection failed (${err.code || err.message}). In TiDB Cloud, ensure 0.0.0.0/0 is added to IP Access List.`,
      details: err.message
    });
  }
});

// Helper function to parse splitAmong
const parseSplitAmong = (splitAmongData) => {
  try {
    if (!splitAmongData) return [];
    
    if (typeof splitAmongData === 'string') {
      return JSON.parse(splitAmongData);
    }
    
    if (Array.isArray(splitAmongData)) {
      return splitAmongData;
    }
    
    return [];
  } catch (error) {
    console.error('Error parsing splitAmong:', error);
    return [];
  }
};

// Routes
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Test database connection
app.get('/api/test-db', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [result] = await connection.query('SELECT 1 as test');
    connection.release();
    
    res.json({
      success: true,
      message: 'Database connected',
      data: result[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Database connection failed',
      details: error.message
    });
  }
});

// Test email configuration (Public check)
app.get('/api/test-email', async (req, res) => {
  const mailConfig = getMailTransporter();
  if (!mailConfig || mailConfig.error || !mailConfig.transporter) {
    return res.status(400).json({ 
      success: false, 
      error: mailConfig?.error || 'EMAIL_USER or EMAIL_PASS is not configured.' 
    });
  }
  try {
    await mailConfig.transporter.verify();
    res.json({ 
      success: true, 
      message: `SMTP Authentication successful for ${mailConfig.fromEmail}! Emails can now be sent.` 
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'SMTP verification failed: ' + err.message,
      hint: `Google rejected the login for ${mailConfig.fromEmail}. Please ensure 2-Step Verification is enabled and a valid 16-character App Password is set in EMAIL_PASS.`
    });
  }
});
// Get detailed splits with paid, owes, and net calculations

// Get detailed splits with paid, owes, and net calculations
// Get detailed splits with paid, owes, and net calculations
// Replace the /api/splits endpoint in your backend with this corrected version

app.get('/api/splits', authenticateToken, async (req, res) => {
  try {
    const [roommates] = await pool.query(
      'SELECT * FROM roommates WHERE userId = ? ORDER BY name ASC',
      [req.user.id]
    );
    
    const [expenses] = await pool.query(
      'SELECT * FROM expenses WHERE userId = ?',
      [req.user.id]
    );
    
    const [settlements] = await pool.query(
      'SELECT * FROM settlements WHERE userId = ?',
      [req.user.id]
    );

    // Initialize splits for all roommates
    const splits = {};
    roommates.forEach(roommate => {
      splits[roommate.id] = {
        id: roommate.id,
        name: roommate.name,
        paid: 0,
        owes: 0,
        net: 0,
        settledPaid: 0,
        settledReceived: 0
      };
    });

    // Calculate from expenses
    expenses.forEach(expense => {
      const amount = parseFloat(expense.amount) || 0;
      const paidById = parseInt(expense.paidBy);
      const splitAmongArray = parseSplitAmong(expense.splitAmong);
      const numericSplitAmong = splitAmongArray.map(id => parseInt(id));
      
      // Add to paid amount for payer
      if (splits[paidById]) {
        splits[paidById].paid += amount;
      }

      // Calculate what each roommate owes for this expense
      if (numericSplitAmong.length > 0) {
        const perPersonShare = amount / numericSplitAmong.length;
        
        numericSplitAmong.forEach(roommateId => {
          if (splits[roommateId]) {
            splits[roommateId].owes += perPersonShare;
          }
        });
      }
    });

    // Calculate initial net balance (before settlements)
    Object.values(splits).forEach(split => {
      split.net = split.paid - split.owes;
    });

    // Process settlements - adjust net balances
    // When someone settles a payment, it reduces their debt and increases the receiver's net
    settlements.forEach(settlement => {
      const fromId = parseInt(settlement.fromId);
      const toId = parseInt(settlement.toId);
      const amount = parseFloat(settlement.amount);
      
      // Person who pays settlement: their net balance increases (they owe less)
      if (splits[fromId]) {
        splits[fromId].net += amount;
        splits[fromId].settledPaid = (splits[fromId].settledPaid || 0) + amount;
      }
      
      // Person who receives settlement: their net balance decreases (they're owed less)
      if (splits[toId]) {
        splits[toId].net -= amount;
        splits[toId].settledReceived = (splits[toId].settledReceived || 0) + amount;
      }
    });

    // Round all values to 2 decimal places
    Object.values(splits).forEach(split => {
      split.paid = parseFloat(split.paid.toFixed(2));
      split.owes = parseFloat(split.owes.toFixed(2));
      split.net = parseFloat(split.net.toFixed(2));
      split.settledPaid = parseFloat((split.settledPaid || 0).toFixed(2));
      split.settledReceived = parseFloat((split.settledReceived || 0).toFixed(2));
    });

    // Convert to array for response
    const result = Object.values(splits);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Calculate splits error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error calculating splits' 
    });
  }
});
// User Registration
app.post('/api/users/register', async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    // Validation
    if (!fullName || !email || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'All fields are required' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false,
        error: 'Password must be at least 6 characters long' 
      });
    }

    // Check if user exists
    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE email = ?', 
      [email]
    );
    
    if (existingUsers.length > 0) {
      return res.status(400).json({ 
        success: false,
        error: 'User already exists with this email' 
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert user
    const [result] = await pool.query(
      'INSERT INTO users (fullName, email, password) VALUES (?, ?, ?)',
      [fullName, email, hashedPassword]
    );

    // Create token
    const token = jwt.sign(
      { id: result.insertId, email, fullName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: { 
        id: result.insertId, 
        fullName, 
        email 
      },
      token,
      data: { 
        user: { 
          id: result.insertId, 
          fullName, 
          email 
        },
        token 
      }
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error during registration' 
    });
  }
});

// User Login
app.post('/api/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'Email and password are required' 
      });
    }

    // Find user
    const [users] = await pool.query(
      'SELECT * FROM users WHERE email = ?', 
      [email]
    );
    
    if (users.length === 0) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid credentials' 
      });
    }

    const user = users[0];

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid credentials' 
      });
    }

    // Create token
    const token = jwt.sign(
      { id: user.id, email: user.email, fullName: user.fullName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: { 
        user: { 
          id: user.id, 
          fullName: user.fullName, 
          email: user.email 
        },
        token 
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error during login' 
    });
  }
});

// Request password reset (Public endpoint)
app.post(['/api/auth/forgot-password', '/api/forgot-password'], async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email address is required'
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [users] = await pool.query(
      'SELECT id, fullName, email FROM users WHERE LOWER(email) = ?',
      [cleanEmail]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No account found with this email address. Please check the email or sign up.'
      });
    }

    const user = users[0];
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

    // Mark previous unused tokens for this user as used
    await pool.query(
      'UPDATE password_resets SET used = 1 WHERE userId = ? AND used = 0',
      [user.id]
    );

    // Insert new reset token
    await pool.query(
      'INSERT INTO password_resets (userId, email, token, expiresAt) VALUES (?, ?, ?, ?)',
      [user.id, user.email, token, expiresAt]
    );

    const frontendUrl = getFrontendUrl(req);
    const resetLink = `${frontendUrl}/reset-password/${token}`;

    const mailResult = await sendPasswordResetEmail(user.email, user.fullName, resetLink);
    if (!mailResult.success) {
      logger.error('Password reset email sending failed:', mailResult.error);
      return res.status(500).json({
        success: false,
        error: `Google rejected sending the email: ${mailResult.error}. Google requires a 16-character App Password for roomexpensivehub@gmail.com.`
      });
    }

    res.json({
      success: true,
      message: 'A password reset link has been sent to your email address. Please check your inbox.'
    });
  } catch (error) {
    logger.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      error: 'An unexpected error occurred while processing your request.'
    });
  }
});

// Verify reset token (Public endpoint)
app.get(['/api/auth/verify-reset-token/:token', '/api/verify-reset-token/:token'], async (req, res) => {
  try {
    const { token } = req.params;
    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Reset token is required'
      });
    }

    const [records] = await pool.query(
      `SELECT r.id, r.userId, r.email, r.expiresAt, r.used, u.fullName
       FROM password_resets r
       JOIN users u ON r.userId = u.id
       WHERE r.token = ?`,
      [token]
    );

    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid password reset link.'
      });
    }

    const record = records[0];
    if (record.used) {
      return res.status(400).json({
        success: false,
        error: 'This password reset link has already been used. Please request a new one.'
      });
    }

    if (new Date(record.expiresAt) < new Date()) {
      return res.status(400).json({
        success: false,
        error: 'This password reset link has expired. Please request a new one.'
      });
    }

    res.json({
      success: true,
      data: {
        email: record.email,
        fullName: record.fullName
      }
    });
  } catch (error) {
    logger.error('Verify reset token error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify reset link'
    });
  }
});

// Reset password with token (Public endpoint)
app.post(['/api/auth/reset-password', '/api/reset-password'], async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({
        success: false,
        error: 'Token and new password are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long'
      });
    }

    const [records] = await pool.query(
      'SELECT id, userId, email, expiresAt, used FROM password_resets WHERE token = ?',
      [token]
    );

    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid password reset link.'
      });
    }

    const record = records[0];
    if (record.used) {
      return res.status(400).json({
        success: false,
        error: 'This reset link has already been used. Please request a new one.'
      });
    }

    if (new Date(record.expiresAt) < new Date()) {
      return res.status(400).json({
        success: false,
        error: 'This reset link has expired. Please request a new one.'
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Update password in users table
    await pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, record.userId]
    );

    // Mark reset token as used
    await pool.query(
      'UPDATE password_resets SET used = 1 WHERE id = ?',
      [record.id]
    );

    logger.info(`Password successfully reset for user ID ${record.userId} (${record.email})`);

    res.json({
      success: true,
      message: 'Your password has been successfully reset! You can now log in.'
    });
  } catch (error) {
    logger.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      error: 'An unexpected error occurred while resetting your password.'
    });
  }
});

// Get user profile
app.get('/api/users/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, fullName, email, age, phone, gender, place, createdAt FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({
      success: true,
      data: users.length > 0 ? users[0] : req.user
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

// Update user profile
app.put(['/api/users/profile', '/api/users/me'], authenticateToken, async (req, res) => {
  try {
    const { fullName, age, phone, gender, place } = req.body;

    if (fullName !== undefined && (!fullName || !fullName.trim())) {
      return res.status(400).json({ 
        success: false, 
        error: 'Name cannot be empty' 
      });
    }

    const updates = [];
    const values = [];

    if (fullName !== undefined) {
      updates.push('fullName = ?');
      values.push(fullName.trim());
    }
    if (age !== undefined) {
      updates.push('age = ?');
      values.push(age === '' || isNaN(parseInt(age)) ? null : parseInt(age));
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      values.push(phone !== null && phone !== undefined ? String(phone).trim() : null);
    }
    if (gender !== undefined) {
      updates.push('gender = ?');
      values.push(gender !== null && gender !== undefined ? String(gender).trim() : null);
    }
    if (place !== undefined) {
      updates.push('place = ?');
      values.push(place !== null && place !== undefined ? String(place).trim() : null);
    }

    if (updates.length > 0) {
      values.push(req.user.id);
      await pool.query(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }

    const [updatedUsers] = await pool.query(
      'SELECT id, fullName, email, age, phone, gender, place, createdAt FROM users WHERE id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUsers[0]
    });
  } catch (error) {
    logger.error('Update profile error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error updating profile' 
    });
  }
});

// Roommates Routes
app.get('/api/roommates', authenticateToken, async (req, res) => {
  try {
    const [roommates] = await pool.query(
      'SELECT * FROM roommates WHERE userId = ? ORDER BY name ASC',
      [req.user.id]
    );
    
    res.json({
      success: true,
      data: roommates
    });
  } catch (error) {
    logger.error('Get roommates error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

app.post('/api/roommates', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ 
        success: false,
        error: 'Roommate name is required' 
      });
    }

    const trimmedName = name.trim();

    // Check if roommate with the same name already exists for this user (case-insensitive)
    const [existing] = await pool.query(
      'SELECT id, name FROM roommates WHERE LOWER(TRIM(name)) = LOWER(?) AND userId = ?',
      [trimmedName, req.user.id]
    );

    if (existing && existing.length > 0) {
      return res.status(400).json({
        success: false,
        error: `A roommate named "${existing[0].name}" already exists`
      });
    }

    const [result] = await pool.query(
      'INSERT INTO roommates (name, userId) VALUES (?, ?)',
      [trimmedName, req.user.id]
    );

    res.status(201).json({
      success: true,
      message: 'Roommate added successfully',
      data: {
        id: result.insertId,
        name: trimmedName,
        userId: req.user.id
      }
    });
  } catch (error) {
    logger.error('Add roommate error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

app.delete('/api/roommates/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM roommates WHERE id = ? AND userId = ?',
      [id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Roommate not found' 
      });
    }

    res.json({
      success: true,
      message: 'Roommate deleted successfully'
    });
  } catch (error) {
    logger.error('Delete roommate error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

// Expenses Routes
app.get('/api/expenses', authenticateToken, async (req, res) => {
  try {
    const [expenses] = await pool.query(
      `SELECT e.*, r.name as paidByName 
       FROM expenses e 
       JOIN roommates r ON e.paidBy = r.id 
       WHERE e.userId = ? 
       ORDER BY e.date DESC, e.id DESC`,
      [req.user.id]
    );

    // Parse splitAmong from JSON string to array
    const parsedExpenses = expenses.map(expense => {
      const splitAmongArray = parseSplitAmong(expense.splitAmong);
      
      // Convert all IDs to numbers
      const numericSplitAmong = splitAmongArray.map(id => parseInt(id));
      
      return {
        ...expense,
        amount: parseFloat(expense.amount),
        date: expense.date.toISOString().split('T')[0],
        splitAmong: numericSplitAmong
      };
    });

    res.json({
      success: true,
      data: parsedExpenses
    });
  } catch (error) {
    logger.error('Get expenses error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

app.post('/api/expenses', authenticateToken, async (req, res) => {
  try {
    const { description, amount, paidBy, date, splitAmong } = req.body;

    // Validation
    if (!description || description.trim() === '') {
      return res.status(400).json({ 
        success: false,
        error: 'Description is required' 
      });
    }

    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Valid amount is required' 
      });
    }

    if (!paidBy) {
      return res.status(400).json({ 
        success: false,
        error: 'Paid by is required' 
      });
    }

    if (!date) {
      return res.status(400).json({ 
        success: false,
        error: 'Date is required' 
      });
    }

    // Ensure splitAmong is an array and convert IDs to numbers
    let splitAmongArray = Array.isArray(splitAmong) ? splitAmong : [];
    splitAmongArray = splitAmongArray.map(id => parseInt(id)).filter(id => !isNaN(id));
    
    // Validate that splitAmong is not empty
    if (splitAmongArray.length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Select at least one person to split with' 
      });
    }

    // Verify paidBy roommate belongs to user and exists
    const [roommates] = await pool.query(
      'SELECT id FROM roommates WHERE id = ? AND userId = ?',
      [paidBy, req.user.id]
    );

    if (roommates.length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid roommate selected' 
      });
    }

    // Store as JSON string
    const splitAmongJSON = JSON.stringify(splitAmongArray);

    const [result] = await pool.query(
      'INSERT INTO expenses (description, amount, paidBy, date, splitAmong, userId) VALUES (?, ?, ?, ?, ?, ?)',
      [description.trim(), parseFloat(amount), parseInt(paidBy), date, splitAmongJSON, req.user.id]
    );

    // Get the newly inserted expense with paidByName
    const [newExpense] = await pool.query(
      `SELECT e.*, r.name as paidByName 
       FROM expenses e 
       JOIN roommates r ON e.paidBy = r.id 
       WHERE e.id = ? AND e.userId = ?`,
      [result.insertId, req.user.id]
    );

    const formattedExpense = newExpense[0] ? {
      ...newExpense[0],
      amount: parseFloat(newExpense[0].amount),
      date: newExpense[0].date.toISOString().split('T')[0],
      splitAmong: splitAmongArray
    } : null;

    res.status(201).json({
      success: true,
      message: 'Expense added successfully',
      data: formattedExpense || {
        id: result.insertId,
        description: description.trim(),
        amount: parseFloat(amount),
        paidBy: parseInt(paidBy),
        date,
        splitAmong: splitAmongArray,
        userId: req.user.id
      }
    });
  } catch (error) {
    logger.error('Add expense error:', error);
    console.error('Full error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error while adding expense' 
    });
  }
});

// Delete all expenses for authenticated user
app.delete('/api/expenses', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM expenses WHERE userId = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      message: `All ${result.affectedRows} expenses deleted successfully`,
      deletedCount: result.affectedRows
    });
  } catch (error) {
    logger.error('Delete all expenses error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error deleting all expenses' 
    });
  }
});

app.delete('/api/expenses/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM expenses WHERE id = ? AND userId = ?',
      [id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Expense not found' 
      });
    }

    res.json({
      success: true,
      message: 'Expense deleted successfully'
    });
  } catch (error) {
    logger.error('Delete expense error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

// Settlements Routes
app.get('/api/settlements', authenticateToken, async (req, res) => {
  try {
    const [settlements] = await pool.query(
      `SELECT s.*, r1.name as fromName, r2.name as toName 
       FROM settlements s 
       JOIN roommates r1 ON s.fromId = r1.id 
       JOIN roommates r2 ON s.toId = r2.id 
       WHERE s.userId = ? 
       ORDER BY s.date DESC, s.id DESC`,
      [req.user.id]
    );
    
    // Format settlements
    const formattedSettlements = settlements.map(settlement => ({
      ...settlement,
      amount: parseFloat(settlement.amount),
      date: settlement.date.toISOString().split('T')[0]
    }));
    
    res.json({
      success: true,
      data: formattedSettlements
    });
  } catch (error) {
    logger.error('Get settlements error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

app.post('/api/settlements', authenticateToken, async (req, res) => {
  try {
    const { fromId, toId, amount, date } = req.body;

    if (!fromId || !toId) {
      return res.status(400).json({ 
        success: false,
        error: 'Both sender and receiver are required' 
      });
    }

    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Valid amount is required' 
      });
    }

    if (fromId === toId) {
      return res.status(400).json({ 
        success: false,
        error: 'Sender and receiver cannot be the same' 
      });
    }

    if (!date) {
      return res.status(400).json({ 
        success: false,
        error: 'Date is required' 
      });
    }

    // Verify roommates belong to user
    const [roommates] = await pool.query(
      'SELECT id FROM roommates WHERE id IN (?, ?) AND userId = ?',
      [fromId, toId, req.user.id]
    );

    if (roommates.length !== 2) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid roommates selected' 
      });
    }

    const [result] = await pool.query(
      'INSERT INTO settlements (fromId, toId, amount, date, userId) VALUES (?, ?, ?, ?, ?)',
      [parseInt(fromId), parseInt(toId), parseFloat(amount), date, req.user.id]
    );

    // Get the newly inserted settlement
    const [newSettlement] = await pool.query(
      `SELECT s.*, r1.name as fromName, r2.name as toName 
       FROM settlements s 
       JOIN roommates r1 ON s.fromId = r1.id 
       JOIN roommates r2 ON s.toId = r2.id 
       WHERE s.id = ? AND s.userId = ?`,
      [result.insertId, req.user.id]
    );

    const formattedSettlement = newSettlement[0] ? {
      ...newSettlement[0],
      amount: parseFloat(newSettlement[0].amount),
      date: newSettlement[0].date.toISOString().split('T')[0]
    } : null;

    res.status(201).json({
      success: true,
      message: 'Settlement added successfully',
      data: formattedSettlement || {
        id: result.insertId,
        fromId: parseInt(fromId),
        toId: parseInt(toId),
        amount: parseFloat(amount),
        date,
        userId: req.user.id
      }
    });
  } catch (error) {
    logger.error('Add settlement error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error while adding settlement' 
    });
  }
});

// Get balances
app.get('/api/balances', authenticateToken, async (req, res) => {
  try {
    const [roommates] = await pool.query(
      'SELECT * FROM roommates WHERE userId = ?',
      [req.user.id]
    );
    
    const [expenses] = await pool.query(
      'SELECT * FROM expenses WHERE userId = ?',
      [req.user.id]
    );
    
    const [settlements] = await pool.query(
      'SELECT * FROM settlements WHERE userId = ?',
      [req.user.id]
    );

    const balances = {};
    roommates.forEach(roommate => {
      balances[roommate.id] = 0;
    });

    // Calculate from expenses
    expenses.forEach(expense => {
      const splitAmongArray = parseSplitAmong(expense.splitAmong);
      const numericSplitAmong = splitAmongArray.map(id => parseInt(id));
      
      const totalShares = numericSplitAmong.length;
      
      if (totalShares > 0) {
        const shareValue = parseFloat(expense.amount) / totalShares;
        
        numericSplitAmong.forEach(roommateId => {
          if (roommateId === parseInt(expense.paidBy)) {
            balances[roommateId] += parseFloat(expense.amount) - shareValue;
          } else {
            balances[roommateId] -= shareValue;
          }
        });
      }
    });

    // Adjust from settlements
    settlements.forEach(settlement => {
      const fromId = parseInt(settlement.fromId);
      const toId = parseInt(settlement.toId);
      const amount = parseFloat(settlement.amount);
      
      balances[fromId] -= amount;
      balances[toId] += amount;
    });

    const result = roommates.map(roommate => ({
      id: roommate.id,
      name: roommate.name,
      balance: parseFloat(balances[roommate.id] || 0).toFixed(2)
    }));

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Calculate balances error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

// Google Authentication
app.post('/api/users/google-auth', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ 
        success: false,
        error: 'Google token is required' 
      });
    }

    const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name } = payload;

    if (!email) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid Google token' 
      });
    }

    // Check if user exists
    const [existingUsers] = await pool.query(
      'SELECT * FROM users WHERE googleId = ? OR email = ?',
      [googleId, email]
    );

    let user;
    if (existingUsers.length > 0) {
      user = existingUsers[0];
      
      // Update Google ID if missing
      if (!user.googleId) {
        await pool.query(
          'UPDATE users SET googleId = ? WHERE id = ?',
          [googleId, user.id]
        );
      }
    } else {
      // Create new user
      const [result] = await pool.query(
        'INSERT INTO users (fullName, email, googleId) VALUES (?, ?, ?)',
        [name, email, googleId]
      );
      
      user = {
        id: result.insertId,
        fullName: name,
        email,
        googleId
      };
    }

    // Create JWT token
    const jwtToken = jwt.sign(
      { id: user.id, email: user.email, fullName: user.fullName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Google authentication successful',
      data: { 
        user: { 
          id: user.id, 
          fullName: user.fullName, 
          email: user.email 
        },
        token: jwtToken 
      }
    });
  } catch (error) {
    logger.error('Google auth error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Google authentication failed' 
    });
  }
});

// Dashboard Statistics
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const [totalExpenses] = await pool.query(
      'SELECT SUM(amount) as total FROM expenses WHERE userId = ?',
      [req.user.id]
    );
    
    const [totalRoommates] = await pool.query(
      'SELECT COUNT(*) as count FROM roommates WHERE userId = ?',
      [req.user.id]
    );
    
    const [expenseCount] = await pool.query(
      'SELECT COUNT(*) as count FROM expenses WHERE userId = ?',
      [req.user.id]
    );
    
    const [recentExpenses] = await pool.query(
      `SELECT e.*, r.name as paidByName 
       FROM expenses e 
       JOIN roommates r ON e.paidBy = r.id 
       WHERE e.userId = ? 
       ORDER BY e.date DESC 
       LIMIT 5`,
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        totalExpenses: parseFloat(totalExpenses[0]?.total || 0),
        totalRoommates: totalRoommates[0]?.count || 0,
        expenseCount: expenseCount[0]?.count || 0,
        recentExpenses: recentExpenses.map(expense => ({
          ...expense,
          amount: parseFloat(expense.amount),
          date: expense.date.toISOString().split('T')[0],
          splitAmong: parseSplitAmong(expense.splitAmong)
        }))
      }
    });
  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Server error' 
    });
  }
});

// ==========================================
// INVITATIONS API ENDPOINTS
// ==========================================

// Get all invitations sent by current user
app.get('/api/invitations', authenticateToken, async (req, res) => {
  try {
    const [invites] = await pool.query(
      'SELECT * FROM invitations WHERE userId = ? ORDER BY createdAt DESC',
      [req.user.id]
    );

    const frontendUrl = getFrontendUrl(req);
    const now = new Date();

    const formattedInvites = invites.map(inv => {
      const isExpired = now > new Date(inv.expiresAt);
      const status = (isExpired && inv.status === 'pending') ? 'expired' : inv.status;
      const isoCreated = new Date(inv.createdAt).toISOString();
      const isoExpires = new Date(inv.expiresAt).toISOString();

      return {
        id: inv.id,
        userId: inv.userId,
        email: inv.email,
        token: inv.token,
        status,
        createdAt: isoCreated,
        created_at: isoCreated,
        expiresAt: isoExpires,
        expires_at: isoExpires,
        invitationLink: `${frontendUrl}/accept-invitation/${inv.token}`
      };
    });

    res.json({
      success: true,
      data: formattedInvites
    });
  } catch (error) {
    logger.error('Get invitations error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error retrieving invitations' 
    });
  }
});

// Create and send an invitation
app.post('/api/invitations', authenticateToken, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim() || !email.includes('@')) {
      return res.status(400).json({ 
        success: false, 
        error: 'Please provide a valid email address' 
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Prevent inviting self
    if (cleanEmail === req.user.email.toLowerCase()) {
      return res.status(400).json({ 
        success: false, 
        error: 'You cannot invite yourself' 
      });
    }

    // Check if already a roommate in this user's group
    const [existingRoommates] = await pool.query(
      'SELECT id, name FROM roommates WHERE userId = ? AND (LOWER(email) = ? OR LOWER(name) = ?)',
      [req.user.id, cleanEmail, cleanEmail]
    );

    if (existingRoommates.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'This person is already a roommate in your household' 
      });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const frontendUrl = getFrontendUrl(req);
    const invitationLink = `${frontendUrl}/accept-invitation/${token}`;

    // Check if there is an active pending invite
    const [existingInvites] = await pool.query(
      'SELECT id FROM invitations WHERE userId = ? AND LOWER(email) = ? AND status = "pending" AND expiresAt > NOW()',
      [req.user.id, cleanEmail]
    );

    let inviteId;
    if (existingInvites.length > 0) {
      inviteId = existingInvites[0].id;
      await pool.query(
        'UPDATE invitations SET token = ?, expiresAt = ?, createdAt = NOW() WHERE id = ?',
        [token, expiresAt, inviteId]
      );
    } else {
      const [insertResult] = await pool.query(
        'INSERT INTO invitations (userId, email, token, status, expiresAt) VALUES (?, ?, ?, "pending", ?)',
        [req.user.id, cleanEmail, token, expiresAt]
      );
      inviteId = insertResult.insertId;
    }

    // Attempt to send email
    const emailResult = await sendInvitationEmail(cleanEmail, req.user.fullName, invitationLink);

    const nowIso = new Date().toISOString();
    const expiresIso = expiresAt.toISOString();

    const responseInvite = {
      id: inviteId,
      userId: req.user.id,
      email: cleanEmail,
      token,
      status: 'pending',
      createdAt: nowIso,
      created_at: nowIso,
      expiresAt: expiresIso,
      expires_at: expiresIso,
      invitationLink,
      emailSent: emailResult.success
    };

    res.status(201).json({
      success: true,
      message: emailResult.success 
        ? `Invitation sent successfully to ${cleanEmail}!`
        : `Invitation created! Automated email could not be delivered (Email SMTP not authenticated). Please share the direct invitation link.`,
      emailSent: emailResult.success,
      emailError: emailResult.error || null,
      invitationLink,
      data: responseInvite
    });
  } catch (error) {
    logger.error('Create invitation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error creating invitation' 
    });
  }
});

// Resend an invitation
app.post('/api/invitations/:id/resend', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [invites] = await pool.query(
      'SELECT * FROM invitations WHERE id = ? AND userId = ?',
      [id, req.user.id]
    );

    if (invites.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Invitation not found' 
      });
    }

    const invite = invites[0];
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const frontendUrl = getFrontendUrl(req);
    const invitationLink = `${frontendUrl}/accept-invitation/${token}`;

    await pool.query(
      'UPDATE invitations SET token = ?, expiresAt = ?, status = "pending", createdAt = NOW() WHERE id = ?',
      [token, expiresAt, id]
    );

    const emailResult = await sendInvitationEmail(invite.email, req.user.fullName, invitationLink);

    res.json({
      success: true,
      message: emailResult.success 
        ? `Invitation email resent to ${invite.email}!`
        : `Invitation renewed! Please copy and share the direct link.`,
      emailSent: emailResult.success,
      emailError: emailResult.error || null,
      invitationLink,
      token,
      expiresAt: expiresAt.toISOString(),
      data: {
        id: invite.id,
        userId: req.user.id,
        email: invite.email,
        token,
        status: 'pending',
        invitationLink,
        expiresAt: expiresAt.toISOString(),
        emailSent: emailResult.success
      }
    });
  } catch (error) {
    logger.error('Resend invitation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error resending invitation' 
    });
  }
});

// Cancel / delete an invitation
app.delete('/api/invitations/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM invitations WHERE id = ? AND userId = ?',
      [id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Invitation not found' 
      });
    }

    res.json({
      success: true,
      message: 'Invitation cancelled successfully'
    });
  } catch (error) {
    logger.error('Cancel invitation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error cancelling invitation' 
    });
  }
});

// Verify invitation token (Public endpoint)
app.get('/api/invitations/verify/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const [invites] = await pool.query(
      `SELECT i.*, u.fullName as inviterName, u.email as inviterEmail 
       FROM invitations i 
       JOIN users u ON i.userId = u.id 
       WHERE i.token = ?`,
      [token]
    );

    if (invites.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Invitation not found or link has expired' 
      });
    }

    const invite = invites[0];
    const isExpired = new Date() > new Date(invite.expiresAt);
    const isValid = !isExpired && invite.status === 'pending';

    res.json({
      success: true,
      data: {
        id: invite.id,
        inviterName: invite.inviterName,
        inviterEmail: invite.inviterEmail,
        inviteeEmail: invite.email,
        status: invite.status,
        expiresAt: invite.expiresAt,
        isExpired,
        isValid
      }
    });
  } catch (error) {
    logger.error('Verify invitation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error verifying invitation' 
    });
  }
});

// Accept invitation (Protected - requires logging in)
app.post('/api/invitations/accept/:token', authenticateToken, async (req, res) => {
  try {
    const { token } = req.params;

    const [invites] = await pool.query(
      `SELECT i.*, u.fullName as inviterName, u.email as inviterEmail 
       FROM invitations i 
       JOIN users u ON i.userId = u.id 
       WHERE i.token = ?`,
      [token]
    );

    if (invites.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Invitation not found or link has expired' 
      });
    }

    const invite = invites[0];

    if (invite.status === 'accepted') {
      return res.status(400).json({ 
        success: false, 
        error: 'This invitation has already been accepted' 
      });
    }

    if (new Date() > new Date(invite.expiresAt)) {
      return res.status(400).json({ 
        success: false, 
        error: 'This invitation has expired. Please ask the host for a new invite.' 
      });
    }

    // 1. Add accepting user to inviter's roommates list (if not already added)
    const [existingInOwner] = await pool.query(
      'SELECT id FROM roommates WHERE userId = ? AND (LOWER(email) = ? OR LOWER(name) = ?)',
      [invite.userId, req.user.email.toLowerCase(), req.user.fullName.toLowerCase()]
    );

    if (existingInOwner.length === 0) {
      await pool.query(
        'INSERT INTO roommates (name, email, userId) VALUES (?, ?, ?)',
        [req.user.fullName, req.user.email, invite.userId]
      );
    }

    // 2. Also ensure inviter is present in accepting user's roommates list
    const [existingInAcceptor] = await pool.query(
      'SELECT id FROM roommates WHERE userId = ? AND (LOWER(email) = ? OR LOWER(name) = ?)',
      [req.user.id, invite.inviterEmail.toLowerCase(), invite.inviterName.toLowerCase()]
    );

    if (existingInAcceptor.length === 0) {
      await pool.query(
        'INSERT INTO roommates (name, email, userId) VALUES (?, ?, ?)',
        [invite.inviterName, invite.inviterEmail, req.user.id]
      );
    }

    // 3. Mark invitation as accepted
    await pool.query(
      'UPDATE invitations SET status = "accepted" WHERE id = ?',
      [invite.id]
    );

    res.json({
      success: true,
      message: `Congratulations! You have joined ${invite.inviterName}'s household!`
    });
  } catch (error) {
    logger.error('Accept invitation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error accepting invitation' 
    });
  }
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ 
    success: false,
    error: 'API endpoint not found' 
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ 
    success: false,
    error: 'Internal server error' 
  });
});

// Start server (only when executed directly with node, not in Vercel serverless)
if (!process.env.VERCEL && require.main === module) {
  app.listen(port, '0.0.0.0', () => {
    logger.info(`Server running on port ${port}`);
    logger.info(`API Base URL: http://localhost:${port}/api`);
  });
}

// Export serverless handler for Vercel
module.exports = (req, res) => {
  // Ensure route has /api prefix for Express routing
  if (!req.url.startsWith('/api')) {
    req.url = '/api' + req.url;
  }
  return app(req, res);
};
