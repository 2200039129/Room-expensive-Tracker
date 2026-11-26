import React, { useState, useEffect } from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { formatShortDate } from '../utils/dateUtils';
import { 
  FaCheckDouble, 
  FaPlus, 
  FaTrash, 
  FaTrashAlt, 
  FaSyncAlt, 
  FaReceipt, 
  FaHistory, 
  FaCalendarAlt, 
  FaUserCheck, 
  FaArrowRight 
} from 'react-icons/fa';
import ExpenseVerificationModal from './ExpenseVerificationModal';
import './es.css';

const ExpensesSection = ({ 
  roommates, 
  newExpense, 
  setNewExpense, 
  onAddExpense,
  setActiveTab,
  expenses = [],
  onDeleteExpense,
  onDeleteAllExpenses
}) => {
  const { currencySymbol, formatCurrency } = useCurrency();
  const [splitType, setSplitType] = useState('equal'); // 'equal', 'exact', 'percentage', 'shares', 'adjustment', 'itemized'
  const [exactAmounts, setExactAmounts] = useState({});
  const [percentages, setPercentages] = useState({});
  const [shares, setShares] = useState({});
  const [adjustments, setAdjustments] = useState({});
  const [items, setItems] = useState([]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemAmount, setNewItemAmount] = useState('');
  const [newItemConsumers, setNewItemConsumers] = useState([]);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [pendingSplitConfig, setPendingSplitConfig] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Initialize exact amounts, percentages, shares, and adjustments when roommates or splitType changes
  useEffect(() => {
    if (roommates.length > 0) {
      const initialExactAmounts = {};
      const initialPercentages = {};
      const initialShares = {};
      const initialAdjustments = {};
      
      roommates.forEach(roommate => {
        if (newExpense.splitAmong.includes(roommate.id)) {
          initialExactAmounts[roommate.id] = '';
          initialPercentages[roommate.id] = '';
          initialShares[roommate.id] = '1';
          initialAdjustments[roommate.id] = '0';
        }
      });
      
      setExactAmounts(initialExactAmounts);
      setPercentages(initialPercentages);
      setShares(initialShares);
      setAdjustments(initialAdjustments);
    }
  }, [roommates, newExpense.splitAmong]);
  
  // Handle toggle participant with split type logic
  const handleToggleParticipant = (roommateId) => {
    const isSelected = newExpense.splitAmong.includes(roommateId);
    
    if (isSelected) {
      // Remove from split
      setNewExpense({
        ...newExpense,
        splitAmong: newExpense.splitAmong.filter(id => id !== roommateId)
      });
      
      // Clean up exact amounts, percentages, shares, and adjustments
      const newExactAmounts = { ...exactAmounts };
      const newPercentages = { ...percentages };
      const newShares = { ...shares };
      const newAdjustments = { ...adjustments };
      delete newExactAmounts[roommateId];
      delete newPercentages[roommateId];
      delete newShares[roommateId];
      delete newAdjustments[roommateId];
      setExactAmounts(newExactAmounts);
      setPercentages(newPercentages);
      setShares(newShares);
      setAdjustments(newAdjustments);
    } else {
      // Add to split
      setNewExpense({
        ...newExpense,
        splitAmong: [...newExpense.splitAmong, roommateId]
      });
      
      // Initialize with default values
      setExactAmounts({
        ...exactAmounts,
        [roommateId]: ''
      });
      setPercentages({
        ...percentages,
        [roommateId]: ''
      });
      setShares({
        ...shares,
        [roommateId]: '1'
      });
      setAdjustments({
        ...adjustments,
        [roommateId]: '0'
      });
    }
  };
  
  // Handle exact amount change
  const handleExactAmountChange = (roommateId, value) => {
    setExactAmounts({
      ...exactAmounts,
      [roommateId]: value
    });
  };
  
  // Handle percentage change
  const handlePercentageChange = (roommateId, value) => {
    setPercentages({
      ...percentages,
      [roommateId]: value
    });
  };

  // Handle share change
  const handleShareChange = (roommateId, value) => {
    if (value === '' || parseFloat(value) >= 0) {
      setShares(prev => ({
        ...prev,
        [roommateId]: value
      }));
    }
  };

  // Adjust share by delta (+1 / -1)
  const adjustShare = (roommateId, delta) => {
    const current = parseFloat(shares[roommateId]) || 1;
    const next = Math.max(1, current + delta);
    setShares(prev => ({
      ...prev,
      [roommateId]: next.toString()
    }));
  };

  // Reset shares to 1 each
  const resetSharesToEqual = () => {
    const newShares = {};
    newExpense.splitAmong.forEach(id => {
      newShares[id] = '1';
    });
    setShares(newShares);
  };

  // Handle adjustment change
  const handleAdjustmentChange = (roommateId, value) => {
    setAdjustments(prev => ({
      ...prev,
      [roommateId]: value
    }));
  };

  // Reset adjustments
  const resetAdjustments = () => {
    const newAdj = {};
    newExpense.splitAmong.forEach(id => {
      newAdj[id] = '0';
    });
    setAdjustments(newAdj);
  };

  // Add an item to itemized bill
  const handleAddItem = (e) => {
    if (e) e.preventDefault();
    if (!newItemName.trim()) {
      alert('Please enter an item name');
      return;
    }
    const amt = parseFloat(newItemAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid price for the item');
      return;
    }
    const consumers = newItemConsumers.length > 0 
      ? newItemConsumers 
      : [...newExpense.splitAmong];

    const newItem = {
      id: Date.now(),
      name: newItemName.trim(),
      amount: amt,
      splitAmong: consumers
    };

    const updatedItems = [...items, newItem];
    setItems(updatedItems);
    setNewItemName('');
    setNewItemAmount('');
    setNewItemConsumers([]);

    // Automatically sync total expense amount if empty or 0
    const currentExpAmount = parseFloat(newExpense.amount) || 0;
    if (currentExpAmount === 0 || !newExpense.amount) {
      const itemsSum = updatedItems.reduce((acc, it) => acc + it.amount, 0);
      setNewExpense(prev => ({
        ...prev,
        amount: itemsSum.toFixed(2)
      }));
    }
  };

  // Remove an item
  const handleRemoveItem = (itemId) => {
    setItems(prev => prev.filter(it => it.id !== itemId));
  };

  // Toggle consumer for new item
  const handleToggleNewItemConsumer = (roommateId) => {
    setNewItemConsumers(prev => {
      if (prev.includes(roommateId)) {
        return prev.filter(id => id !== roommateId);
      } else {
        return [...prev, roommateId];
      }
    });
  };

  // Sync total bill amount to sum of items
  const handleSyncItemsTotal = () => {
    const itemsSum = items.reduce((acc, it) => acc + (parseFloat(it.amount) || 0), 0);
    setNewExpense(prev => ({
      ...prev,
      amount: itemsSum.toFixed(2)
    }));
  };
  
  // Calculate and validate split amounts
  const calculateSplitDetails = () => {
    const totalAmount = parseFloat(newExpense.amount) || 0;
    const participants = roommates.filter(r => newExpense.splitAmong.includes(r.id));
    
    if (participants.length === 0 || totalAmount === 0) {
      return { isValid: false, error: null, details: [] };
    }
    
    let isValid = true;
    let error = null;
    const details = [];
    let totalAllocated = 0;
    
    switch (splitType) {
  case 'equal':
    const equalShare = totalAmount / participants.length;
    participants.forEach(participant => {
      details.push({
        id: participant.id,
        name: participant.name,
        share: equalShare,
        type: 'equal'
      });
      totalAllocated += equalShare;
    });
    break;

  case 'exact':
    participants.forEach(participant => {
      const exactAmount = parseFloat(exactAmounts[participant.id]) || 0;
      details.push({
        id: participant.id,
        name: participant.name,
        share: exactAmount,
        type: 'exact'
      });
      totalAllocated += exactAmount;
    });

    if (Math.abs(totalAllocated - totalAmount) > 0.01) {
      isValid = false;
      error = `Total allocated (${formatCurrency(totalAllocated)}) doesn't match expense amount (${formatCurrency(totalAmount)})`;
    }
    break;

  case 'percentage':
    let totalPercentage = 0;
    participants.forEach(participant => {
      const percentage = parseFloat(percentages[participant.id]) || 0;
      totalPercentage += percentage;
      const share = (totalAmount * percentage) / 100;

      details.push({
        id: participant.id,
        name: participant.name,
        share: share,
        percentage: percentage,
        type: 'percentage'
      });

      totalAllocated += share;
    });

    if (Math.abs(totalPercentage - 100) > 0.01) {
      isValid = false;
      error = `Total percentage (${totalPercentage.toFixed(2)}%) doesn't equal 100%`;
    }
    break;

  case 'shares':
    let totalShareUnits = 0;
    participants.forEach(p => {
      const s = parseFloat(shares[p.id]) || 0;
      totalShareUnits += s;
    });

    if (totalShareUnits <= 0) {
      isValid = false;
      error = 'Total shares must be greater than 0';
    } else {
      participants.forEach(participant => {
        const participantShare = parseFloat(shares[participant.id]) || 0;
        const percentage = (participantShare / totalShareUnits) * 100;
        const amountForPerson = (totalAmount * participantShare) / totalShareUnits;

        details.push({
          id: participant.id,
          name: participant.name,
          share: amountForPerson,
          shares: participantShare,
          percentage: percentage,
          type: 'shares'
        });

        totalAllocated += amountForPerson;
      });
    }
    break;

  case 'adjustment': {
    let totalAdjustments = 0;
    participants.forEach(p => {
      const adj = parseFloat(adjustments[p.id]) || 0;
      totalAdjustments += adj;
    });

    const remainingToSplit = totalAmount - totalAdjustments;
    if (remainingToSplit < 0) {
      isValid = false;
      error = `Total adjustments (${formatCurrency(totalAdjustments)}) cannot exceed total expense amount (${formatCurrency(totalAmount)})`;
    } else {
      const baseShare = remainingToSplit / participants.length;
      participants.forEach(participant => {
        const adj = parseFloat(adjustments[participant.id]) || 0;
        const finalShare = baseShare + adj;
        const percentage = totalAmount > 0 ? (finalShare / totalAmount) * 100 : 0;

        details.push({
          id: participant.id,
          name: participant.name,
          share: finalShare,
          baseShare: baseShare,
          adjustment: adj,
          percentage: percentage,
          type: 'adjustment'
        });

        totalAllocated += finalShare;
      });
    }
    break;
  }

  case 'itemized': {
    const roommateItemTotals = {};
    participants.forEach(p => {
      roommateItemTotals[p.id] = 0;
    });

    let totalItemsCost = 0;
    items.forEach(item => {
      const itemAmt = parseFloat(item.amount) || 0;
      totalItemsCost += itemAmt;
      const itemConsumers = (item.splitAmong || []).filter(id => participants.some(p => p.id === id));
      
      if (itemConsumers.length > 0) {
        const perConsumer = itemAmt / itemConsumers.length;
        itemConsumers.forEach(cId => {
          roommateItemTotals[cId] = (roommateItemTotals[cId] || 0) + perConsumer;
        });
      }
    });

    participants.forEach(participant => {
      const pShare = roommateItemTotals[participant.id] || 0;
      const percentage = totalAmount > 0 ? (pShare / totalAmount) * 100 : 0;

      details.push({
        id: participant.id,
        name: participant.name,
        share: pShare,
        percentage: percentage,
        type: 'itemized'
      });

      totalAllocated += pShare;
    });

    if (items.length === 0) {
      isValid = false;
      error = 'Please add at least one receipt item';
    } else if (Math.abs(totalItemsCost - totalAmount) > 0.01) {
      isValid = false;
      error = `Items total (${formatCurrency(totalItemsCost)}) does not match bill amount (${formatCurrency(totalAmount)})`;
    }
    break;
  }

  default:
    break;
}

    return { isValid, error, details, totalAllocated };
  };
  
  // Auto-fill percentages for equal distribution
  const autoFillPercentages = () => {
    if (newExpense.splitAmong.length === 0) return;
    
    const equalPercentage = (100 / newExpense.splitAmong.length).toFixed(2);
    const newPercentages = {};
    
    newExpense.splitAmong.forEach(id => {
      newPercentages[id] = equalPercentage;
    });
    
    setPercentages(newPercentages);
  };
  
  // Auto-fill exact amounts for equal distribution
  const autoFillExactAmounts = () => {
    if (newExpense.splitAmong.length === 0 || !newExpense.amount) return;
    
    const totalAmount = parseFloat(newExpense.amount) || 0;
    const equalShare = totalAmount / newExpense.splitAmong.length;
    const newExactAmounts = {};
    
    newExpense.splitAmong.forEach(id => {
      newExactAmounts[id] = equalShare.toFixed(2);
    });
    
    setExactAmounts(newExactAmounts);
  };
  
  // Step 1: Validate Amount, Participants, and Inputs before verification
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!newExpense.description || !newExpense.description.trim()) {
      alert('Please enter a description for the expense');
      return;
    }

    const totalAmount = parseFloat(newExpense.amount);
    if (!newExpense.amount || isNaN(totalAmount) || totalAmount <= 0) {
      alert('Please enter a valid expense amount greater than 0');
      return;
    }

    if (!newExpense.paidBy) {
      alert('Please select who paid for the expense');
      return;
    }

    if (!newExpense.splitAmong || newExpense.splitAmong.length === 0) {
      alert('Please select at least one roommate to split the expense with');
      return;
    }

    const { isValid, error } = calculateSplitDetails();
    if (!isValid) {
      alert(error || 'Please check your split configuration: all shares must balance.');
      return;
    }
    
    // Prepare split configuration based on type
    let splitConfig = {};
    
    switch (splitType) {
      case 'equal':
        splitConfig = { type: 'equal' };
        break;
        
      case 'exact':
        splitConfig = {
          type: 'exact',
          amounts: exactAmounts
        };
        break;
        
      case 'percentage':
        splitConfig = {
          type: 'percentage',
          percentages: percentages
        };
        break;

      case 'shares':
        splitConfig = {
          type: 'shares',
          shares: shares
        };
        break;

      case 'adjustment':
        splitConfig = {
          type: 'adjustment',
          adjustments: adjustments
        };
        break;

      case 'itemized':
        splitConfig = {
          type: 'itemized',
          items: items
        };
        break;
      default :
        splitConfig = { type: 'equal' };
        break;
    }
    
    // Store configuration and trigger Step 2: Verification Modal
    setPendingSplitConfig(splitConfig);
    setShowVerificationModal(true);
  };

  // Step 2 Confirm: Save expense and trigger balance/settlement recalculations
  const handleConfirmSaveExpense = async () => {
    setIsSubmitting(true);
    try {
      await onAddExpense(pendingSplitConfig);
      setShowVerificationModal(false);
      setPendingSplitConfig(null);
      // Reset form after submission
      setExactAmounts({});
      setPercentages({});
      setShares({});
      setAdjustments({});
      setItems([]);
      setNewItemName('');
      setNewItemAmount('');
      setNewItemConsumers([]);
      setSplitType('equal');
    } catch (err) {
      console.error('Failed to add expense:', err);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (roommates.length === 0) {
    return (
      <div className="section-container">
        <h2>Add New Expense</h2>
        <div className="empty-state">
          <p>You need to add roommates before adding expenses.</p>
          <button 
            type="button"
            className="redirect-button"
            onClick={() => setActiveTab('roommates')}
          >
            Go to Roommates
          </button>
        </div>
      </div>
    );
  }

  const splitDetails = calculateSplitDetails();
  
  return (
    <div className="section-container">
      <h2>Add New Expense</h2>
      
      <form className="form-container" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>Description</label>
            <input
              type="text"
              placeholder="What was purchased?"
              value={newExpense.description}
              onChange={(e) => setNewExpense({...newExpense, description: e.target.value})}
              required
            />
          </div>
          
          <div className="form-group">
            <label>Amount</label>
            <div className="input-group">
              <span>{currencySymbol}</span>
              <input
                type="number"
                placeholder="0.00"
                min="0.01"
                step="0.01"
                value={newExpense.amount}
                onChange={(e) => setNewExpense({...newExpense, amount: e.target.value})}
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label>Paid By</label>
            <select
              value={newExpense.paidBy}
              onChange={(e) => setNewExpense({...newExpense, paidBy: e.target.value})}
              required
            >
              <option value="">Select roommate</option>
              {roommates.map(roommate => (
                <option key={roommate.id} value={roommate.id}>
                  {roommate.name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={newExpense.date}
              onChange={(e) => setNewExpense({...newExpense, date: e.target.value})}
              required
            />
          </div>
        </div>
        
        {/* Split Type Selection */}
        <div className="form-section">
          <h3>Split Type</h3>
          <div className="split-type-selector">
            <button
              type="button"
              className={`split-type-option ${splitType === 'equal' ? 'active' : ''}`}
              onClick={() => setSplitType('equal')}
            >
              <div className="split-type-icon">=</div>
              <div className="split-type-details">
                <strong>Equal Split</strong>
                <small>Divide equally among selected people</small>
              </div>
            </button>
            
            <button
              type="button"
              className={`split-type-option ${splitType === 'exact' ? 'active' : ''}`}
              onClick={() => setSplitType('exact')}
            >
              <div className="split-type-icon">{currencySymbol}</div>
              <div className="split-type-details">
                <strong>Exact Amount</strong>
                <small>Specify exact amount for each person</small>
              </div>
            </button>
            
            <button
              type="button"
              className={`split-type-option ${splitType === 'percentage' ? 'active' : ''}`}
              onClick={() => setSplitType('percentage')}
            >
              <div className="split-type-icon">%</div>
              <div className="split-type-details">
                <strong>Percentage Split</strong>
                <small>Split by percentage of total</small>
              </div>
            </button>

            <button
              type="button"
              className={`split-type-option ${splitType === 'shares' ? 'active' : ''}`}
              onClick={() => setSplitType('shares')}
            >
              <div className="split-type-icon">⚖️</div>
              <div className="split-type-details">
                <strong>By Shares (Ratio)</strong>
                <small>Split by parts (e.g. 2:1:1 for rooms/couples)</small>
              </div>
            </button>

            <button
              type="button"
              className={`split-type-option ${splitType === 'adjustment' ? 'active' : ''}`}
              onClick={() => setSplitType('adjustment')}
            >
              <div className="split-type-icon">±</div>
              <div className="split-type-details">
                <strong>By Adjustment</strong>
                <small>Equal base split + individual add-ons/discounts</small>
              </div>
            </button>

            <button
              type="button"
              className={`split-type-option ${splitType === 'itemized' ? 'active' : ''}`}
              onClick={() => setSplitType('itemized')}
            >
              <div className="split-type-icon">🧾</div>
              <div className="split-type-details">
                <strong>Itemized Bill</strong>
                <small>Split individual receipt items by consumers</small>
              </div>
            </button>
          </div>
        </div>
        
        {/* Participants Selection */}
        <div className="form-section">
          <div className="section-header">
            <h3>Split Among</h3>
            <p className="hint">Deselect roommates to exclude them from this expense</p>
          </div>
          
          <div className="split-selection">
            {roommates.map(roommate => (
              <div 
                key={roommate.id} 
                className={`split-option ${newExpense.splitAmong.includes(roommate.id) ? 'selected' : ''}`}
                onClick={() => handleToggleParticipant(roommate.id)}
              >
                <div className="avatar">
                  {roommate.name.charAt(0).toUpperCase()}
                </div>
                <span className="roommate-name">{roommate.name}</span>
                <span className="checkmark">
                  {newExpense.splitAmong.includes(roommate.id) ? '✓' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
        
        {/* Split Details Based on Type */}
        {newExpense.splitAmong.length > 0 && (
          <div className="form-section">
            <h3>Split Details</h3>
            
            {splitType === 'equal' && (
              <div className="split-details">
                <p className="split-info">
                  <strong>Equal Split:</strong> Each person pays {formatCurrency(parseFloat(newExpense.amount || 0) / newExpense.splitAmong.length)}
                </p>
              </div>
            )}
            
            {splitType === 'exact' && (
              <div className="split-details">
                <div className="split-details-header">
                  <h4>Enter Exact Amounts</h4>
                  <button 
                    type="button" 
                    className="auto-fill-button"
                    onClick={autoFillExactAmounts}
                    disabled={!newExpense.amount}
                  >
                    Auto-fill Equal
                  </button>
                </div>
                
                <div className="exact-amounts-grid">
                  {roommates
                    .filter(r => newExpense.splitAmong.includes(r.id))
                    .map(roommate => (
                      <div key={roommate.id} className="exact-amount-row">
                        <div className="row-roommate-info">
                          <div className="avatar">
                            {roommate.name.charAt(0).toUpperCase()}
                          </div>
                          <label className="roommate-name">{roommate.name}</label>
                        </div>
                        <div className="amount-input-group">
                          <span className="currency-prefix">{currencySymbol}</span>
                          <input
                            type="number"
                            placeholder="0.00"
                            min="0"
                            step="0.01"
                            value={exactAmounts[roommate.id] || ''}
                            onChange={(e) => handleExactAmountChange(roommate.id, e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    ))
                  }
                </div>
                
                {splitDetails.error && (
                  <div className="split-error">
                    ⚠️ {splitDetails.error}
                  </div>
                )}
                
                {!splitDetails.error && splitDetails.details.length > 0 && (
                  <div className="split-summary">
                    <strong>Total Allocated:</strong> {formatCurrency(splitDetails.totalAllocated || 0)}
                    <span className={`total-status ${Math.abs(splitDetails.totalAllocated - parseFloat(newExpense.amount || 0)) < 0.01 ? 'valid' : 'invalid'}`}>
                      {Math.abs(splitDetails.totalAllocated - parseFloat(newExpense.amount || 0)) < 0.01 ? '✓ Balanced' : '✗ Unbalanced'}
                    </span>
                  </div>
                )}
              </div>
            )}
            
            {splitType === 'percentage' && (
              <div className="split-details">
                <div className="split-details-header">
                  <h4>Enter Percentages</h4>
                  <button 
                    type="button" 
                    className="auto-fill-button"
                    onClick={autoFillPercentages}
                  >
                    Auto-fill Equal
                  </button>
                </div>
                
                <div className="percentage-grid">
                  {roommates
                    .filter(r => newExpense.splitAmong.includes(r.id))
                    .map(roommate => (
                      <div key={roommate.id} className="percentage-row">
                        <div className="row-roommate-info">
                          <div className="avatar">
                            {roommate.name.charAt(0).toUpperCase()}
                          </div>
                          <label className="roommate-name">{roommate.name}</label>
                        </div>
                        <div className="percentage-inputs-wrapper">
                          <div className="percentage-input-group">
                            <input
                              type="number"
                              placeholder="0.00"
                              min="0"
                              max="100"
                              step="0.01"
                              value={percentages[roommate.id] || ''}
                              onChange={(e) => handlePercentageChange(roommate.id, e.target.value)}
                              required
                            />
                            <span className="percentage-suffix">%</span>
                          </div>
                          <div className="percentage-amount">
                            {formatCurrency(
                              ((parseFloat(newExpense.amount || 0) * (parseFloat(percentages[roommate.id]) || 0)) / 100)
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  }
                </div>
                
                {splitDetails.error && (
                  <div className="split-error">
                    ⚠️ {splitDetails.error}
                  </div>
                )}
                
                {!splitDetails.error && (
                  <div className="split-summary">
                    <strong>Total Percentage:</strong> {splitDetails.details.reduce((sum, detail) => sum + (detail.percentage || 0), 0).toFixed(2)}%
                    <span className={`total-status ${Math.abs(splitDetails.details.reduce((sum, detail) => sum + (detail.percentage || 0), 0) - 100) < 0.01 ? 'valid' : 'invalid'}`}>
                      {Math.abs(splitDetails.details.reduce((sum, detail) => sum + (detail.percentage || 0), 0) - 100) < 0.01 ? '✓ Balanced' : '✗ Unbalanced'}
                    </span>
                  </div>
                )}
              </div>
            )}
            
            {splitType === 'shares' && (
              <div className="split-details">
                <div className="split-details-header">
                  <h4>Enter Shares / Ratio</h4>
                  <button 
                    type="button" 
                    className="auto-fill-button"
                    onClick={resetSharesToEqual}
                  >
                    Reset to 1 Each
                  </button>
                </div>
                
                <div className="shares-grid">
                  {roommates
                    .filter(r => newExpense.splitAmong.includes(r.id))
                    .map(roommate => {
                      const roommateShare = parseFloat(shares[roommate.id]) || 0;
                      const totalUnits = roommates
                        .filter(r => newExpense.splitAmong.includes(r.id))
                        .reduce((sum, r) => sum + (parseFloat(shares[r.id]) || 0), 0);
                      const computedAmount = totalUnits > 0
                        ? ((parseFloat(newExpense.amount || 0) * roommateShare) / totalUnits)
                        : 0;
                      const percent = totalUnits > 0
                        ? ((roommateShare / totalUnits) * 100).toFixed(1)
                        : '0.0';

                      return (
                        <div key={roommate.id} className="share-row">
                          <div className="row-roommate-info">
                            <div className="avatar">
                              {roommate.name.charAt(0).toUpperCase()}
                            </div>
                            <label className="roommate-name">{roommate.name}</label>
                          </div>
                          
                          <div className="share-controls-wrapper">
                            <div className="share-stepper">
                              <button
                                type="button"
                                className="stepper-btn"
                                onClick={() => adjustShare(roommate.id, -1)}
                                disabled={roommateShare <= 1}
                                title="Decrease share"
                              >
                                −
                              </button>
                              <input
                                type="number"
                                min="0.1"
                                step="any"
                                value={shares[roommate.id] ?? '1'}
                                onChange={(e) => handleShareChange(roommate.id, e.target.value)}
                                className="share-input"
                                required
                              />
                              <button
                                type="button"
                                className="stepper-btn"
                                onClick={() => adjustShare(roommate.id, 1)}
                                title="Increase share"
                              >
                                +
                              </button>
                              <span className="share-unit-label">
                                {roommateShare === 1 ? 'share' : 'shares'}
                              </span>
                            </div>
                            
                            <div className="share-amount-pill">
                              <span className="share-amount-val">{formatCurrency(computedAmount)}</span>
                              <span className="share-percent-val">({percent}%)</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  }
                </div>
                
                {splitDetails.error && (
                  <div className="split-error">
                    ⚠️ {splitDetails.error}
                  </div>
                )}
                
                {!splitDetails.error && splitDetails.details.length > 0 && (
                  <div className="split-summary">
                    <div>
                      <strong>Total Allocated:</strong> {formatCurrency(splitDetails.totalAllocated || 0)}
                      <span style={{ marginLeft: 10, color: '#64748b', fontSize: '0.85rem' }}>
                        ({roommates.filter(r => newExpense.splitAmong.includes(r.id)).reduce((s, r) => s + (parseFloat(shares[r.id]) || 0), 0)} total shares)
                      </span>
                    </div>
                    <span className="total-status valid">
                      ✓ Automatically Balanced
                    </span>
                  </div>
                )}
              </div>
            )}
            
            {splitType === 'adjustment' && (
              <div className="split-details">
                <div className="split-details-header">
                  <div>
                    <h4>Enter Adjustments</h4>
                    <small style={{ color: '#64748b' }}>
                      Add extra (+) or discount (−) per person. Remaining bill splits equally!
                    </small>
                  </div>
                  <button 
                    type="button" 
                    className="auto-fill-button"
                    onClick={resetAdjustments}
                  >
                    Reset Adjustments
                  </button>
                </div>
                
                <div className="exact-amounts-grid">
                  {roommates
                    .filter(r => newExpense.splitAmong.includes(r.id))
                    .map(roommate => {
                      const detail = splitDetails.details.find(d => d.id === roommate.id);
                      const finalAmount = detail ? detail.share : 0;
                      const baseShare = detail ? detail.baseShare : 0;

                      return (
                        <div key={roommate.id} className="exact-amount-row">
                          <div className="row-roommate-info">
                            <div className="avatar">
                              {roommate.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <label className="roommate-name">{roommate.name}</label>
                              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 2 }}>
                                Base: {formatCurrency(baseShare)}
                              </div>
                            </div>
                          </div>
                          
                          <div className="adjustment-inputs-wrapper">
                            <div className="amount-input-group">
                              <span className="currency-prefix">± {currencySymbol}</span>
                              <input
                                type="number"
                                placeholder="0.00"
                                step="any"
                                value={adjustments[roommate.id] ?? '0'}
                                onChange={(e) => handleAdjustmentChange(roommate.id, e.target.value)}
                                required
                              />
                            </div>
                            <div className="adjustment-total-pill">
                              Total: {formatCurrency(finalAmount)}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  }
                </div>
                
                {splitDetails.error && (
                  <div className="split-error">
                    ⚠️ {splitDetails.error}
                  </div>
                )}
                
                {!splitDetails.error && splitDetails.details.length > 0 && (
                  <div className="split-summary">
                    <div>
                      <strong>Total Allocated:</strong> {formatCurrency(splitDetails.totalAllocated || 0)}
                      <span style={{ marginLeft: 10, color: '#64748b', fontSize: '0.85rem' }}>
                        (Base {formatCurrency(splitDetails.details[0]?.baseShare || 0)} each + adjustments)
                      </span>
                    </div>
                    <span className="total-status valid">
                      ✓ Balanced
                    </span>
                  </div>
                )}
              </div>
            )}

            {splitType === 'itemized' && (
              <div className="split-details">
                <div className="split-details-header">
                  <div>
                    <h4>Receipt Items & Consumers</h4>
                    <small style={{ color: '#64748b' }}>
                      Add items from receipt and choose who shared each item
                    </small>
                  </div>
                  {items.length > 0 && (
                    <button 
                      type="button" 
                      className="auto-fill-button"
                      onClick={handleSyncItemsTotal}
                      title="Sync total bill amount to match sum of items"
                    >
                      <FaSyncAlt style={{ marginRight: 6 }} /> Sync Bill Amount
                    </button>
                  )}
                </div>

                {/* Add Item Card */}
                <div className="add-item-card">
                  <div className="add-item-inputs">
                    <input
                      type="text"
                      placeholder="Item name (e.g. Pizza, Snacks)"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      className="item-name-input"
                    />
                    <div className="amount-input-group item-price-input">
                      <span className="currency-prefix">{currencySymbol}</span>
                      <input
                        type="number"
                        placeholder="Price"
                        min="0"
                        step="0.01"
                        value={newItemAmount}
                        onChange={(e) => setNewItemAmount(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn-add-item"
                      onClick={handleAddItem}
                    >
                      <FaPlus style={{ marginRight: 5 }} /> Add Item
                    </button>
                  </div>

                  <div className="item-consumer-selector">
                    <span className="consumer-selector-label">Shared by:</span>
                    <div className="consumer-chips">
                      {roommates
                        .filter(r => newExpense.splitAmong.includes(r.id))
                        .map(r => {
                          const isSelected = newItemConsumers.length === 0 || newItemConsumers.includes(r.id);
                          return (
                            <button
                              key={r.id}
                              type="button"
                              className={`consumer-chip ${isSelected ? 'selected' : ''}`}
                              onClick={() => handleToggleNewItemConsumer(r.id)}
                            >
                              <span className="chip-initial">{r.name.charAt(0).toUpperCase()}</span>
                              {r.name}
                            </button>
                          );
                        })
                      }
                    </div>
                  </div>
                </div>

                {/* Items List */}
                <div className="items-list">
                  {items.length === 0 ? (
                    <div className="empty-items-placeholder">
                      <FaReceipt style={{ fontSize: '2rem', color: '#94a3b8', marginBottom: 8 }} />
                      <p>No receipt items added yet. Add items above to split by dish or purchase!</p>
                    </div>
                  ) : (
                    items.map((item, idx) => {
                      const consumerNames = roommates
                        .filter(r => item.splitAmong.includes(r.id))
                        .map(r => r.name);
                      const perPerson = item.splitAmong.length > 0 ? (item.amount / item.splitAmong.length) : 0;

                      return (
                        <div key={item.id} className="itemized-entry-card">
                          <div className="item-main-info">
                            <span className="item-index">#{idx + 1}</span>
                            <div>
                              <strong className="item-title">{item.name}</strong>
                              <div className="item-shared-by">
                                Shared by: {consumerNames.join(', ')} ({formatCurrency(perPerson)} each)
                              </div>
                            </div>
                          </div>

                          <div className="item-price-actions">
                            <span className="item-cost">{formatCurrency(item.amount)}</span>
                            <button
                              type="button"
                              className="btn-item-delete"
                              onClick={() => handleRemoveItem(item.id)}
                              title="Delete item"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Split Error */}
                {splitDetails.error && (
                  <div className="split-error">
                    ⚠️ {splitDetails.error}
                  </div>
                )}

                {/* Split Summary */}
                {!splitDetails.error && items.length > 0 && (
                  <div className="split-summary">
                    <div>
                      <strong>Items Total:</strong> {formatCurrency(items.reduce((s, it) => s + it.amount, 0))}
                      <span style={{ marginLeft: 10, color: '#64748b', fontSize: '0.85rem' }}>
                        ({items.length} {items.length === 1 ? 'item' : 'items'} split)
                      </span>
                    </div>
                    <span className={`total-status ${Math.abs(splitDetails.totalAllocated - parseFloat(newExpense.amount || 0)) < 0.01 ? 'valid' : 'invalid'}`}>
                      {Math.abs(splitDetails.totalAllocated - parseFloat(newExpense.amount || 0)) < 0.01 ? '✓ Balanced' : '✗ Unbalanced'}
                    </span>
                  </div>
                )}
              </div>
            )}
            
            {/* Split Preview */}
            {splitDetails.details.length > 0 && (
              <div className="split-preview">
                <h4>Preview</h4>
                <div className="preview-table">
                  {splitDetails.details.map(detail => (
                    <div key={detail.id} className="preview-row">
                      <span className="preview-name">{detail.name}</span>
                      <span className="preview-amount">{formatCurrency(detail.share)}</span>
                      {detail.percentage !== undefined && (
                        <span className="preview-percentage">
                          ({detail.shares ? `${detail.shares} ${detail.shares === 1 ? 'share' : 'shares'} · ` : ''}{detail.percentage.toFixed(1)}%)
                        </span>
                      )}
                    </div>
                  ))}
                  <div className="preview-total">
                    <span>Total</span>
                    <span>{formatCurrency(parseFloat(newExpense.amount || 0))}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        
        <div className="form-actions">
          <button 
            type="submit"
            className="add-button"
            disabled={!splitDetails.isValid}
          >
            <FaCheckDouble style={{ marginRight: 8 }} /> Preview & Verify Expense
          </button>
        </div>
      </form>

      {/* Previously Added Expenses Section with Delete Functionality */}
      {expenses && expenses.length > 0 && (
        <div className="recent-expenses-container">
          <div className="recent-expenses-header">
            <div className="recent-expenses-title">
              <FaHistory className="section-title-icon" />
              <h3>Previous Added Expenses</h3>
              <span className="recent-count-badge">{expenses.length} total</span>
            </div>
            <div className="recent-header-actions">
              {onDeleteAllExpenses && expenses.length > 0 && (
                <button
                  type="button"
                  className="btn-delete-all-expenses"
                  onClick={onDeleteAllExpenses}
                  title={`Delete all ${expenses.length} expenses at once`}
                >
                  <FaTrashAlt />
                  <span>Delete All ({expenses.length})</span>
                </button>
              )}
              {setActiveTab && (
                <button 
                  type="button" 
                  className="btn-view-all-history"
                  onClick={() => setActiveTab('history')}
                >
                  Full History <FaArrowRight style={{ marginLeft: 6 }} />
                </button>
              )}
            </div>
          </div>

          <div className="recent-expenses-list">
            {expenses.map((expense) => {
              const paidByRoommate = roommates.find(r => r.id === parseInt(expense.paidBy));
              const amountVal = parseFloat(expense.amount) || 0;
              const participants = expense.splitAmong && Array.isArray(expense.splitAmong)
                ? roommates.filter(r => expense.splitAmong.includes(r.id))
                : [];
              return (
                <div key={expense.id} className="recent-expense-card">
                  <div className="recent-expense-main">
                    <div className="recent-expense-icon-badge">
                      <FaReceipt />
                    </div>
                    <div className="recent-expense-details">
                      <h4 className="recent-expense-name">{expense.description || 'No description'}</h4>
                      <div className="recent-expense-meta">
                        <span className="recent-meta-pill date-pill">
                          <FaCalendarAlt className="meta-icon" /> {formatShortDate(expense.date)}
                        </span>
                        <span className="recent-meta-pill payer-pill">
                          <FaUserCheck className="meta-icon" /> Paid by <strong>{paidByRoommate?.name || 'Unknown'}</strong>
                        </span>
                        {participants.length > 0 && (
                          <span className="recent-meta-pill split-pill">
                            Split ({participants.length}): {participants.map(p => p.name).join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="recent-expense-actions">
                    <div className="recent-expense-amount">
                      {formatCurrency(amountVal)}
                    </div>
                    {onDeleteExpense && (
                      <button
                        type="button"
                        className="btn-delete-recent-item"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete "${expense.description}" (${formatCurrency(amountVal)})?`)) {
                            onDeleteExpense(expense.id);
                          }
                        }}
                        title={`Delete ${expense.description}`}
                      >
                        <FaTrashAlt />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Verification Step Modal */}
      <ExpenseVerificationModal
        show={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
        onConfirm={handleConfirmSaveExpense}
        expenseData={newExpense}
        splitType={splitType}
        splitDetails={splitDetails}
        roommates={roommates}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};

export default ExpensesSection;
