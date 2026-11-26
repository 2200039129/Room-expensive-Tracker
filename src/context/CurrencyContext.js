import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  AVAILABLE_CURRENCIES,
  getSavedCurrency,
  saveCurrency,
  formatCurrency as formatCurrencyUtil
} from '../utils/currency';

const CurrencyContext = createContext(null);

export const CurrencyProvider = ({ children }) => {
  const [currentCurrency, setCurrentCurrency] = useState(() => getSavedCurrency());

  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'app_selected_currency' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          const match = AVAILABLE_CURRENCIES.find(c => c.code === parsed.code);
          if (match) setCurrentCurrency(match);
        } catch (err) {}
      }
    };

    const handleCustomChange = (e) => {
      if (e.detail) {
        setCurrentCurrency(e.detail);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('currency-changed', handleCustomChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('currency-changed', handleCustomChange);
    };
  }, []);

  const changeCurrency = (currencyOrCode) => {
    const updated = saveCurrency(currencyOrCode);
    setCurrentCurrency(updated);
  };

  const formatCurrency = (value) => {
    return formatCurrencyUtil(value, currentCurrency);
  };

  const value = {
    currentCurrency,
    currency: currentCurrency,
    currencyCode: currentCurrency.code,
    currencySymbol: currentCurrency.symbol,
    currencies: AVAILABLE_CURRENCIES,
    changeCurrency,
    setCurrency: changeCurrency,
    formatCurrency
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    // Graceful fallback if used outside CurrencyProvider
    const fallbackCurrency = getSavedCurrency();
    return {
      currentCurrency: fallbackCurrency,
      currency: fallbackCurrency,
      currencyCode: fallbackCurrency.code,
      currencySymbol: fallbackCurrency.symbol,
      currencies: AVAILABLE_CURRENCIES,
      changeCurrency: saveCurrency,
      setCurrency: saveCurrency,
      formatCurrency: (val) => formatCurrencyUtil(val, fallbackCurrency)
    };
  }
  return context;
};

export default CurrencyContext;
