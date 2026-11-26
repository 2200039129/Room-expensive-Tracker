import React from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { formatShortDate } from '../utils/dateUtils';
import { FaCalendarAlt, FaUserCheck, FaUsers, FaReceipt, FaTrashAlt } from 'react-icons/fa';
import './ExpenseItem.css';

const ExpenseItem = ({ expense, roommates, onDeleteExpense }) => {
  const { formatCurrency } = useCurrency();
  const paidByRoommate = roommates.find(r => r.id === parseInt(expense.paidBy));
  const participants = expense.splitAmong && Array.isArray(expense.splitAmong) && expense.splitAmong.length > 0
    ? roommates.filter(r => expense.splitAmong.includes(r.id))
    : [];
  const participantNames = participants.length > 0 
    ? participants.map(r => r.name).join(', ')
    : 'No one selected';

  const amountVal = parseFloat(expense.amount) || 0;
  const splitCount = expense.splitAmong?.length || 0;
  const perPersonAmount = splitCount > 0 ? amountVal / splitCount : 0;

  return (
    <div className="expense-card">
      <div className="expense-card-top">
        <div className="expense-title-group">
          <div className="expense-icon-badge">
            <FaReceipt />
          </div>
          <div className="expense-info-block">
            <h4 className="expense-description">
              {expense.description || 'No description'}
            </h4>
            <div className="expense-meta-row">
              <span className="expense-date-badge">
                <FaCalendarAlt className="meta-icon" />
                {formatShortDate(expense.date)}
              </span>
              <span className="paid-by-badge">
                <FaUserCheck className="meta-icon" />
                Paid by <strong className="payer-highlight">{paidByRoommate ? paidByRoommate.name : 'Unknown'}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="expense-top-right-actions">
          <div className="expense-amount-badge">
            {formatCurrency(amountVal)}
          </div>
          {onDeleteExpense && (
            <button
              type="button"
              className="btn-delete-expense"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Are you sure you want to delete "${expense.description || 'this expense'}" (${formatCurrency(amountVal)})?`)) {
                  onDeleteExpense(expense.id);
                }
              }}
              title="Delete this expense"
            >
              <FaTrashAlt />
            </button>
          )}
        </div>
      </div>

      <div className="expense-card-divider"></div>

      <div className="expense-split-section">
        <div className="split-label-wrap">
          <FaUsers className="split-icon" />
          <span className="split-label">Split with:</span>
          <span className="split-names">{participantNames}</span>
        </div>
        {splitCount > 0 && (
          <div className="split-share-pill">
            <span className="split-count-tag">({splitCount} {splitCount === 1 ? 'person' : 'people'})</span>
            <span className="split-per-person">{formatCurrency(perPersonAmount)} each</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpenseItem;