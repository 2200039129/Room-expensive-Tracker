import React, { useState, useEffect, useRef } from 'react';
import { 
  FaUser, 
  FaEnvelope, 
  FaPhone, 
  FaBirthdayCake, 
  FaVenusMars, 
  FaMapMarkerAlt, 
  FaEdit, 
  FaCheck, 
  FaTimes, 
  FaSpinner, 
  FaShieldAlt,
  FaIdBadge,
  FaSearch,
  FaChevronDown
} from 'react-icons/fa';
import './UserProfileModal.css';

// Comprehensive international country code list with flags
const COUNTRIES = [
  { name: 'India', dial_code: '+91', code: 'IN', flag: '🇮🇳' },
  { name: 'United States', dial_code: '+1', code: 'US', flag: '🇺🇸' },
  { name: 'United Kingdom', dial_code: '+44', code: 'GB', flag: '🇬🇧' },
  { name: 'Canada', dial_code: '+1', code: 'CA', flag: '🇨🇦' },
  { name: 'Australia', dial_code: '+61', code: 'AU', flag: '🇦🇺' },
  { name: 'United Arab Emirates', dial_code: '+971', code: 'AE', flag: '🇦🇪' },
  { name: 'Saudi Arabia', dial_code: '+966', code: 'SA', flag: '🇸🇦' },
  { name: 'Singapore', dial_code: '+65', code: 'SG', flag: '🇸🇬' },
  { name: 'Germany', dial_code: '+49', code: 'DE', flag: '🇩🇪' },
  { name: 'France', dial_code: '+33', code: 'FR', flag: '🇫🇷' },
  { name: 'Japan', dial_code: '+81', code: 'JP', flag: '🇯🇵' },
  { name: 'Malaysia', dial_code: '+60', code: 'MY', flag: '🇲🇾' },
  { name: 'New Zealand', dial_code: '+64', code: 'NZ', flag: '🇳🇿' },
  { name: 'Qatar', dial_code: '+974', code: 'QA', flag: '🇶🇦' },
  { name: 'Kuwait', dial_code: '+965', code: 'KW', flag: '🇰🇼' },
  { name: 'Oman', dial_code: '+968', code: 'OM', flag: '🇴🇲' },
  { name: 'Bahrain', dial_code: '+973', code: 'BH', flag: '🇧🇭' },
  { name: 'Nepal', dial_code: '+977', code: 'NP', flag: '🇳🇵' },
  { name: 'Sri Lanka', dial_code: '+94', code: 'LK', flag: '🇱🇰' },
  { name: 'Bangladesh', dial_code: '+880', code: 'BD', flag: '🇧🇩' },
  { name: 'Pakistan', dial_code: '+92', code: 'PK', flag: '🇵🇰' },
  { name: 'South Africa', dial_code: '+27', code: 'ZA', flag: '🇿🇦' },
  { name: 'Brazil', dial_code: '+55', code: 'BR', flag: '🇧🇷' },
  { name: 'Indonesia', dial_code: '+62', code: 'ID', flag: '🇮🇩' },
  { name: 'Philippines', dial_code: '+63', code: 'PH', flag: '🇵🇭' },
  { name: 'South Korea', dial_code: '+82', code: 'KR', flag: '🇰🇷' },
  { name: 'Italy', dial_code: '+39', code: 'IT', flag: '🇮🇹' },
  { name: 'Spain', dial_code: '+34', code: 'ES', flag: '🇪🇸' },
  { name: 'Netherlands', dial_code: '+31', code: 'NL', flag: '🇳🇱' },
  { name: 'Switzerland', dial_code: '+41', code: 'CH', flag: '🇨🇭' },
  { name: 'Sweden', dial_code: '+46', code: 'SE', flag: '🇸🇪' },
  { name: 'Ireland', dial_code: '+353', code: 'IE', flag: '🇮🇪' },
  { name: 'China', dial_code: '+86', code: 'CN', flag: '🇨🇳' },
  { name: 'Russia', dial_code: '+7', code: 'RU', flag: '🇷🇺' }
];

// Helper to parse country code, ISO, and digits from raw phone number
const parsePhone = (rawPhone) => {
  if (!rawPhone || !rawPhone.trim()) {
    return { code: '+91', iso: 'IN', number: '' };
  }
  const trimmed = rawPhone.trim();
  const sorted = [...COUNTRIES].sort((a, b) => b.dial_code.length - a.dial_code.length);
  const matched = sorted.find(c => trimmed.startsWith(c.dial_code));
  if (matched) {
    const num = trimmed.slice(matched.dial_code.length).trim();
    return { code: matched.dial_code, iso: matched.code, number: num };
  }
  if (trimmed.startsWith('+')) {
    const parts = trimmed.split(/\s+/);
    if (parts.length > 1) {
      return { code: parts[0], iso: 'IN', number: parts.slice(1).join(' ') };
    }
  }
  return { code: '+91', iso: 'IN', number: trimmed };
};

// Helper to find country flag for a formatted phone number string
const getCountryFlagForPhone = (phoneStr) => {
  if (!phoneStr) return null;
  const trimmed = phoneStr.trim();
  const sorted = [...COUNTRIES].sort((a, b) => b.dial_code.length - a.dial_code.length);
  const matched = sorted.find(c => trimmed.startsWith(c.dial_code));
  return matched ? matched.flag : null;
};

const UserProfileModal = ({ 
  show, 
  onClose, 
  user, 
  onUpdateProfile 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    age: '',
    phone: '',
    gender: '',
    place: ''
  });
  const [countryCode, setCountryCode] = useState('+91');
  const [countryIso, setCountryIso] = useState('IN');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const countryDropdownRef = useRef(null);
  const emailInputRef = useRef(null);

  // Synchronize form data whenever user prop or show changes
  useEffect(() => {
    if (user) {
      const { code, iso, number } = parsePhone(user.phone || '');
      setCountryCode(code);
      setCountryIso(iso || 'IN');
      setPhoneNumber(number);
      setFormData({
        fullName: user.fullName || '',
        email: user.email || '',
        age: user.age !== null && user.age !== undefined ? String(user.age) : '',
        phone: user.phone || '',
        gender: user.gender || '',
        place: user.place || ''
      });
    }
    setIsEditing(false);
    setIsCountryDropdownOpen(false);
    setCountrySearch('');
    setError('');
    setSuccessMsg('');
  }, [user, show]);

  // Ensure email input is scrolled to the start so username is never cut off
  useEffect(() => {
    if (emailInputRef.current) {
      emailInputRef.current.scrollLeft = 0;
    }
  }, [formData.email, isEditing]);

  // Close country dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target)) {
        setIsCountryDropdownOpen(false);
        setCountrySearch('');
      }
    };
    if (isCountryDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCountryDropdownOpen]);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isCountryDropdownOpen) {
          setIsCountryDropdownOpen(false);
          setCountrySearch('');
        } else if (show) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [show, isCountryDropdownOpen, onClose]);

  if (!show) return null;

  // Compute initials (e.g., "Akshay" -> "AK", "Akshay Kumar" -> "AK")
  const getUserInitials = (name) => {
    if (!name || !name.trim()) return 'AK';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.trim().slice(0, 2).toUpperCase();
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.fullName.trim()) {
      setError('Please enter your full name');
      return;
    }

    if (formData.age && (isNaN(parseInt(formData.age)) || parseInt(formData.age) <= 0 || parseInt(formData.age) > 130)) {
      setError('Please enter a valid age between 1 and 130');
      return;
    }

    // Combine country code and digits
    const cleanedDigits = phoneNumber.trim().replace(/[^\d]/g, '');
    let finalPhone = '';
    if (cleanedDigits) {
      finalPhone = `${countryCode} ${phoneNumber.trim()}`;
    }

    setIsSaving(true);
    setError('');
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        age: formData.age ? parseInt(formData.age) : '',
        phone: finalPhone,
        gender: formData.gender,
        place: formData.place.trim()
      };
      
      await onUpdateProfile(payload);
      setFormData(prev => ({ ...prev, ...payload }));
      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => {
        setIsEditing(false);
        setSuccessMsg('');
      }, 850);
    } catch (err) {
      console.error('Failed to update profile:', err);
      setError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const initials = getUserInitials(formData.fullName || user?.fullName);
  const displayFlag = getCountryFlagForPhone(formData.phone);
  const selectedCountry = COUNTRIES.find(c => c.code === countryIso && c.dial_code === countryCode) ||
                          COUNTRIES.find(c => c.dial_code === countryCode) || 
                          COUNTRIES[0];

  const filteredCountries = COUNTRIES.filter(c => 
    c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
    c.dial_code.includes(countrySearch) ||
    c.code.toLowerCase().includes(countrySearch.toLowerCase())
  );

  return (
    <div className="profile-modal-overlay" onClick={onClose}>
      <div className="profile-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header with Close */}
        <div className="profile-modal-header">
          <div className="profile-header-tag">
            <FaIdBadge className="tag-icon" />
            <span>Account Profile</span>
          </div>
          <button 
            type="button" 
            className="profile-modal-close" 
            onClick={onClose}
            aria-label="Close Profile Modal"
          >
            <FaTimes />
          </button>
        </div>

        {/* Hero Banner with Avatar */}
        <div className="profile-hero-banner">
          <div className="profile-avatar-wrapper">
            <div className="profile-avatar-circle">
              {initials}
            </div>
            <div className="avatar-status-badge" title="Active Account">
              <FaCheck />
            </div>
          </div>
          <div className="profile-hero-info">
            <h2 className="profile-user-name">
              {formData.fullName || user?.fullName || 'User'}
            </h2>
            <div className="profile-meta-pills">
              <span className="profile-email-badge">
                <FaEnvelope className="pill-icon" />
                {formData.email || user?.email}
              </span>
              <span className="profile-role-badge">
                <FaShieldAlt className="pill-icon" /> Roommate Host
              </span>
            </div>
          </div>
        </div>

        {/* Status Messages */}
        {error && (
          <div className="profile-alert profile-alert-error">
            <span>⚠️ {error}</span>
          </div>
        )}

        {successMsg && (
          <div className="profile-alert profile-alert-success">
            <span>✓ {successMsg}</span>
          </div>
        )}

        {/* View Mode */}
        {!isEditing ? (
          <div className="profile-content-view">
            <div className="profile-details-grid">
              {/* Name Card */}
              <div className="profile-info-card">
                <div className="info-card-icon icon-name">
                  <FaUser />
                </div>
                <div className="info-card-body">
                  <span className="info-card-label">Full Name</span>
                  <strong className="info-card-value">
                    {formData.fullName || user?.fullName || <span className="unspecified">Not provided</span>}
                  </strong>
                </div>
              </div>

              {/* Age Card */}
              <div className="profile-info-card">
                <div className="info-card-icon icon-age">
                  <FaBirthdayCake />
                </div>
                <div className="info-card-body">
                  <span className="info-card-label">Age</span>
                  <strong className="info-card-value">
                    {formData.age ? `${formData.age} years` : <span className="unspecified">Not specified</span>}
                  </strong>
                </div>
              </div>

              {/* Phone Card with Flag */}
              <div className="profile-info-card">
                <div className="info-card-icon icon-phone">
                  <FaPhone />
                </div>
                <div className="info-card-body">
                  <span className="info-card-label">Phone Number</span>
                  <strong className="info-card-value">
                    {formData.phone ? (
                      <span className="phone-view-container">
                        {displayFlag && <span className="phone-country-flag">{displayFlag}</span>}
                        {formData.phone}
                      </span>
                    ) : (
                      <span className="unspecified">Not specified</span>
                    )}
                  </strong>
                </div>
              </div>

              {/* Email Card */}
              <div className="profile-info-card">
                <div className="info-card-icon icon-email">
                  <FaEnvelope />
                </div>
                <div className="info-card-body">
                  <span className="info-card-label">Email Address</span>
                  <strong className="info-card-value email-value">
                    {formData.email || user?.email || <span className="unspecified">Not specified</span>}
                  </strong>
                </div>
              </div>

              {/* Gender Card */}
              <div className="profile-info-card">
                <div className="info-card-icon icon-gender">
                  <FaVenusMars />
                </div>
                <div className="info-card-body">
                  <span className="info-card-label">Gender</span>
                  <strong className="info-card-value">
                    {formData.gender ? formData.gender : <span className="unspecified">Not specified</span>}
                  </strong>
                </div>
              </div>

              {/* Place Card */}
              <div className="profile-info-card">
                <div className="info-card-icon icon-place">
                  <FaMapMarkerAlt />
                </div>
                <div className="info-card-body">
                  <span className="info-card-label">Place / Location</span>
                  <strong className="info-card-value">
                    {formData.place ? formData.place : <span className="unspecified">Not specified</span>}
                  </strong>
                </div>
              </div>
            </div>

            <div className="profile-actions-bar">
              <button
                type="button"
                className="btn-profile-secondary"
                onClick={onClose}
              >
                Close
              </button>
              <button
                type="button"
                className="btn-profile-primary"
                onClick={() => setIsEditing(true)}
              >
                <FaEdit style={{ marginRight: 6 }} /> Edit Profile
              </button>
            </div>
          </div>
        ) : (
          /* Edit Mode Form */
          <form className="profile-content-edit" onSubmit={handleSave}>
            <div className="profile-edit-grid">
              {/* Name */}
              <div className="profile-form-group">
                <label className="profile-form-label">
                  <span className="label-text-wrapper">
                    <FaUser className="input-label-icon" /> Full Name <span className="required-star">*</span>
                  </span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  placeholder="Enter your name"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  required
                />
              </div>

              {/* Age */}
              <div className="profile-form-group">
                <label className="profile-form-label">
                  <span className="label-text-wrapper">
                    <FaBirthdayCake className="input-label-icon" /> Age
                  </span>
                </label>
                <input
                  type="number"
                  name="age"
                  min="1"
                  max="120"
                  placeholder="e.g. 24"
                  value={formData.age}
                  onChange={handleInputChange}
                />
              </div>

              {/* Phone with Custom Inside Country Code Selector */}
              <div className="profile-form-group phone-group-container" ref={countryDropdownRef}>
                <label className="profile-form-label">
                  <span className="label-text-wrapper">
                    <FaPhone className="input-label-icon" /> Phone Number
                  </span>
                </label>
                <div className="phone-country-input-group">
                  <button
                    type="button"
                    className={`country-trigger-btn ${isCountryDropdownOpen ? 'active' : ''}`}
                    onClick={() => setIsCountryDropdownOpen(prev => !prev)}
                    title="Choose country code"
                  >
                    <span className="country-flag-icon">{selectedCountry.flag}</span>
                    <span className="country-code-text">{selectedCountry.dial_code}</span>
                    <FaChevronDown className={`chevron-icon ${isCountryDropdownOpen ? 'open' : ''}`} />
                  </button>

                  <input
                    type="tel"
                    name="phoneNumber"
                    placeholder="Enter phone digits"
                    value={phoneNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^\d\s-]/g, '');
                      setPhoneNumber(val);
                      setError('');
                    }}
                    className="phone-number-field"
                  />
                </div>

                {/* Custom Country Dropdown: Perfectly positioned inside the modal */}
                {isCountryDropdownOpen && (
                  <div className="custom-country-dropdown" onClick={(e) => e.stopPropagation()}>
                    <div className="country-search-bar">
                      <FaSearch className="search-icon" />
                      <input
                        type="text"
                        placeholder="Search country or code..."
                        value={countrySearch}
                        onChange={(e) => setCountrySearch(e.target.value)}
                        autoFocus
                        className="country-search-input"
                      />
                    </div>
                    <div className="country-options-list">
                      {filteredCountries.length === 0 ? (
                        <div className="no-country-found">No country found</div>
                      ) : (
                        filteredCountries.map(c => {
                          const isSelected = c.dial_code === countryCode && c.code === selectedCountry.code;
                          return (
                            <button
                              key={`${c.code}-${c.dial_code}`}
                              type="button"
                              className={`country-option-item ${isSelected ? 'selected' : ''}`}
                              onClick={() => {
                                setCountryCode(c.dial_code);
                                setCountryIso(c.code);
                                setIsCountryDropdownOpen(false);
                                setCountrySearch('');
                              }}
                            >
                              <span className="option-flag">{c.flag}</span>
                              <span className="option-name">{c.name}</span>
                              <span className="option-dial">{c.dial_code}</span>
                              {isSelected && <FaCheck className="option-check" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Email (Read only) */}
              <div className="profile-form-group">
                <label className="profile-form-label">
                  <span className="label-text-wrapper">
                    <FaEnvelope className="input-label-icon" /> Email Address
                  </span>
                  <span className="input-badge-readonly">Read only</span>
                </label>
                <input
                  type="text"
                  name="email"
                  value={formData.email}
                  disabled
                  readOnly
                  ref={emailInputRef}
                  className="input-disabled"
                  title={`${formData.email || ''} (Primary account email)`}
                  onFocus={(e) => { e.target.scrollLeft = 0; }}
                />
              </div>

              {/* Gender */}
              <div className="profile-form-group">
                <label className="profile-form-label">
                  <span className="label-text-wrapper">
                    <FaVenusMars className="input-label-icon" /> Gender
                  </span>
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-Binary">Non-Binary</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              {/* Place */}
              <div className="profile-form-group">
                <label className="profile-form-label">
                  <span className="label-text-wrapper">
                    <FaMapMarkerAlt className="input-label-icon" /> Place / City
                  </span>
                </label>
                <input
                  type="text"
                  name="place"
                  placeholder="e.g. Bangalore, Karnataka"
                  value={formData.place}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="profile-actions-bar">
              <button
                type="button"
                className="btn-profile-secondary"
                onClick={() => {
                  setIsEditing(false);
                  setIsCountryDropdownOpen(false);
                  setCountrySearch('');
                  setError('');
                }}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-profile-primary"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <FaSpinner className="fa-spin" style={{ marginRight: 6 }} /> Saving...
                  </>
                ) : (
                  <>
                    <FaCheck style={{ marginRight: 6 }} /> Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default UserProfileModal;
