import React from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { formatCurrency as formatCurrencyFallback } from '../utils/currency';
import { FaArrowRight, FaCheckCircle, FaInfoCircle } from 'react-icons/fa';
import './ss.css';

const SplitsSection = ({ 
  roommates, 
  expenses, 
  splits, 
  paymentSuggestions, 
  onOpenSettleModal, 
  setActiveTab, 
  viewMode 
}) => {
  const { formatCurrency: contextFormatCurrency } = useCurrency();
  const formatCurrency = contextFormatCurrency || formatCurrencyFallback;

  // Safe function to get roommate name
  const getRoommateName = (id) => {
    const roommate = roommates.find(r => r?.id === id);
    return roommate?.name || `Roommate ${id}`;
  };

  // Safe function to get roommate initial
  const getRoommateInitial = (id) => {
    const roommate = roommates.find(r => r?.id === id);
    const name = roommate?.name || '';
    return name.charAt(0)?.toUpperCase() || '?';
  };

  // Safe function to get split data
  const getSplitData = (roommateId) => {
    if (!splits || typeof splits !== 'object') {
      return { paid: 0, owes: 0, net: 0, settledPaid: 0, settledReceived: 0 };
    }
    const split = splits[roommateId];
    if (!split) {
      return { paid: 0, owes: 0, net: 0, settledPaid: 0, settledReceived: 0 };
    }
    return {
      paid: parseFloat(split.paid) || 0,
      owes: parseFloat(split.owes) || 0,
      net: parseFloat(split.net) || 0,
      settledPaid: parseFloat(split.settledPaid) || 0,
      settledReceived: parseFloat(split.settledReceived) || 0
    };
  };

  // Filter out any undefined or invalid roommates
  const validRoommates = roommates.filter(r => r && r.id);

  if (!roommates || roommates.length === 0) {
    return (
      <div className="splits-section empty">
        <div className="empty-state">
          <FaInfoCircle className="empty-icon" />
          <h3>No Roommates Found</h3>
          <p>Add roommates to see splits and payment suggestions.</p>
          <button 
            className="btn-primary"
            onClick={() => setActiveTab('roommates')}
          >
            Add Roommates
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`splits-section ${viewMode === 'mobile' ? 'mobile-view' : ''}`}>
      {/* Balances Overview */}
      <div className="balances-overview">
        <h2>Individual Balances</h2>
        <div className="balances-grid">
          {validRoommates.map(roommate => {
            const splitData = getSplitData(roommate.id);
            const isPositive = splitData.net > 0;
            const isNegative = splitData.net < 0;
            const isZero = splitData.net === 0;
            
            return (
              <div key={roommate.id} className="balance-card">
                <div className="balance-card-header">
                  <div className="roommate-avatar">
                    {getRoommateInitial(roommate.id)}
                  </div>
                  <div className="roommate-info">
                    <h4>{roommate.name}</h4>
                    <p className="roommate-status">
                      {isZero ? 'Settled' : isPositive ? 'Owed Money (+)' : 'Owes Money (-)'}
                    </p>
                  </div>
                </div>
                
                <div className="balance-details">
                  <div className="balance-row">
                    <span>Expenses Paid:</span>
                    <span className="amount-paid">{formatCurrency(splitData.paid)}</span>
                  </div>
                  <div className="balance-row">
                    <span>Expense Share:</span>
                    <span className="amount-owes">{formatCurrency(splitData.owes)}</span>
                  </div>
                  {(splitData.settledPaid > 0 || splitData.settledReceived > 0) && (
                    <div className="balance-row settlements-breakdown">
                      <span>Settlements:</span>
                      <span className="amount-settled" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>
                        {splitData.settledPaid > 0 && `+${formatCurrency(splitData.settledPaid)} paid`}
                        {splitData.settledPaid > 0 && splitData.settledReceived > 0 && ' • '}
                        {splitData.settledReceived > 0 && `-${formatCurrency(splitData.settledReceived)} rec'd`}
                      </span>
                    </div>
                  )}
                  <div className="balance-row total">
                    <span>Net Balance:</span>
                    <span className={`amount-net ${isPositive ? 'positive' : isNegative ? 'negative' : 'zero'}`}>
                      {formatCurrency(Math.abs(splitData.net))} {isPositive ? '(+)' : isNegative ? '(-)' : ''}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Suggestions */}
      {paymentSuggestions && paymentSuggestions.length > 0 && (
        <div className="payment-suggestions">
          <h2>Payment Suggestions</h2>
          <p className="section-subtitle">Recommended settlements to clear balances</p>
          
          <div className="suggestions-list">
            {paymentSuggestions.map((suggestion, index) => {
              // Use the names directly from the suggestion if available
              const fromName = suggestion.fromName || getRoommateName(suggestion.from);
              const toName = suggestion.toName || getRoommateName(suggestion.to);
              
              return (
                <div key={index} className="suggestion-card">
                  <div className="suggestion-details">
                    <div className="suggestion-from">
                      <div className="suggestion-avatar">
                        {getRoommateInitial(suggestion.from)}
                      </div>
                      <div className="suggestion-info">
                        <span className="suggestion-label">From:</span>
                        <span className="suggestion-name">{fromName}</span>
                      </div>
                    </div>
                    
                    <div className="suggestion-arrow">
                      <FaArrowRight />
                      <div className="suggestion-amount">{formatCurrency(suggestion.amount)}</div>
                    </div>
                    
                    <div className="suggestion-to">
                      <div className="suggestion-avatar">
                        {getRoommateInitial(suggestion.to)}
                      </div>
                      <div className="suggestion-info">
                        <span className="suggestion-label">To:</span>
                        <span className="suggestion-name">{toName}</span>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    className="btn-settle"
                    onClick={() => onOpenSettleModal(suggestion.from, suggestion.to)}
                  >
                    Record Settlement
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Simplified View for Mobile */}
      {viewMode === 'mobile' && (
        <div className="mobile-splits-view">
          <h3>Quick Balances</h3>
          <div className="mobile-balance-list">
            {validRoommates.map(roommate => {
              const splitData = getSplitData(roommate.id);
              const isPositive = splitData.net > 0;
              
              return (
                <div key={roommate.id} className="mobile-balance-item">
                  <div className="mobile-balance-left">
                    <div className="mobile-avatar">
                      {getRoommateInitial(roommate.id)}
                    </div>
                    <span className="mobile-name">{roommate.name}</span>
                  </div>
                  <div className={`mobile-balance-right ${isPositive ? 'positive' : 'negative'}`}>
                    {isPositive ? '+' : '-'}{formatCurrency(Math.abs(splitData.net))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* No Balances Message */}
      {paymentSuggestions && paymentSuggestions.length === 0 && validRoommates.length > 0 && (
        <div className="no-balances-message">
          <FaCheckCircle className="success-icon" />
          <h3>All Balances are Settled!</h3>
          <p>No pending payments needed at this time.</p>
          <button 
            className="btn-secondary"
            onClick={() => setActiveTab('expenses')}
          >
            Add New Expense
          </button>
        </div>
      )}
    </div>
  );
};

export default SplitsSection;
