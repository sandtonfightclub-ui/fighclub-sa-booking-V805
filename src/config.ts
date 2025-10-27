// API Configuration
const config = {
  // Development API URL
  API_URL: import.meta.env.MODE === 'production' 
    ? window.location.origin + '/api'
    : 'http://localhost:5000/api',
  
  // Supabase Functions URL
  SUPABASE_FUNCTIONS_URL: 'https://wofvmxfxznryeauuazie.supabase.co/functions/v1',
  
  // App Configuration
  APP_NAME: 'Fight Club SA',
  APP_VERSION: '1.0.0',
  
  // PayFast Configuration
  PAYFAST: {
    TEST_MODE: import.meta.env.MODE !== 'production',
    MERCHANT_ID: import.meta.env.VITE_PAYFAST_MERCHANT_ID || '12682339',
  },
  
  // WordPress Configuration
  WORDPRESS: {
    SYNC_INTERVAL: 30000, // 30 seconds
  },
  
  // UI Configuration
  THEME: {
    PRIMARY_COLOR: '#ff4444',
    SECONDARY_COLOR: '#1a1a1a',
    SUCCESS_COLOR: '#10b981',
    ERROR_COLOR: '#ef4444',
    WARNING_COLOR: '#f59e0b',
  },
  
  // Pagination
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 10,
    PAGE_SIZE_OPTIONS: [10, 25, 50, 100],
  },
  
  // File Upload
  UPLOAD: {
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
  },
  
  // Date Formats
  DATE_FORMATS: {
    DISPLAY: 'DD/MM/YYYY',
    INPUT: 'YYYY-MM-DD',
    DATETIME: 'DD/MM/YYYY HH:mm',
  },
  
  // Currency
  CURRENCY: {
    CODE: 'ZAR',
    SYMBOL: 'R',
    DECIMAL_PLACES: 2,
  },
  
  // Validation Rules
  VALIDATION: {
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PHONE_REGEX: /^[\+]?[1-9][\d]{0,15}$/,
    PASSWORD_MIN_LENGTH: 6,
  },
  
  // API Timeouts
  TIMEOUTS: {
    REQUEST: 30000, // 30 seconds
    FILE_UPLOAD: 120000, // 2 minutes
  },
};

export default config;