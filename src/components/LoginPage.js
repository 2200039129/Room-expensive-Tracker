import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FiArrowLeft, 
  FiInfo, 
  FiMail, 
  FiLock, 
  FiCheckCircle,
  FiDollarSign,
  FiUsers,
  FiClock,
  FiStar,
  FiPieChart,
  FiBell,
  FiHeart
} from 'react-icons/fi';
import { AiOutlineRocket } from 'react-icons/ai';
import './Lg.css';
import { API_URL } from '../constants/config';

const LoginPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  // Check if user is already logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
      const redirect = new URLSearchParams(window.location.search).get('redirect') || localStorage.getItem('pendingInviteRedirect') || '/dashboard';
      if (localStorage.getItem('pendingInviteRedirect')) localStorage.removeItem('pendingInviteRedirect');
      console.log('User already logged in, redirecting to:', redirect);
      navigate(redirect);
    }
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    if (error) setError('');
  };

  const handleFocus = (fieldName) => {
    setFocusedField(fieldName);
  };

  const handleBlur = () => {
    setFocusedField(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    // Enhanced validation messages
    if (!formData.email || !formData.password) {
      setError('Please complete all required fields to continue');
      setIsLoading(false);
      return;
    }
    
    if (!formData.email.includes('@')) {
      setError('Please enter a valid email address format (example@domain.com)');
      setIsLoading(false);
      return;
    }
    
    if (formData.password.length < 6) {
      setError('Password must contain at least 6 characters for security');
      setIsLoading(false);
      return;
    }
    
    try {
      console.log('Attempting secure authentication...');
      
      const response = await fetch(`${API_URL}/users/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password
        }),
      });
      
      console.log('Authentication response status:', response.status);
      
      // Handle non-JSON responses
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Server returned non-JSON response:', text);
        throw new Error('Authentication service temporarily unavailable. Please try again shortly.');
      }
      
      const data = await response.json();
      console.log('Authentication response data:', data);
      
      if (!response.ok) {
        throw new Error(data.error || `Authentication failed (Status: ${response.status})`);
      }
      
      if (!data.success) {
        throw new Error(data.error || 'The credentials provided do not match our records');
      }
      
      if (!data.data || !data.data.user || !data.data.token) {
        throw new Error('Secure authentication protocol error. Please contact support.');
      }
      
      // Save to localStorage with enhanced security note
      localStorage.setItem('user', JSON.stringify(data.data.user));
      localStorage.setItem('token', data.data.token);
      
      // Save remember me preference with comment
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true');
        console.log('Remember me preference saved for future sessions');
      } else {
        localStorage.removeItem('rememberMe');
      }
      
      console.log('Authentication successful! Redirecting...');
      const redirect = new URLSearchParams(window.location.search).get('redirect') || localStorage.getItem('pendingInviteRedirect') || '/dashboard';
      if (localStorage.getItem('pendingInviteRedirect')) {
        localStorage.removeItem('pendingInviteRedirect');
      }
      navigate(redirect);
      
    } catch (err) {
      console.error('Authentication error details:', err);
      if (err.message === 'Failed to fetch' || err.name === 'TypeError') {
        setError('Unable to reach the backend server (http://localhost:5001). Please check if the server is running.');
      } else {
        setError(err.message || 'Authentication failed. Please verify your credentials and try again. If the issue persists, contact support.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="split-container">
      {/* Left side - Secure Login Portal */}
      <div className="login-side">
        <div className="login-card">
          <button 
            className="back-button" 
            onClick={() => navigate('/Homepage')}
            aria-label="Return to homepage"
          >
            <FiArrowLeft /> back
          </button>
          
          <div className="login-header">
            <h2>Welcome Back 👋</h2>
            <p className="subtitle">
              Access your expense management dashboard to streamline shared living costs
            </p>
          </div>
          
          {error && (
            <div className="error-message">
              <FiInfo className="error-icon" />
              <span>{error}</span>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="email">
                <div className="label-header">
                  <FiMail className="label-icon" />
                  <span>Email Address</span>
                  <span className="required-badge">Required</span>
                </div>
              </label>
              <div className="input-with-icon">
                {!formData.email && focusedField !== 'email' && (
                  <FiMail className="input-icon" />
                )}
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onFocus={() => handleFocus('email')}
                  onBlur={handleBlur}
                  placeholder="Enter the email associated with your RoomExpense"
                  required
                  disabled={isLoading}
                  autoComplete="email"
                  aria-describedby="email-hint"
                  className={error && !formData.email.includes('@') ? 'input-error' : ''}
                />
              </div>
              <small id="email-hint" className="input-hint">
                Enter the email associated with your RoomExpense account
              </small>
            </div>
            
            <div className="form-group">
              <label htmlFor="password">
                <div className="label-header">
                  <FiLock className="label-icon" />
                  <span>Secure Password</span>
                  <span className="required-badge">Required</span>
                </div>
              </label>
              <div className="input-with-icon">
                {!formData.password && focusedField !== 'password' && (
                  <FiLock className="input-icon" />
                )}
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  onFocus={() => handleFocus('password')}
                  onBlur={handleBlur}
                  placeholder="Minimum 6 characters • Case sensitive • Your data is encrypted"
                  required
                  disabled={isLoading}
                  autoComplete="current-password"
                  aria-describedby="password-hint"
                  className={error && formData.password.length < 6 ? 'input-error' : ''}
                />
              </div>
              <small id="password-hint" className="input-hint">
                Minimum 6 characters • Case sensitive • Your data is encrypted
              </small>
            </div>
            
            <div className="form-options">
              <div className="remember-me">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isLoading}
                  aria-describedby="remember-hint"
                />
                <label htmlFor="remember">
                  Keep me signed in
                  <small id="remember-hint" className="option-hint">
                    Recommended for personal devices only
                  </small>
                </label>
              </div>
              
              <Link 
                to="/forgot-password" 
                className="forgot-password"
                aria-label="Reset your password"
              >
                Forgot password?
              </Link>
            </div>
            
            <button
              type="submit"
              className={`login-button ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
              aria-busy={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner" aria-hidden="true"></span>
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <AiOutlineRocket className="button-icon" />
                  <span>Access Dashboard</span>
                </>
              )}
            </button>
            
            <div className="security-note">
              <FiCheckCircle className="security-icon" />
              <span>Protected by 256-bit SSL encryption • GDPR Compliant</span>
            </div>
          </form>
          
          <div className="signup-prompt">
            <div className="divider">
              <span className="divider-text">New to RoomExpense?</span>
            </div>
            <p>
              Join thousands of professionals streamlining their shared expenses. 
              <Link to="/signup" className="signup-link">
                Create Your Free Account
              </Link>
            </p>
            <small className="signup-hint">
              No credit card required • 14-day free trial • Setup in 2 minutes
            </small>
          </div>
        </div>
      </div>
      
      {/* Right side - Showcase content */}
      <div className="info-side">
        <div className="info-content">
          <div className="info-logo">
            <span className="logo-highlight">Room</span>Expenses
          </div>
          
          <h3 className="headline">
            The Smarter Way to Split Expenses
          </h3>
          
          <div className="results-stats">
            <div className="stat-item glow-effect">
              <FiDollarSign className="stat-icon" />
              <div>
                <div className="stat-number">$1.4M+</div>
                <div className="stat-label">tracked weekly</div>
                <div className="stat-trend up">↑ 12% MoM</div>
              </div>
            </div>
            <div className="stat-item glow-effect">
              <FiUsers className="stat-icon" />
              <div>
                <div className="stat-number">23K+</div>
                <div className="stat-label">active groups</div>
                <div className="stat-trend up">↑ 8% MoM</div>
              </div>
            </div>
            <div className="stat-item glow-effect">
              <FiClock className="stat-icon" />
              <div>
                <div className="stat-number">7.2 hrs</div>
                <div className="stat-label">saved monthly</div>
                <div className="stat-trend up">↑ 15% MoM</div>
              </div>
            </div>
          </div>
          
          <div className="testimonial-card floating-card">
            <div className="testimonial-quote-icon">“</div>
            <div className="testimonial-content">
              "After 3 years of awkward money talks, RoomExpense gave us back our friendship. We saved 7+ hours/month and eliminated all financial tension. The auto-settle feature alone is worth the subscription."
            </div>
            <div className="testimonial-author">
              <div className="author-avatar" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>JD</div>
              <div className="author-info">
                <div className="author-name">Jamie D.</div>
                <div className="author-title">3-person household • Power User since 2025</div>
                <div className="author-rating">
                  {[...Array(5)].map((_, i) => (
                    <FiStar key={i} className="star-icon filled" />
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          <div className="unique-features">
            <h4 className="section-title">
              <span className="title-underline">Why Top Groups Choose Us</span>
            </h4>
            <div className="feature-grid">
              <div className="feature-card hover-grow">
                <div className="feature-card-icon-container">
                  <FiPieChart className="feature-card-icon" />
                </div>
                <h5>AI-Powered Splitting</h5>
                <p>Our algorithm learns your spending patterns to suggest fair splits, even for complex scenarios like vacations or shared groceries.</p>
                <div className="feature-badge">PATENT PENDING</div>
              </div>
              <div className="feature-card hover-grow">
                <div className="feature-card-icon-container">
                  <FiBell className="feature-card-icon" />
                </div>
                <h5>Relationship-Safe Reminders</h5>
                <p>Behavior-based nudges that get results without awkwardness. 92% payment rate before manual follow-up needed.</p>
              </div>
            </div>
          </div>
          
          <div className="trust-badges">
            <div className="trust-item">
              <FiLock /> Bank-Level Security
            </div>
            <div className="trust-item">
              <FiCheckCircle /> PCI Compliant
            </div>
            <div className="trust-item">
              <FiHeart /> Carbon Neutral
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
