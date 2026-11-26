import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FiArrowLeft, 
  FiInfo, 
  FiLock, 
  FiCheckCircle, 
  FiEye, 
  FiEyeOff,
  FiAlertTriangle,
  FiDollarSign,
  FiUsers,
  FiClock,
  FiHeart
} from 'react-icons/fi';
import './Lg.css';
import { verifyResetToken, resetPassword } from '../utils/api';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [verifying, setVerifying] = useState(true);
  const [userEmail, setUserEmail] = useState('');
  const [tokenError, setTokenError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const checkToken = async () => {
      if (!token) {
        setTokenError('The password reset link is missing a valid token.');
        setVerifying(false);
        return;
      }

      try {
        setVerifying(true);
        const res = await verifyResetToken(token);
        if (res && res.success) {
          setUserEmail(res.data?.email || '');
        } else {
          setTokenError(res?.error || 'This password reset link is invalid or has expired.');
        }
      } catch (err) {
        console.error('Verify reset token error:', err);
        setTokenError(err.message || 'Unable to verify reset link.');
      } finally {
        setVerifying(false);
      }
    };

    checkToken();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match. Please ensure both fields are identical.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await resetPassword({ token, password });

      if (res && res.success) {
        setSuccess(true);
      } else {
        setFormError(res?.error || 'Failed to update password. Please try again.');
      }
    } catch (err) {
      console.error('Reset password error:', err);
      setFormError(err.message || 'An error occurred while updating your password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="split-container">
      {/* Left side - Reset Password Form */}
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
          {verifying ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div className="spinner" style={{ margin: '0 auto 16px', width: '36px', height: '36px' }}></div>
              <h3 style={{ color: '#1f2937', marginBottom: '8px' }}>Verifying Reset Link</h3>
              <p style={{ color: '#6b7280', fontSize: '14px' }}>Please wait while we validate your security token...</p>
            </div>
          ) : tokenError ? (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '16px',
              padding: '32px 24px',
              textAlign: 'center',
              animation: 'fadeIn 0.3s ease-out'
            }}>
              <FiAlertTriangle style={{ color: '#ef4444', fontSize: '44px', marginBottom: '14px' }} />
              <h3 style={{ color: '#991b1b', fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>
                Invalid or Expired Link
              </h3>
              <p style={{ color: '#4b5563', fontSize: '15px', lineHeight: '1.6', marginBottom: '24px' }}>
                {tokenError}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  className="login-button"
                  onClick={() => navigate('/forgot-password')}
                  style={{ width: '100%' }}
                >
                  Request a New Link
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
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
                  Back to Login
                </button>
              </div>
            </div>
          ) : success ? (
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '16px',
              padding: '32px 24px',
              textAlign: 'center',
              animation: 'fadeIn 0.3s ease-out'
            }}>
              <FiCheckCircle style={{ color: '#16a34a', fontSize: '48px', marginBottom: '16px' }} />
              <h3 style={{ color: '#15803d', fontSize: '22px', fontWeight: '700', marginBottom: '10px' }}>
                Password Updated! 🎉
              </h3>
              <p style={{ color: '#374151', fontSize: '15px', lineHeight: '1.6', marginBottom: '24px' }}>
                Your password has been successfully reset. You can now use your new password to sign in to your RoomExpense account.
              </p>
              <button
                type="button"
                className="login-button"
                onClick={() => navigate('/login')}
                style={{ width: '100%' }}
              >
                Sign In Now
              </button>
            </div>
          ) : (
            <>
              <div className="login-header">
                <h2>Set New Password 🔒</h2>
                <p className="subtitle">
                  {userEmail 
                    ? `Create a strong, new password for ${userEmail}.`
                    : 'Create a strong, new password for your account.'
                  }
                </p>
              </div>

              {formError && (
                <div className="error-message">
                  <FiInfo className="error-icon" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="auth-form">
                {/* New Password */}
                <div className="form-group">
                  <label htmlFor="new-password">
                    <div className="label-header">
                      <FiLock className="label-icon" />
                      <span>New Password</span>
                      <span className="required-badge">Required</span>
                    </div>
                  </label>
                  <div className="input-with-icon" style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError('');
                      }}
                      placeholder="Minimum 6 characters"
                      required
                      disabled={isSubmitting}
                      style={{ paddingRight: '45px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: '#9ca3af',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '18px'
                      }}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                  <small className="input-hint">
                    Must be at least 6 characters long
                  </small>
                </div>

                {/* Confirm New Password */}
                <div className="form-group">
                  <label htmlFor="confirm-password">
                    <div className="label-header">
                      <FiLock className="label-icon" />
                      <span>Confirm New Password</span>
                      <span className="required-badge">Required</span>
                    </div>
                  </label>
                  <div className="input-with-icon" style={{ position: 'relative' }}>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirm-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (formError) setFormError('');
                      }}
                      placeholder="Re-enter your new password"
                      required
                      disabled={isSubmitting}
                      style={{ paddingRight: '45px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: '#9ca3af',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '18px'
                      }}
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                  <small className="input-hint">
                    Ensure both passwords match identically
                  </small>
                </div>

                <button
                  type="submit"
                  className={`login-button ${isSubmitting ? 'loading' : ''}`}
                  disabled={isSubmitting}
                  style={{ marginTop: '16px' }}
                >
                  {isSubmitting ? (
                    <>
                      <span className="spinner" aria-hidden="true"></span>
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Right side - Showcase content */}
      <div className="info-side">
        <div className="info-content">
          <div className="info-logo">
            <span className="logo-highlight">Room</span>Expenses
          </div>
          
          <h3 className="headline">
            Keeping Your Household Accounts Safe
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
              <span className="title-underline">Tips for a Strong Password</span>
            </h4>
            <div className="feature-grid">
              <div className="feature-card hover-grow">
                <div className="feature-card-icon-container">
                  <FiLock className="feature-card-icon" />
                </div>
                <h5>Mix Characters</h5>
                <p>Use a combination of uppercase letters, lowercase letters, numbers, and symbols for better protection.</p>
              </div>
              <div className="feature-card hover-grow">
                <div className="feature-card-icon-container">
                  <FiCheckCircle className="feature-card-icon" />
                </div>
                <h5>Unique to RoomExpense</h5>
                <p>Avoid reusing passwords from other online accounts to keep your shared expense ledger safe.</p>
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

export default ResetPasswordPage;
