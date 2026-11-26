import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  FaHome, 
  FaCheckCircle, 
  FaExclamationTriangle, 
  FaClock, 
  FaUserCheck, 
  FaArrowRight, 
  FaSpinner, 
  FaUserPlus, 
  FaSignInAlt,
  FaShieldAlt,
  FaReceipt,
  FaUsers
} from 'react-icons/fa';
import { verifyInvitationToken, acceptInvitation } from '../utils/api';
import './AcceptInvitationPage.css';

const AcceptInvitationPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [inviteData, setInviteData] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Check current logged-in user
  const [currentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const checkToken = async () => {
      if (!token || token === 'undefined' || token === 'null') {
        setError('The invitation link appears to be incomplete or missing a valid token. Please copy a new link directly from the household dashboard.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const result = await verifyInvitationToken(token);

        if (result && result.success) {
          setInviteData(result.data);
        } else {
          setError(result?.error || 'Invitation not found or link has expired.');
        }
      } catch (err) {
        console.error('Verify token error:', err);
        setError(err.message || 'Unable to verify invitation link.');
      } finally {
        setLoading(false);
      }
    };

    checkToken();
  }, [token]);

  const handleAccept = async () => {
    if (!currentUser) {
      // Save redirect before redirecting to login
      localStorage.setItem('pendingInviteRedirect', `/accept-invitation/${token}`);
      navigate(`/login?redirect=/accept-invitation/${token}`);
      return;
    }

    try {
      setAccepting(true);
      setError(null);
      const res = await acceptInvitation(token);

      if (res && res.success) {
        setSuccessMessage(res.message || 'You have successfully joined the household!');
        setTimeout(() => {
          navigate('/dashboard');
        }, 2500);
      } else {
        throw new Error(res?.error || 'Failed to accept invitation');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while accepting the invitation.');
    } finally {
      setAccepting(false);
    }
  };

  const getDaysLeft = (expiryDate) => {
    if (!expiryDate) return 7;
    const now = new Date();
    const expiry = new Date(expiryDate);
    if (isNaN(expiry.getTime())) return 7;
    const diffTime = expiry - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  return (
    <div className="accept-invite-page">
      {/* Background styling elements */}
      <div className="accept-bg-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
      </div>

      <div className="accept-card-wrapper">
        <div className="accept-brand">
          <div className="brand-logo">
            <FaHome className="brand-icon" />
          </div>
          <h1>ExpenseHub</h1>
          <p>Household Expense & Settlement Sharing</p>
        </div>

        <div className="accept-card">
          {loading ? (
            <div className="accept-state loading-state">
              <FaSpinner className="spin state-icon" />
              <h3>Verifying invitation...</h3>
              <p>Please wait while we check your secure invitation link.</p>
            </div>
          ) : successMessage ? (
            <div className="accept-state success-state">
              <div className="success-icon-wrap">
                <FaCheckCircle className="state-icon text-success" />
              </div>
              <h2>Welcome to the Household!</h2>
              <p className="state-desc">{successMessage}</p>
              <div className="success-notice">
                <FaUserCheck /> You've been linked to {inviteData?.inviterName || 'the group'}. All shared expenses and balances are now synced!
              </div>
              <button 
                type="button" 
                className="btn-accept-action primary"
                onClick={() => navigate('/dashboard')}
              >
                Go to Dashboard Now <FaArrowRight />
              </button>
            </div>
          ) : error ? (
            <div className="accept-state error-state">
              <div className="error-icon-wrap">
                <FaExclamationTriangle className="state-icon text-danger" />
              </div>
              <h2>Invalid Invitation</h2>
              <p className="state-desc">{error}</p>
              <div className="state-actions">
                <Link to="/homepage" className="btn-accept-action secondary">
                  Return to Home
                </Link>
                <Link to="/login" className="btn-accept-action primary">
                  Go to Login
                </Link>
              </div>
            </div>
          ) : inviteData?.status === 'accepted' ? (
            <div className="accept-state info-state">
              <div className="info-icon-wrap">
                <FaCheckCircle className="state-icon text-info" />
              </div>
              <h2>Already Accepted</h2>
              <p className="state-desc">
                This invitation to join <strong>{inviteData.inviterName}</strong>'s household has already been accepted!
              </p>
              <button 
                type="button" 
                className="btn-accept-action primary"
                onClick={() => navigate('/dashboard')}
              >
                Go to Dashboard <FaArrowRight />
              </button>
            </div>
          ) : inviteData?.isExpired ? (
            <div className="accept-state warning-state">
              <div className="warning-icon-wrap">
                <FaClock className="state-icon text-warning" />
              </div>
              <h2>Invitation Expired</h2>
              <p className="state-desc">
                This invitation link expired on {new Date(inviteData.expiresAt).toLocaleDateString()}.
              </p>
              <p className="state-sub">
                Please contact <strong>{inviteData.inviterName}</strong> ({inviteData.inviterEmail}) to request a new invitation link.
              </p>
              <Link to="/homepage" className="btn-accept-action secondary">
                Back to Home
              </Link>
            </div>
          ) : (
            /* Active valid pending invitation */
            <div className="invite-content">
              <div className="invite-header-badge">
                <FaShieldAlt /> Secure Household Invitation
              </div>

              <div className="inviter-profile">
                <div className="inviter-avatar">
                  {(inviteData?.inviterName || 'U').charAt(0).toUpperCase()}
                </div>
                <div className="inviter-info">
                  <h3>{inviteData?.inviterName}</h3>
                  <span className="inviter-email">{inviteData?.inviterEmail}</span>
                  <span className="inviter-tag">Household Owner</span>
                </div>
              </div>

              <div className="invite-message-box">
                <p>
                  You've been invited to join <strong>{inviteData?.inviterName}'s</strong> household group on ExpenseHub.
                </p>
                <div className="invite-details-list">
                  <div className="detail-item">
                    <span className="detail-label">Invited Email:</span>
                    <span className="detail-val">{inviteData?.inviteeEmail}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Time Remaining:</span>
                    <span className="detail-val expiry-active">
                      <FaClock /> {getDaysLeft(inviteData?.expiresAt)} days left to join
                    </span>
                  </div>
                </div>
              </div>

              <div className="features-preview">
                <div className="feature-pill">
                  <FaUsers /> Split Household Bills
                </div>
                <div className="feature-pill">
                  <FaReceipt /> Track Shared Groceries & Rent
                </div>
                <div className="feature-pill">
                  <FaCheckCircle /> One-Click Settle Up
                </div>
              </div>

              {currentUser ? (
                /* User is logged in */
                <div className="current-user-section">
                  {currentUser.email?.toLowerCase() === inviteData?.inviterEmail?.toLowerCase() ? (
                    <div className="host-warning-badge">
                      <span>👑 You are currently logged in as the Host ({currentUser.fullName})</span>
                      <p>
                        To accept this invitation as <strong>{inviteData?.inviteeEmail}</strong>, create or log in to that account:
                      </p>
                      <button 
                        type="button" 
                        className="btn-accept-action primary full-width"
                        onClick={() => {
                          localStorage.removeItem('token');
                          localStorage.removeItem('user');
                          navigate(`/signup?email=${encodeURIComponent(inviteData?.inviteeEmail || '')}&redirect=/accept-invitation/${token}`);
                        }}
                      >
                        <FaUserPlus /> Register as {inviteData?.inviteeEmail}
                      </button>
                      <button 
                        type="button" 
                        className="btn-accept-action secondary full-width"
                        style={{ marginTop: '8px' }}
                        onClick={() => {
                          localStorage.removeItem('token');
                          localStorage.removeItem('user');
                          navigate(`/login?redirect=/accept-invitation/${token}`);
                        }}
                      >
                        <FaSignInAlt /> Log In as {inviteData?.inviteeEmail}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="user-logged-badge">
                        <span>Joining as:</span>
                        <strong>{currentUser.fullName}</strong>
                        <span className="user-email-pill">({currentUser.email})</span>
                      </div>

                      <button 
                        type="button" 
                        className="btn-accept-action primary full-width"
                        onClick={handleAccept}
                        disabled={accepting}
                      >
                        {accepting ? (
                          <>
                            <FaSpinner className="spin" /> Joining Household...
                          </>
                        ) : (
                          <>
                            <FaUserCheck /> Accept Invitation & Join
                          </>
                        )}
                      </button>

                      <div className="switch-account-option">
                        <button
                          type="button"
                          className="btn-switch-account"
                          onClick={() => {
                            localStorage.removeItem('token');
                            localStorage.removeItem('user');
                            navigate(`/signup?email=${encodeURIComponent(inviteData?.inviteeEmail || '')}&redirect=/accept-invitation/${token}`);
                          }}
                        >
                          <FaUserPlus /> Not {currentUser.fullName}? Register as {inviteData?.inviteeEmail}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                /* User is NOT logged in */
                <div className="auth-required-section">
                  <p className="auth-prompt">
                    Please log in or create an account to accept this invitation and sync with your roommates.
                  </p>

                  <div className="auth-button-group">
                    <Link 
                      to={`/login?redirect=/accept-invitation/${token}`}
                      className="btn-accept-action primary"
                    >
                      <FaSignInAlt /> Log In to Accept
                    </Link>
                    <Link 
                      to={`/signup?redirect=/accept-invitation/${token}&email=${encodeURIComponent(inviteData?.inviteeEmail || '')}`}
                      className="btn-accept-action secondary"
                    >
                      <FaUserPlus /> Create New Account
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="accept-footer">
          <p>© 2026 ExpenseHub. Safe, transparent shared expense management.</p>
        </div>
      </div>
    </div>
  );
};

export default AcceptInvitationPage;
