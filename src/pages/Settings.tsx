import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface Settings {
  siteName: string;
  adminEmail: string;
  payFastMerchantId: string;
  payFastMerchantKey: string;
  payFastPassphrase: string;
  payFastTestMode: boolean;
  wordPressUrl: string;
  wordPressUsername: string;
  wordPressPassword: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  defaultCurrency: string;
  taxRate: number;
}

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<Settings>({
    siteName: 'Fight Club SA',
    adminEmail: '',
    payFastMerchantId: '',
    payFastMerchantKey: '',
    payFastPassphrase: '',
    payFastTestMode: true,
    wordPressUrl: '',
    wordPressUsername: '',
    wordPressPassword: '',
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPassword: '',
    defaultCurrency: 'ZAR',
    taxRate: 15
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('settings', {
        method: 'GET'
      });
      
      if (error) {
        throw error;
      }
      
      if (data) {
        setSettings(data);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast.error('Failed to load settings');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('settings', {
        method: 'POST',
        body: settings
      });

      if (error) {
        throw error;
      }

      toast.success('Settings updated successfully!');
    } catch (error: any) {
      const errorMessage = error?.message || 'Error updating settings';
      toast.error(errorMessage);
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof Settings, value: any) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const testPayFastConnection = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('payfast-test', {
        body: {
          merchantId: settings.payFastMerchantId,
          merchantKey: settings.payFastMerchantKey,
          testMode: settings.payFastTestMode
        }
      });

      if (error) {
        throw error;
      }

      toast.success('PayFast connection successful!');
    } catch (error: any) {
      const errorMessage = error?.message || 'Error testing PayFast connection';
      toast.error(errorMessage);
      console.error('PayFast test error:', error);
    }
  };

  const testWordPressConnection = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('wordpress-test', {
        body: {
          url: settings.wordPressUrl,
          username: settings.wordPressUsername,
          password: settings.wordPressPassword
        }
      });

      if (error) {
        // Handle error object from edge function
        const errorData = typeof error === 'object' && 'error' in error ? error : null;
        let errorMessage = errorData?.error || error?.message || 'WordPress connection failed';
        if (errorData?.suggestion) {
          errorMessage += ` ${errorData.suggestion}`;
        }
        toast.error(errorMessage);
        return;
      }
      
      if (data) {
        toast.success(`WordPress connection successful! Using ${data.auth_method || 'standard'} authentication.`);
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Error testing WordPress connection';
      toast.error(errorMessage);
      console.error('WordPress test error:', error);
    }
  };

  const tabs = [
    { id: 'general', name: 'General', icon: '⚙️' },
    { id: 'payments', name: 'Payments', icon: '💳' },
    { id: 'wordpress', name: 'WordPress', icon: '🔗' },
    { id: 'email', name: 'Email', icon: '📧' }
  ];

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg shadow-xl overflow-hidden border border-gray-700"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-4">
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-red-100 mt-1">Configure your application settings</p>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-700">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-red-500 text-red-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* General Settings */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Site Name
                </label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => handleInputChange('siteName', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Admin Email
                </label>
                <input
                  type="email"
                  value={settings.adminEmail}
                  onChange={(e) => handleInputChange('adminEmail', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Default Currency
                </label>
                <select
                  value={settings.defaultCurrency}
                  onChange={(e) => handleInputChange('defaultCurrency', e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="ZAR">South African Rand (ZAR)</option>
                  <option value="USD">US Dollar (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={settings.taxRate}
                  onChange={(e) => handleInputChange('taxRate', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>
          )}

          {/* Payment Settings */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-white mb-4">PayFast Configuration</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Merchant ID
                    </label>
                    <input
                      type="text"
                      value={settings.payFastMerchantId}
                      onChange={(e) => handleInputChange('payFastMerchantId', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="12682339"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Merchant Key
                    </label>
                    <input
                      type="password"
                      value={settings.payFastMerchantKey}
                      onChange={(e) => handleInputChange('payFastMerchantKey', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="alns2xkb12sis"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Passphrase
                    </label>
                    <input
                      type="password"
                      value={settings.payFastPassphrase}
                      onChange={(e) => handleInputChange('payFastPassphrase', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="FightClubSA7880"
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="testMode"
                      checked={settings.payFastTestMode}
                      onChange={(e) => handleInputChange('payFastTestMode', e.target.checked)}
                      className="mr-2 rounded bg-gray-800 border-gray-600 text-red-500 focus:ring-red-500"
                    />
                    <label htmlFor="testMode" className="text-sm text-gray-300">
                      Enable Test Mode
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={testPayFastConnection}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
                  >
                    Test PayFast Connection
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* WordPress Settings */}
          {activeTab === 'wordpress' && (
            <div className="space-y-6">
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-white mb-4">WordPress Integration</h3>
                
                {/* Information Banner */}
                <div className="bg-blue-900/50 border border-blue-500/30 rounded-lg p-4 mb-6">
                  <h4 className="text-blue-200 font-medium mb-2">Secure Authentication Setup</h4>
                  <p className="text-blue-100 text-sm mb-3">
                    We recommend using WordPress Application Passwords for secure authentication without enabling wp-login.
                  </p>
                  <div className="text-blue-100 text-sm space-y-1">
                    <p><strong>To generate an Application Password:</strong></p>
                    <ol className="list-decimal list-inside space-y-1 ml-2">
                      <li>Log into your WordPress admin dashboard</li>
                      <li>Go to Users → Your Profile</li>
                      <li>Scroll down to "Application Passwords" section</li>
                      <li>Enter "Fight Club SA" as the name and click "Add New Application Password"</li>
                      <li>Copy the generated password (format: xxxx xxxx xxxx xxxx)</li>
                    </ol>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      WordPress Site URL
                    </label>
                    <input
                      type="url"
                      value={settings.wordPressUrl}
                      onChange={(e) => handleInputChange('wordPressUrl', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="https://yoursite.com"
                    />
                    <p className="text-gray-400 text-xs mt-1">The full URL to your WordPress site</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      WordPress Username
                    </label>
                    <input
                      type="text"
                      value={settings.wordPressUsername}
                      onChange={(e) => handleInputChange('wordPressUsername', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="admin"
                    />
                    <p className="text-gray-400 text-xs mt-1">Your WordPress admin username</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      WordPress Password
                    </label>
                    <input
                      type="password"
                      value={settings.wordPressPassword}
                      onChange={(e) => handleInputChange('wordPressPassword', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="xxxx xxxx xxxx xxxx"
                    />
                    <p className="text-gray-400 text-xs mt-1">
                      {settings.wordPressPassword && settings.wordPressPassword.includes(' ') 
                        ? 'Application Password detected (recommended)' 
                        : 'Use Application Password (recommended) or regular password'}
                    </p>
                  </div>

                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={testWordPressConnection}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors flex items-center"
                    >
                      Test Connection
                    </button>
                    
                    <a
                      href={settings.wordPressUrl ? `${settings.wordPressUrl}/wp-admin/profile.php#application-passwords-section` : '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md transition-colors flex items-center"
                    >
                      Generate App Password
                    </a>
                  </div>
                </div>
              </div>
              
              {/* Security Notice */}
              <div className="bg-yellow-900/50 border border-yellow-500/30 rounded-lg p-4">
                <h4 className="text-yellow-200 font-medium mb-2">Security Notice</h4>
                <p className="text-yellow-100 text-sm">
                  Application Passwords are more secure than regular passwords and don't require wp-login to be enabled. 
                  They can be revoked at any time from your WordPress profile page.
                </p>
              </div>
            </div>
          )}

          {/* Email Settings */}
          {activeTab === 'email' && (
            <div className="space-y-6">
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-white mb-4">SMTP Configuration</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      SMTP Host
                    </label>
                    <input
                      type="text"
                      value={settings.smtpHost}
                      onChange={(e) => handleInputChange('smtpHost', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="smtp.gmail.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      SMTP Port
                    </label>
                    <input
                      type="number"
                      value={settings.smtpPort}
                      onChange={(e) => handleInputChange('smtpPort', parseInt(e.target.value))}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="587"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      SMTP Username
                    </label>
                    <input
                      type="email"
                      value={settings.smtpUser}
                      onChange={(e) => handleInputChange('smtpUser', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="your-email@gmail.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      SMTP Password
                    </label>
                    <input
                      type="password"
                      value={settings.smtpPassword}
                      onChange={(e) => handleInputChange('smtpPassword', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="your-app-password"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Save Button */}
          <div className="mt-8 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-md font-medium transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                'Save Settings'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default Settings;