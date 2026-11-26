import React, { useEffect, useRef } from 'react';
import './Notification.css';

const Notification = ({ notification, onClose }) => {
  const timerRef = useRef(null);
  
  // Auto-close effect
  useEffect(() => {
    if (notification && notification.show) {
      timerRef.current = setTimeout(() => {
        onClose();
      }, 4000);
    }
    
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [notification, onClose]);

  const handleClose = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    onClose();
  };

  if (!notification || !notification.show) return null;

  return (
    <div className="notification-toast-wrapper">
      <div className={`notification notification-${notification.type || 'info'}`}>
        <span className="notification-message">{notification.message}</span>
        <button 
          type="button"
          className="notification-close"
          onClick={handleClose}
          aria-label="Close notification"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default Notification;