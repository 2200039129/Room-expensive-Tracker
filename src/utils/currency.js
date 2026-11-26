import { CURRENCY as DEFAULT_CONFIG_CURRENCY } from '../constants/config';

export const AVAILABLE_CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', flag: '🇮🇳' },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', flag: '🇺🇸' },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE', flag: '🇪🇺' },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', flag: '🇬🇧' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', locale: 'en-AE', flag: '🇦🇪' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', locale: 'en-CA', flag: '🇨🇦' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU', flag: '🇦🇺' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP', flag: '🇯🇵', decimalDigits: 0 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG', flag: '🇸🇬' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', locale: 'zh-CN', flag: '🇨🇳' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', locale: 'de-CH', flag: '🇨🇭' },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', locale: 'ar-SA', flag: '🇸🇦' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', locale: 'en-NZ', flag: '🇳🇿' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', locale: 'pt-BR', flag: '🇧🇷' },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', locale: 'ko-KR', flag: '🇰🇷', decimalDigits: 0 },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', locale: 'th-TH', flag: 'th-TH' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', locale: 'ms-MY', flag: '🇲🇾' },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', locale: 'id-ID', flag: '🇮🇩', decimalDigits: 0 },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', locale: 'en-PH', flag: '🇵🇭' },
  { code: 'RUB', symbol: '₽', name: 'Russian Ruble', locale: 'ru-RU', flag: '🇷🇺' },
  { code: 'KWD', symbol: 'KD', name: 'Kuwaiti Dinar', locale: 'ar-KW', flag: '🇰🇼', decimalDigits: 3 },
  { code: 'QAR', symbol: 'QR', name: 'Qatari Riyal', locale: 'ar-QA', flag: '🇶🇦' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', locale: 'en-ZA', flag: '🇿🇦' },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', locale: 'sv-SE', flag: '🇸🇪' },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', locale: 'tr-TR', flag: '🇹🇷' }
];

export const DEFAULT_CURRENCY = AVAILABLE_CURRENCIES.find(
  c => c.code === (DEFAULT_CONFIG_CURRENCY?.code || 'INR')
) || AVAILABLE_CURRENCIES[0];

export const getSavedCurrency = () => {
  try {
    const saved = localStorage.getItem('app_selected_currency');
    if (saved) {
      const parsed = JSON.parse(saved);
      const match = AVAILABLE_CURRENCIES.find(c => c.code === parsed.code);
      if (match) return match;
    }
  } catch (e) {
    // ignore
  }
  return DEFAULT_CURRENCY;
};

export const saveCurrency = (currency) => {
  try {
    const currencyObj = typeof currency === 'string'
      ? AVAILABLE_CURRENCIES.find(c => c.code === currency) || DEFAULT_CURRENCY
      : currency;

    localStorage.setItem('app_selected_currency', JSON.stringify(currencyObj));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('currency-changed', { detail: currencyObj }));
    }
    return currencyObj;
  } catch (e) {
    console.error('Failed to save currency to localStorage', e);
    return DEFAULT_CURRENCY;
  }
};

export const getCurrencySymbol = () => {
  return getSavedCurrency().symbol;
};

// Format currency with support for dynamic currency selection
export const formatCurrency = (value, customCurrency = null) => {
  const num = parseFloat(value);
  const activeCurrency = customCurrency || getSavedCurrency();
  const decimals = activeCurrency?.decimalDigits !== undefined ? activeCurrency.decimalDigits : 2;

  if (isNaN(num) || !isFinite(num)) {
    return `${activeCurrency?.symbol || '₹'}${decimals > 0 ? '0.' + '0'.repeat(decimals) : '0'}`;
  }

  try {
    return new Intl.NumberFormat(activeCurrency?.locale || 'en-US', {
      style: 'currency',
      currency: activeCurrency?.code || 'INR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(num);
  } catch (e) {
    return `${activeCurrency?.symbol || ''}${num.toFixed(decimals)}`;
  }
};
