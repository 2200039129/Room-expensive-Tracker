import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FiArrowLeft, 
  FiInfo, 
  FiMail, 
  FiCheckCircle, 
  FiLock,
  FiDollarSign,
  FiUsers,
  FiClock,
  FiBell,
  FiHeart
} from 'react-icons/fi';
import './Lg.css';
import { forgotPassword } from '../utils/api';

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [directResetLink, setDirectResetLink] = useState('');
  const [emailSentStatus, setEmailSentStatus] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    try {
      setIsLoading(true);
      setError('');
      
      const res = await forgotPassword(email.trim());
      if (res && res.success) {
        setSubmittedEmail(email.trim());
        if (res.resetLink) {
          setDirectResetLink(res.resetLink);
        }
        setEmailSentStatus(res.emailSent !== false);
        setSuccess(true);
      } else {
        setError(res?.error || 'Failed to send reset link. Please try again.');
      }
    } catch (err) {
      console.error('Forgot password error:', err);
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="split-container">
      {/* Left side - Forgot Password Form */}
      <div className="login-side">
        <button 
          onClick={() => navigate('/login')} 
          className="back-button"
          aria-label="Return to login page"
        >
          <FiArrowLeft className="back-icon" />
          <span>Back to Login</span>
        </button>

        <div className="login-card">
          <div className="login-header">
            <h2>Forgot Password? 🔑</h2>
            <p className="subtitle">
              Enter the email associated with your RoomExpense account and we will send you a link to reset your password.
            </p>
          </div>

          {error && (
            <div className="error-message">
              <FiInfo className="error-icon" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '16px',
              padding: '28px 24px',
              textAlign: 'center',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.08)',
              animation: 'fadeIn 0.3s ease-out'
            }}>
              <FiCheckCircle style={{ color: '#16a34a', fontSize: '42px', marginBottom: '14px' }} />
              <h3 style={{ color: '#15803d', fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>
                Password Reset Ready! 🔑
              </h3>
              <p style={{ color: '#374151', fontSize: '15px', lineHeight: '1.6', marginBottom: '18px' }}>
                {emailSentStatus ? (
                  <>We attempted to send a reset email to <strong>{submittedEmail}</strong>. You can check your inbox, or click the direct button below to reset your password immediately:</>
                ) : (
                  <>Password reset has been authorized for <strong>{submittedEmail}</strong>. Click the button below to set your new password:</>
                )}
              </p>

              {directResetLink && (
                <div style={{ marginBottom: '20px' }}>
                  <a
                    href={directResetLink}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      background: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
                      color: '#ffffff',
                      padding: '14px 24px',
                      fontSize: '15px',
                      fontWeight: '600',
                      textDecoration: 'none',
                      borderRadius: '10px',
                      boxShadow: '0 4px 12px rgba(79, 70, 229, 0.35)',
                      width: '100%',
                      boxSizing: 'border-box'
                    }}
                  >
                    <span>Click Here to Set New Password</span> ➔
                  </a>
                </div>
              )}

              <div style={{
                background: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '10px',
                padding: '12px 14px',
                fontSize: '13px',
                color: '#6b7280',
                marginBottom: '20px'
              }}>
                ⏳ The reset link will remain valid for <strong>1 hour</strong>.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  className="login-button"
                  onClick={() => navigate('/login')}
                  style={{ width: '100%' }}
                >
                  Return to Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSuccess(false);
                    setEmail('');
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#6366f1',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    padding: '8px'
                  }}
                >
                  Resend with a different email
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-group">
                <label htmlFor="email">
                  <div className="label-header">
                    <FiMail className="label-icon" />
                    <span>Registered Email Address</span>
                    <span className="required-badge">Required</span>
                  </div>
                </label>
                <div className="input-with-icon">
                  {!email && !isFocused && (
                    <FiMail className="input-icon" />
                  )}
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="Enter your registered email address"
                    required
                    disabled={isLoading}
                    autoComplete="email"
                    className={error && !email.includes('@') ? 'input-error' : ''}
                  />
                </div>
                <small className="input-hint">
                  We will send a password reset link to this email address
                </small>
              </div>

              <button
                type="submit"
                className={`login-button ${isLoading ? 'loading' : ''}`}
                disabled={isLoading}
                style={{ marginTop: '16px' }}
              >
                {isLoading ? (
                  <>
                    <span className="spinner" aria-hidden="true"></span>
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <span>Send Reset Link</span>
                )}
              </button>

              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <Link 
                  to="/login" 
                  style={{ 
                    color: '#6366f1', 
                    textDecoration: 'none', 
                    fontSize: '14px', 
                    fontWeight: '600',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <FiArrowLeft /> Remember your password? Sign in
                </Link>
              </div>
            </form>
          )}

          <div className="signup-prompt" style={{ marginTop: '32px' }}>
            <div className="divider">
              <span className="divider-text">Need an account?</span>
            </div>
            <p>
              Join thousands of roommates sharing expenses fairly. 
              <Link to="/signup" className="signup-link">
                Create Your Free Account
              </Link>
            </p>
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
            Security & Peace of Mind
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
          
          <div className="unique-features">
            <h4 className="section-title">
              <span className="title-underline">Safe & Encrypted</span>
            </h4>
            <div className="feature-grid">
              <div className="feature-card hover-grow">
                <div className="feature-card-icon-container">
                  <FiLock className="feature-card-icon" />
                </div>
                <h5>Secure Authentication</h5>
                <p>All passwords are encrypted with industry-standard bcrypt hashing. Your account credentials are completely protected.</p>
              </div>
              <div className="feature-card hover-grow">
                <div className="feature-card-icon-container">
                  <FiBell className="feature-card-icon" />
                </div>
                <h5>Verified Reset Links</h5>
                <p>One-time cryptographic reset tokens prevent unauthorized password changes and expire automatically after 60 minutes.</p>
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

export default ForgotPasswordPage;
