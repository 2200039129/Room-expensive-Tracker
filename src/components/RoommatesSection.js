
import React from 'react';
import { FaEnvelope, FaUserPlus, FaExclamationCircle } from 'react-icons/fa';
import './rooma.css';

const RoommatesSection = ({ 
  roommates, 
  newRoommate, 
  setNewRoommate, 
  onAddRoommate, 
  onRemoveRoommate,
  onOpenInviteModal
}) => {
  const trimmedName = newRoommate.trim();
  const duplicateRoommate = trimmedName.length > 0 
    ? roommates.find(r => r.name && r.name.trim().toLowerCase() === trimmedName.toLowerCase())
    : null;
  const isDuplicate = !!duplicateRoommate;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isDuplicate) return;
    onAddRoommate();
  };

  return (
    <div className="section-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, padding: 0, border: 'none', color: '#0f172a', fontWeight: 700, fontSize: '24px' }}>Household Roommates</h2>
        {onOpenInviteModal && (
          <button 
            type="button" 
            onClick={onOpenInviteModal}
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
              transition: 'all 0.2s ease',
              fontFamily: 'inherit'
            }}
          >
            <FaEnvelope /> Invite via Email
          </button>
        )}
      </div>
      
      <form className="add-roommate-form" onSubmit={handleSubmit}>
        <div style={{ flex: 1, minWidth: '250px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <input
            type="text"
            placeholder="New roommate name"
            value={newRoommate}
            onChange={(e) => setNewRoommate(e.target.value)}
            className={isDuplicate ? 'input-error' : ''}
            required
          />
          {isDuplicate && (
            <div className="duplicate-warning">
              <FaExclamationCircle />
              <span>Roommate "{duplicateRoommate.name}" is already in your household</span>
            </div>
          )}
        </div>
        <button 
          type="submit"
          className="add-button"
          disabled={isDuplicate}
          style={isDuplicate ? { opacity: 0.6, cursor: 'not-allowed', alignSelf: 'flex-start' } : { alignSelf: 'flex-start' }}
          title={isDuplicate ? `Roommate "${duplicateRoommate.name}" already exists` : 'Add Roommate'}
        >
          <FaUserPlus style={{ marginRight: 6 }} /> Add
        </button>
      </form>
      
      <div className="roommate-list">
        {roommates.length === 0 ? (
          <div className="empty-state">
            <p>No roommates added yet. Add your first roommate above!</p>
            <p className="hint">You need to add roommates before you can track expenses.</p>
          </div>
        ) : (
          roommates.map((roommate) => (
            <div 
              key={roommate.id}
              className="roommate-card"
            >
              <div className="avatar-with-name">
                <div className="avatar">
                  {roommate.name.charAt(0).toUpperCase()}
                </div>
                <span>{roommate.name}</span>
              </div>
              <button 
                type="button"
                className="remove-button"
                onClick={() => onRemoveRoommate(roommate.id)}
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RoommatesSection;