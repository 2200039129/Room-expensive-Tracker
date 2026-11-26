import React, { useState, useRef, useEffect } from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { FaChevronDown, FaSearch, FaCheck, FaGlobe } from 'react-icons/fa';
import './CurrencySelector.css';

const CurrencySelector = ({ compact = false, className = '' }) => {
  const { currentCurrency, setCurrency, currencies } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Focus search input on open
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Filter currencies based on search
  const filteredCurrencies = currencies.filter((c) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    return (
      c.code.toLowerCase().includes(term) ||
      c.name.toLowerCase().includes(term) ||
      c.symbol.toLowerCase().includes(term)
    );
  });

  const handleSelect = (currency) => {
    setCurrency(currency);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className={`currency-selector-wrapper ${className}`} ref={dropdownRef}>
      <button
        type="button"
        className={`currency-trigger-btn ${isOpen ? 'active' : ''} ${compact ? 'compact' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title={`Change Currency (Current: ${currentCurrency.name})`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="currency-flag">{currentCurrency.flag}</span>
        <span className="currency-symbol-tag">{currentCurrency.symbol}</span>
        <span className="currency-code-text">{currentCurrency.code}</span>
        <FaChevronDown className={`currency-chevron ${isOpen ? 'open' : ''}`} />
      </button>

      {isOpen && (
        <div className="currency-dropdown-menu" role="listbox">
          <div className="currency-dropdown-header">
            <div className="currency-dropdown-title">
              <FaGlobe className="globe-icon" />
              <span>Select Currency</span>
            </div>
            <div className="currency-search-box">
              <FaSearch className="search-icon" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search rupee, dollar, euro..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="currency-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="currency-search-clear"
                  onClick={() => setSearchTerm('')}
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="currency-options-list">
            {filteredCurrencies.length === 0 ? (
              <div className="currency-empty-state">
                <span>No matching currency found</span>
              </div>
            ) : (
              filteredCurrencies.map((c) => {
                const isSelected = c.code === currentCurrency.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    className={`currency-option-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelect(c)}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <div className="currency-option-left">
                      <span className="option-flag">{c.flag}</span>
                      <div className="option-info">
                        <div className="option-code-row">
                          <span className="option-code">{c.code}</span>
                          <span className="option-symbol">{c.symbol}</span>
                        </div>
                        <span className="option-name">{c.name}</span>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="option-check">
                        <FaCheck />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CurrencySelector;
