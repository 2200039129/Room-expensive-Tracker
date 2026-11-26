import React from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { FaCheckCircle, FaExclamationTriangle, FaArrowLeft, FaReceipt, FaUsers } from 'react-icons/fa';
import './ExpenseVerificationModal.css';

const ExpenseVerificationModal = ({
  show,
  onClose,
  onConfirm,
  expenseData,
  splitType,
  splitDetails,
  roommates,
  isSubmitting = false
}) => {
  const { formatCurrency } = useCurrency();

  if (!show) return null;

  const totalAmount = parseFloat(expenseData.amount) || 0;
  const payer = roommates.find(r => r.id === parseInt(expenseData.paidBy));
  const payerName = payer ? payer.name : 'Unknown';

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return 'Today';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const getRoommateInitial = (name) => {
    return (name && name.charAt(0).toUpperCase()) || '?';
  };

  const isAllSharesValid = splitDetails.isValid && Math.abs((splitDetails.totalAllocated || totalAmount) - totalAmount) < 0.02;

  return (
    <div className="expense-verify-overlay" onClick={onClose}>
      <div className="expense-verify-modal" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="expense-verify-header">
          <div className="expense-verify-header-left">
            <span className="workflow-badge">Step 2 of 2: Preview & Verify</span>
            <h3>
              <FaReceipt /> Verify Expense Details
            </h3>
          </div>
          <button 
            type="button" 
            className="expense-verify-close" 
            onClick={onClose}
            aria-label="Close verification modal"
          >
            ×
          </button>
        </div>

        {/* Expense Summary Card */}
        <div className="verify-summary-card">
          <div className="verify-summary-top">
            <span className="verify-desc">{expenseData.description || 'Expense'}</span>
            <span className="verify-amount">{formatCurrency(totalAmount)}</span>
          </div>
          
          <div className="verify-meta-grid">
            <div className="verify-meta-item">
              <span className="verify-meta-label">Paid By</span>
              <span className="verify-meta-val">
                <span className="verify-avatar" style={{ width: 20, height: 20, fontSize: '0.65rem' }}>
                  {getRoommateInitial(payerName)}
                </span>
                {payerName}
              </span>
            </div>

            <div className="verify-meta-item">
              <span className="verify-meta-label">Date</span>
              <span className="verify-meta-val">{formatDisplayDate(expenseData.date)}</span>
            </div>

            <div className="verify-meta-item">
              <span className="verify-meta-label">Participants</span>
              <span className="verify-meta-val">
                <FaUsers style={{ color: '#6366f1' }} />
                {expenseData.splitAmong?.length || 0} Roommates
              </span>
            </div>
          </div>
        </div>

        {/* Split Preview */}
        <div className="verify-split-preview">
          <div className="verify-split-preview-header">
            <h4>Split Allocation Preview</h4>
            <span className="split-type-badge">
              {splitType === 'shares' && 'By Shares (Ratio)'}
              {splitType === 'adjustment' && 'By Adjustment (±)'}
              {splitType === 'itemized' && 'Itemized Bill (🧾)'}
              {splitType === 'equal' && 'Equal Split (=)'}
              {splitType === 'exact' && 'Exact Amount'}
              {splitType === 'percentage' && 'Percentage Split (%)'}
              {!['shares', 'adjustment', 'itemized', 'equal', 'exact', 'percentage'].includes(splitType) && `${splitType} split`}
            </span>
          </div>

          <div className="verify-split-table">
            {splitDetails.details.map((detail) => {
              const isPayer = detail.id === parseInt(expenseData.paidBy);
              const sharePercent = totalAmount > 0 
                ? ((detail.share / totalAmount) * 100).toFixed(1)
                : 0;

              return (
                <div key={detail.id} className="verify-split-row">
                  <div className="verify-participant-info">
                    <div className="verify-avatar">
                      {getRoommateInitial(detail.name)}
                    </div>
                    <div>
                      <span className="verify-participant-name">{detail.name}</span>
                      {isPayer && <span className="verify-payer-tag">Payer</span>}
                    </div>
                  </div>

                  <div className="verify-share-info">
                    <span className="verify-share-amount">{formatCurrency(detail.share)}</span>
                    <span className="verify-share-percent">
                      {detail.shares !== undefined 
                        ? `(${detail.shares} ${detail.shares === 1 ? 'share' : 'shares'} · ${sharePercent}%)`
                        : detail.adjustment !== undefined
                        ? `(Base ${formatCurrency(detail.baseShare || 0)} ${detail.adjustment >= 0 ? '+' : ''}${formatCurrency(detail.adjustment)})`
                        : `(${sharePercent}%)`
                      }
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Validation Status Banner */}
        <div className={`verify-status-banner ${isAllSharesValid ? 'valid' : 'invalid'}`}>
          {isAllSharesValid ? (
            <>
              <FaCheckCircle className="verify-status-icon" />
              <div>
                <strong>All Shares Valid:</strong> Allocated total ({formatCurrency(splitDetails.totalAllocated || totalAmount)}) matches {formatCurrency(totalAmount)}.
              </div>
            </>
          ) : (
            <>
              <FaExclamationTriangle className="verify-status-icon" />
              <div>
                <strong>Validation Warning:</strong> {splitDetails.error || 'Total split allocation does not match expense amount.'}
              </div>
            </>
          )}
        </div>

        {/* Modal Action Buttons */}
        <div className="verify-actions">
          <button 
            type="button" 
            className="btn-verify-back" 
            onClick={onClose}
            disabled={isSubmitting}
          >
            <FaArrowLeft style={{ marginRight: 6 }} /> Edit Details
          </button>
          
          <button 
            type="button" 
            className="btn-verify-confirm" 
            onClick={onConfirm}
            disabled={!isAllSharesValid || isSubmitting}
          >
            <FaCheckCircle /> {isSubmitting ? 'Saving...' : 'Confirm & Save Expense'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExpenseVerificationModal;
