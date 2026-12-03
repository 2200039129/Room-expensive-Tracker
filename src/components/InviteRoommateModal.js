import React, { useState, useEffect } from 'react';
import { 
  FaEnvelope, 
  FaUserPlus, 
  FaTimes, 
  FaClock, 
  FaCheckCircle, 
  FaSpinner, 
  FaExclamationTriangle,
  FaExclamationCircle,
  FaCrown,
  FaUser,
  FaSync,
  FaInfoCircle,
  FaLink
} from 'react-icons/fa';
import './InviteRoommateModal.css';

const InviteRoommateModal = ({ 
  show, 
  onClose, 
  onInvite, 
  pendingInvites = [], 
  onResendInvite, 
  onCancelInvite,
  userRole = 'owner', // 'owner' or 'member'
  currentUserEmail = '',
  roommates = []
}) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showResendSuccess, setShowResendSuccess] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [latestCreatedInvite, setLatestCreatedInvite] = useState(null);

  useEffect(() => {
    if (show) {
      setEmail('');
      setError('');
      setSuccess('');
      setShowResendSuccess(false);
      setCopiedId(null);
      setLatestCreatedInvite(null);
    }
  }, [show]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }
    
    // Check if inviting self
    if (email.toLowerCase() === currentUserEmail?.toLowerCase()) {
      setError('You cannot invite yourself');
      return;
    }
    
    // Check if already a roommate
    const isAlreadyRoommate = roommates.some(roommate => 
      roommate.email?.toLowerCase() === email.toLowerCase() ||
      roommate.name?.toLowerCase() === email.toLowerCase()
    );
    
    if (isAlreadyRoommate) {
      setError('This user is already a roommate in your group');
      return;
    }
    
    // Check for duplicate pending invites
    const duplicate = pendingInvites.find(invite => 
      invite.email.toLowerCase() === email.toLowerCase() && invite.status !== 'expired' && invite.status !== 'cancelled'
    );
    
    if (duplicate) {
      setError('An active invitation has already been sent to this email address. You can copy the link directly below.');
      setLatestCreatedInvite(duplicate);
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const result = await onInvite(email);
      if (result && result.data) {
        setLatestCreatedInvite({
          ...result.data,
          emailError: result.emailError || null
        });
      }
      if (result && result.emailSent === false) {
        setSuccess(`Invitation created! Automated email was not sent — copy the direct link below.`);
        if (result.emailError) {
          setError(result.emailError);
        }
      } else {
        setSuccess(`Invitation sent successfully to ${email}`);
      }
      setEmail('');
    } catch (err) {
      setError(err.message || 'Failed to send invitation');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (inviteId, inviteEmail) => {
    setResendEmail(inviteEmail);
    try {
      const res = await onResendInvite(inviteId);
      if (res && res.data) {
        setLatestCreatedInvite(res.data);
      }
      setShowResendSuccess(true);
      setResendEmail(inviteEmail);
      
      setTimeout(() => {
        setShowResendSuccess(false);
        setResendEmail('');
      }, 4000);
    } catch (err) {
      setError(`Failed to resend: ${err.message}`);
    }
  };

  const handleCancel = async (inviteId, inviteEmail) => {
    if (window.confirm(`Are you sure you want to cancel the invitation to ${inviteEmail}?`)) {
      try {
        await onCancelInvite(inviteId);
      } catch (err) {
        setError(`Failed to cancel: ${err.message}`);
      }
    }
  };

  const getInviteUrl = (invite) => {
    if (!invite) return '';
    if (invite.token && typeof window !== 'undefined') {
      const origin = window.location.origin;
      if (!invite.invitationLink || (!origin.includes('localhost') && invite.invitationLink.includes('localhost'))) {
        return `${origin}/accept-invitation/${invite.token}`;
      }
    }
    return invite.invitationLink || (invite.token ? `${window.location.origin}/accept-invitation/${invite.token}` : '');
  };

  const handleCopyLink = async (invite) => {
    let link = getInviteUrl(invite);
    
    // Safety check: ensure token exists and is not 'undefined'
    if (!link || link.includes('/undefined')) {
      if (invite.id) {
        try {
          const res = await onResendInvite(invite.id);
          if (res && res.invitationLink) {
            link = res.invitationLink;
          } else if (res && res.token) {
            link = `${window.location.origin}/accept-invitation/${res.token}`;
          }
        } catch (e) {
          setError('Could not generate a valid link. Please click "Resend" to renew.');
          return;
        }
      }
    }

    if (!link || link.includes('/undefined')) {
      setError('Please click "Resend" to generate an active invitation link.');
      return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = link;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedId(invite.id);
      setTimeout(() => setCopiedId(null), 3000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Recently';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Recently';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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

  const getStatusColor = (daysLeft) => {
    if (daysLeft > 3) return '#10b981'; // Green
    if (daysLeft > 1) return '#f59e0b'; // Orange
    return '#ef4444'; // Red
  };

  if (!show) return null;

  return (
    <div className="modal-overlay active" onClick={onClose}>
      <div className="modal-container invite-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-header-content">
            <h3>
              {userRole === 'owner' ? (
                <>
                  <FaUserPlus /> Invite Roommate
                </>
              ) : (
                <>
                  <FaExclamationCircle /> Invitation Restricted
                </>
              )}
            </h3>
            <div className="role-badge">
              {userRole === 'owner' ? (
                <span className="badge-owner"><FaCrown /> Group Owner</span>
              ) : (
                <span className="badge-member"><FaUser /> Group Member</span>
              )}
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <FaTimes />
          </button>
        </div>

        {userRole === 'owner' ? (
          <>
            {/* Invite Form */}
            <form onSubmit={handleSubmit} className="invite-form">
              <div className="form-group">
                <label htmlFor="roommate-email">Roommate's Email Address</label>
                <input
                  id="roommate-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="roommate@example.com"
                  required
                  disabled={loading}
                  autoFocus
                  className={error ? 'error' : ''}
                />
                <p className="form-hint">
                  <FaInfoCircle /> An invitation link will be generated. 
                  The recipient has 7 days to join.
                </p>
              </div>
              
              {error && (
                <div className="alert error">
                  <FaExclamationTriangle /> {error}
                </div>
              )}
              
              {success && (
                <div className="alert success">
                  <FaCheckCircle /> {success}
                </div>
              )}
              
              {showResendSuccess && (
                <div className="alert info">
                  <FaCheckCircle /> Invitation renewed & resent for {resendEmail}
                </div>
              )}

              {latestCreatedInvite && (
                <div className="newly-created-card">
                  <div className="newly-created-header">
                    <FaCheckCircle className="text-success" />
                    <strong>Invite Link Ready for {latestCreatedInvite.email}:</strong>
                  </div>
                  <div className="newly-created-link-box">
                    <input 
                      type="text" 
                      readOnly 
                      value={getInviteUrl(latestCreatedInvite)}
                      className="link-input"
                      onClick={(e) => e.target.select()}
                    />
                    <button 
                      type="button" 
                      className={`btn-copy-action ${copiedId === latestCreatedInvite.id ? 'copied' : ''}`}
                      onClick={() => handleCopyLink(latestCreatedInvite)}
                    >
                      <FaLink /> {copiedId === latestCreatedInvite.id ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                  {!latestCreatedInvite.emailSent && (
                    <small className="email-note">
                      ⚠️ Note: Automated email delivery failed{latestCreatedInvite.emailError ? ` (${latestCreatedInvite.emailError})` : ''}. Share this direct link with your roommate.
                    </small>
                  )}
                </div>
              )}
              
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
                  Close
                </button>
                <button type="submit" className="btn-primary" disabled={loading || !email.trim()}>
                  {loading ? (
                    <>
                      <FaSpinner className="spin" /> Sending...
                    </>
                  ) : (
                    <>
                      <FaEnvelope /> Send Invitation
                    </>
                  )}
                </button>
              </div>
            </form>
            
            {/* Pending Invites Section */}
            {pendingInvites.length > 0 ? (
              <div className="pending-invites">
                <div className="section-header">
                  <h4><FaClock /> Pending Invitations ({pendingInvites.length})</h4>
                </div>
                <div className="invites-list">
                  {pendingInvites.map(invite => {
                    const createdAt = invite.createdAt || invite.created_at || invite.sentAt;
                    const expiresAt = invite.expiresAt || invite.expires_at;
                    const daysLeft = getDaysLeft(expiresAt);
                    const isAccepted = invite.status === 'accepted' || Boolean(invite.user_id);
                    const isExpired = !isAccepted && (invite.status === 'expired' || daysLeft === 0);
                    
                    return (
                      <div key={invite.id || invite.token} className={`invite-item ${isExpired ? 'expired' : ''} ${isAccepted ? 'accepted' : ''}`}>
                        <div className="invite-main">
                          <div className="invite-email">
                            <FaEnvelope className="invite-icon" />
                            <div className="email-details">
                              <span className="email-address">{invite.email}</span>
                              {isAccepted && (
                                <span className="accepted-badge">
                                  <FaCheckCircle /> Accepted
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="invite-meta">
                            <span className="invite-date">
                              Sent: {formatDate(createdAt)}
                            </span>
                            {!isAccepted && (
                              <span 
                                className="invite-expiry"
                                style={{ color: getStatusColor(daysLeft) }}
                              >
                                {isExpired ? 'Expired' : `${daysLeft} days left`}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="invite-actions">
                          {!isAccepted && (
                            <button 
                              type="button"
                              className={`invite-action-btn btn-copy-link ${copiedId === invite.id ? 'copied' : ''}`}
                              onClick={() => handleCopyLink(invite)}
                              title="Copy invitation link to share directly"
                            >
                              {copiedId === invite.id ? (
                                <>
                                  <FaCheckCircle /> Copied!
                                </>
                              ) : (
                                <>
                                  <FaLink /> Copy Link
                                </>
                              )}
                            </button>
                          )}
                          {!isExpired && !isAccepted && (
                            <button 
                              type="button"
                              className="invite-action-btn btn-resend"
                              onClick={() => handleResend(invite.id, invite.email)}
                              title="Resend / Renew invitation"
                              disabled={loading}
                            >
                              <FaSync /> Resend
                            </button>
                          )}
                          {!isAccepted && (
                            <button 
                              type="button"
                              className="invite-action-btn btn-cancel"
                              onClick={() => handleCancel(invite.id, invite.email)}
                              title="Cancel invitation"
                              disabled={loading}
                            >
                              <FaTimes /> Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="no-pending-invites">
                <div className="empty-state">
                  <FaEnvelope className="empty-icon" />
                  <h4>No Pending Invitations</h4>
                  <p>Invitations you create will appear here with direct sharing links</p>
                </div>
              </div>
            )}
            
            {/* Help Text */}
            <div className="invite-help">
              <h5><FaInfoCircle /> How it works:</h5>
              <ul>
                <li>Invitees receive an email or you can share the direct secure link</li>
                <li>They create an account (if new) or log in</li>
                <li>Upon accepting, they are automatically added to your roommates group</li>
                <li>Invitations remain valid for 7 days</li>
                <li>You can copy link, resend, or cancel invitations anytime</li>
              </ul>
            </div>
          </>
        ) : (
          /* Restricted View for Members */
          <div className="restricted-view">
            <div className="restricted-content">
              <FaExclamationCircle className="restricted-icon" />
              <h4>Invitation Feature Restricted</h4>
              <p>
                Only group owners can invite new roommates to the expense group.
              </p>
              <div className="restricted-details">
                <p>
                  <strong>Your role:</strong> Group Member
                </p>
                <p>
                  <strong>What you can do:</strong>
                </p>
                <ul>
                  <li>Track and add expenses</li>
                  <li>View balances and splits</li>
                  <li>Record settlements</li>
                  <li>View transaction history</li>
                </ul>
                <p>
                  <strong>To invite new roommates:</strong> Please contact the group owner.
                </p>
              </div>
              <button className="btn-secondary" onClick={onClose}>
                Got it
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InviteRoommateModal;