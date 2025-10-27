import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useStaffAuth } from '../contexts/StaffAuthContext';
import { format } from 'date-fns';

interface PayFastTransaction {
  id: string;
  member_id: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'failed' | 'pending';
  transaction_type: 'tokenization' | 'ad_hoc_charge';
  payfast_payment_id?: string;
  created_at: string;
  updated_at: string;
  member?: {
    first_name: string;
    last_name: string;
    email: string;
  };
}

interface TokenizationStatus {
  member_id: string;
  payfast_token?: string;
  token_status: 'active' | 'inactive' | 'pending';
  last_tokenization_date?: string;
  member?: {
    first_name: string;
    last_name: string;
    email: string;
  };
}

interface WebhookLog {
  id: string;
  webhook_type: string;
  payfast_data: any;
  processed: boolean;
  created_at: string;
  error_message?: string;
}

const PayFast: React.FC = () => {
  const { staffUser, hasPermission } = useStaffAuth();
  const [activeTab, setActiveTab] = useState('transactions');
  
  // Transaction data and state
  const [transactions, setTransactions] = useState<PayFastTransaction[]>([]);
  const [selectedTransactions, setSelectedTransactions] = useState<string[]>([]);
  const [transactionFilters, setTransactionFilters] = useState({
    status: '',
    startDate: '',
    endDate: ''
  });
  const [selectAll, setSelectAll] = useState(false);
  
  // Tokenization data
  const [tokenizations, setTokenizations] = useState<TokenizationStatus[]>([]);
  
  // Webhook data
  const [webhooks, setWebhooks] = useState<WebhookLog[]>([]);
  
  // Loading states
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Check permission
  if (!hasPermission('view_financial')) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view financial data.</p>
        </div>
      </div>
    );
  }

  // Load transaction data
  const loadTransactions = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('payfast_transactions')
        .select('*')
        .order('created_at', { ascending: false });

      // Apply filters
      if (transactionFilters.status) {
        query = query.eq('status', transactionFilters.status);
      }
      if (transactionFilters.startDate) {
        query = query.gte('created_at', transactionFilters.startDate);
      }
      if (transactionFilters.endDate) {
        query = query.lte('created_at', transactionFilters.endDate + 'T23:59:59');
      }

      const { data, error } = await query;
      if (error) throw error;
      
      // Transform data to include member info from registration_data when available
      const transformedData = (data || []).map(transaction => {
        // If we have member info from the foreign key, use it
        if (transaction.member) {
          return transaction;
        }
        
        // Otherwise, try to get member info from registration_data
        const registrationData = transaction.registration_data;
        if (registrationData) {
          return {
            ...transaction,
            member: {
              first_name: registrationData.first_name || 'Unknown',
              last_name: registrationData.last_name || 'Unknown',
              email: registrationData.email || 'Unknown'
            }
          };
        }
        
        // Fallback if no member info is available
        return {
          ...transaction,
          member: {
            first_name: 'Unknown',
            last_name: 'Member',
            email: 'Unknown'
          }
        };
      });
      
      setTransactions(transformedData);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load tokenization status
  const loadTokenizations = async () => {
    try {
      const { data, error } = await supabase
        .from('member_payfast_tokens')
        .select(`
          *,
          member:members!member_payfast_tokens_member_id_fkey (
            first_name,
            last_name,
            email
          )
        `)
        .order('last_tokenization_date', { ascending: false });

      if (error) throw error;
      setTokenizations(data || []);
    } catch (error) {
      console.error('Error loading tokenizations:', error);
    }
  };

  // Load webhook logs
  const loadWebhooks = async () => {
    try {
      const { data, error } = await supabase
        .from('payfast_webhook_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setWebhooks(data || []);
    } catch (error) {
      console.error('Error loading webhooks:', error);
    }
  };

  // Handle select all/none
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedTransactions([]);
    } else {
      const filteredTransactions = transactions.filter(t => 
        !transactionFilters.status || t.status === transactionFilters.status
      );
      setSelectedTransactions(filteredTransactions.map(t => t.id));
    }
    setSelectAll(!selectAll);
  };

  // Handle individual selection
  const handleSelectTransaction = (transactionId: string) => {
    setSelectedTransactions(prev => {
      if (prev.includes(transactionId)) {
        return prev.filter(id => id !== transactionId);
      } else {
        return [...prev, transactionId];
      }
    });
  };

  // Manual submit selected unpaid transactions
  const handleManualSubmit = async () => {
    if (selectedTransactions.length === 0) {
      alert('Please select transactions to submit.');
      return;
    }

    const unpaidTransactions = transactions.filter(t => 
      selectedTransactions.includes(t.id) && t.status === 'unpaid'
    );

    if (unpaidTransactions.length === 0) {
      alert('Please select unpaid transactions only.');
      return;
    }

    if (!confirm(`Submit ${unpaidTransactions.length} unpaid transaction(s) manually?`)) {
      return;
    }

    setSubmitting(true);
    try {
      for (const transaction of unpaidTransactions) {
        // Call edge function to retry payment
        const { error } = await supabase.functions.invoke('payfast-adhoc-charge', {
          body: {
            member_id: transaction.member_id,
            amount: transaction.amount,
            transaction_id: transaction.id
          }
        });

        if (error) {
          console.error(`Error retrying payment for transaction ${transaction.id}:`, error);
        }
      }

      alert('Payment retry requests submitted. Check transaction status in a few minutes.');
      setSelectedTransactions([]);
      setSelectAll(false);
      loadTransactions();
    } catch (error) {
      console.error('Error submitting manual payments:', error);
      alert('Error submitting payments. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Test payment verification
  const handleTestVerification = async (memberId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('verify-payfast-payment', {
        body: { member_id: memberId }
      });

      if (error) throw error;
      
      alert(`Verification result: ${JSON.stringify(data, null, 2)}`);
    } catch (error) {
      console.error('Error verifying payment:', error);
      alert('Error verifying payment status.');
    }
  };

  // Load data on component mount and tab change
  useEffect(() => {
    if (activeTab === 'transactions') {
      loadTransactions();
    } else if (activeTab === 'tokenization') {
      loadTokenizations();
    } else if (activeTab === 'webhooks') {
      loadWebhooks();
    }
  }, [activeTab, transactionFilters]);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">PayFast Management</h1>
        <p className="text-gray-600">Manage PayFast transactions, tokenization, and webhook logs</p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'transactions', label: 'Transactions' },
            { key: 'tokenization', label: 'Tokenization Status' },
            { key: 'webhooks', label: 'Webhook Logs' },
            { key: 'verification', label: 'Payment Verification' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Transactions Tab */}
      {activeTab === 'transactions' && (
        <div>
          {/* Filters */}
          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <h3 className="text-lg font-medium mb-3">Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={transactionFilters.status}
                  onChange={(e) => setTransactionFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">All Status</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="failed">Failed</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={transactionFilters.startDate}
                  onChange={(e) => setTransactionFilters(prev => ({ ...prev, startDate: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input
                  type="date"
                  value={transactionFilters.endDate}
                  onChange={(e) => setTransactionFilters(prev => ({ ...prev, endDate: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => setTransactionFilters({ status: '', startDate: '', endDate: '' })}
                  className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>

          {/* Selection Actions */}
          <div className="bg-blue-50 p-4 rounded-lg mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectAll}
                    onChange={handleSelectAll}
                    className="mr-2"
                  />
                  Select All ({transactions.length} transactions)
                </label>
                <span className="text-sm text-gray-600">
                  {selectedTransactions.length} selected
                </span>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={handleManualSubmit}
                  disabled={selectedTransactions.length === 0 || submitting}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Submitting...' : 'Manual Submit Unpaid'}
                </button>
              </div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg font-medium mb-4">Transaction History</h3>
              {loading ? (
                <div className="text-center py-4">Loading transactions...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PayFast ID</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {transactions.map((transaction) => (
                        <tr key={transaction.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              checked={selectedTransactions.includes(transaction.id)}
                              onChange={() => handleSelectTransaction(transaction.id)}
                              className="rounded"
                            />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {transaction.member?.first_name} {transaction.member?.last_name}
                              </div>
                              <div className="text-sm text-gray-500">{transaction.member?.email}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            R{transaction.amount.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              transaction.status === 'paid' ? 'bg-green-100 text-green-800' :
                              transaction.status === 'unpaid' ? 'bg-red-100 text-red-800' :
                              transaction.status === 'failed' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {transaction.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {transaction.transaction_type}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {format(new Date(transaction.created_at), 'MMM dd, yyyy HH:mm')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {transaction.payfast_payment_id || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {transactions.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No transactions found
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tokenization Status Tab */}
      {activeTab === 'tokenization' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium mb-4">Member Tokenization Status</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Token Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Tokenization</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tokenizations.map((token) => (
                    <tr key={token.member_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {token.member?.first_name} {token.member?.last_name}
                          </div>
                          <div className="text-sm text-gray-500">{token.member?.email}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          token.token_status === 'active' ? 'bg-green-100 text-green-800' :
                          token.token_status === 'inactive' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {token.token_status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {token.last_tokenization_date ? 
                          format(new Date(token.last_tokenization_date), 'MMM dd, yyyy HH:mm') : 
                          'Never'
                        }
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <button
                          onClick={() => handleTestVerification(token.member_id)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Verify
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tokenizations.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No tokenization records found
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Webhook Logs Tab */}
      {activeTab === 'webhooks' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium mb-4">PayFast Webhook Logs (Last 100)</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Processed</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Error</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {webhooks.map((webhook) => (
                    <tr key={webhook.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {format(new Date(webhook.created_at), 'MMM dd, yyyy HH:mm:ss')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {webhook.webhook_type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          webhook.processed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {webhook.processed ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-xs truncate">
                        {JSON.stringify(webhook.payfast_data)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 max-w-xs truncate">
                        {webhook.error_message || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {webhooks.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No webhook logs found
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payment Verification Tab */}
      {activeTab === 'verification' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium mb-4">Payment Verification Tools</h3>
            <div className="space-y-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Quick Actions</h4>
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      const memberId = prompt('Enter Member ID:');
                      if (memberId) handleTestVerification(memberId);
                    }}
                    className="block w-full text-left px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Verify Payment Status for Member
                  </button>
                </div>
              </div>
              
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Manual Actions</h4>
                <p className="text-sm text-gray-600 mb-3">
                  These tools allow you to manually trigger PayFast operations. Use with caution.
                </p>
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      const memberId = prompt('Enter Member ID for tokenization retry:');
                      if (memberId && confirm('Retry tokenization for this member?')) {
                        supabase.functions.invoke('payfast-tokenization', {
                          body: { member_id: memberId }
                        }).then(result => {
                          alert(`Tokenization result: ${JSON.stringify(result, null, 2)}`);
                        });
                      }
                    }}
                    className="block w-full text-left px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700"
                  >
                    Retry Member Tokenization
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayFast;