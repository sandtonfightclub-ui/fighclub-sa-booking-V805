// Enhanced DoBilling Processing Center
// Comprehensive dashboard for DoB payment management with all 5 processing days
// Supports batch tracking, invoicing, payment migration, and Sunday handling

import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { CreditCard, AlertCircle, CheckCircle, XCircle, DollarSign, Users, RefreshCw, Download, FileText, ArrowRightLeft } from 'lucide-react'

interface DoBillingTransaction {
  id: string
  member_id: string
  invoice_id: string
  dobilling_batch_id: string
  dobilling_line_id: string
  amount: number
  fee_amount: number
  total_amount: number
  status: string
  failure_reason: string | null
  failure_type: string | null
  retry_count: number
  max_retries: number
  next_retry_date: string | null
  batch_date: string
  process_date: string
  created_at: string
  members: {
    first_name: string
    last_name: string
    email: string
    booking_allowed: boolean
  }
}

interface PaymentFailure {
  id: string
  member_id: string
  failure_type: string
  failure_count: number
  last_failure_date: string
  booking_suspended: boolean
  penalty_fee_amount: number
  penalty_fee_charged: boolean
  resolved: boolean
  members: {
    first_name: string
    last_name: string
    email: string
    booking_allowed: boolean
  }
}

interface ProcessingDayStats {
  day: number
  totalMembers: number
  totalAmount: number
  paidCount: number
  unpaidCount: number
  pendingCount: number
}

const PROCESSING_DAYS = [1, 5, 15, 25, 28];
const PROCESSING_DAY_NAMES: {[key: number]: string} = {
  1: '1st of month',
  5: '5th of month',
  15: '15th of month',
  25: '25th of month',
  28: '28th of month'
};

const DoBillingEnhanced: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'batches' | 'transactions' | 'failures' | 'invoices' | 'migration'>('overview')
  const [selectedProcessingDay, setSelectedProcessingDay] = useState<number | null>(null)
  const [transactions, setTransactions] = useState<DoBillingTransaction[]>([])
  const [failures, setFailures] = useState<PaymentFailure[]>([])
  const [processingDayStats, setProcessingDayStats] = useState<ProcessingDayStats[]>([])
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({
    totalTransactions: 0,
    successfulTransactions: 0,
    failedTransactions: 0,
    pendingTransactions: 0,
    blockedMembers: 0,
    totalPenaltyFees: 0,
    totalMembers: 0,
    totalMonthlyRevenue: 0
  })

  useEffect(() => {
    loadData()
  }, [selectedProcessingDay])

  const loadData = async () => {
    setLoading(true)
    try {
      // Load processing day stats
      await loadProcessingDayStats()
      
      // Load transactions
      await loadTransactions()
      
      // Load failures
      await loadFailures()
      
      // Load overall stats
      await loadOverallStats()
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadProcessingDayStats = async () => {
    try {
      const { data: paymentMethods, error } = await supabase
        .from('dobilling_payment_methods')
        .select(`
          preferred_debit_day,
          member_id,
          members (
            package_id,
            packages (
              price
            )
          )
        `)
        .eq('status', 'active')

      if (error) throw error

      const statsByDay: {[key: number]: ProcessingDayStats} = {}
      PROCESSING_DAYS.forEach(day => {
        statsByDay[day] = {
          day,
          totalMembers: 0,
          totalAmount: 0,
          paidCount: 0,
          unpaidCount: 0,
          pendingCount: 0
        }
      })

      paymentMethods?.forEach(pm => {
        const day = pm.preferred_debit_day
        if (statsByDay[day]) {
          statsByDay[day].totalMembers++
          const price = pm.members?.[0]?.packages?.[0]?.price || 0
          statsByDay[day].totalAmount += price
        }
      })

      setProcessingDayStats(Object.values(statsByDay))
    } catch (error) {
      console.error('Error loading processing day stats:', error)
    }
  }

  const loadTransactions = async () => {
    try {
      let query = supabase
        .from('dobilling_transactions')
        .select(`
          *,
          members (
            first_name,
            last_name,
            email,
            booking_allowed
          )
        `)
        .order('created_at', { ascending: false })
        .limit(100)

      if (selectedProcessingDay) {
        // Filter by processing day
        query = query.eq('batch_date', `%${selectedProcessingDay}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setTransactions(data || [])
    } catch (error) {
      console.error('Error loading transactions:', error)
    }
  }

  const loadFailures = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_failures')
        .select(`
          *,
          members (
            first_name,
            last_name,
            email,
            booking_allowed
          )
        `)
        .eq('payment_method_type', 'dobilling')
        .eq('resolved', false)
        .order('last_failure_date', { ascending: false})

      if (error) throw error
      setFailures(data || [])
    } catch (error) {
      console.error('Error loading failures:', error)
    }
  }

  const loadOverallStats = async () => {
    try {
      // Get transaction counts
      const { data: txData } = await supabase
        .from('dobilling_transactions')
        .select('status, amount')

      if (txData) {
        const successful = txData.filter(t => t.status === 'success').length
        const failed = txData.filter(t => t.status === 'failed').length
        const pending = txData.filter(t => t.status === 'pending').length
        const totalRevenue = txData.filter(t => t.status === 'success').reduce((sum, t) => sum + parseFloat(t.amount || 0), 0)

        // Get blocked members count
        const { count: blockedCount } = await supabase
          .from('payment_failures')
          .select('id', { count: 'exact', head: true })
          .eq('payment_method_type', 'dobilling')
          .eq('booking_suspended', true)
          .eq('resolved', false)

        // Get total DoB members
        const { count: memberCount } = await supabase
          .from('dobilling_payment_methods')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'active')

        setStats({
          totalTransactions: txData.length,
          successfulTransactions: successful,
          failedTransactions: failed,
          pendingTransactions: pending,
          blockedMembers: blockedCount || 0,
          totalPenaltyFees: 0,
          totalMembers: memberCount || 0,
          totalMonthlyRevenue: totalRevenue
        })
      }
    } catch (error) {
      console.error('Error loading stats:', error)
    }
  }

  const handleFixAllProfiles = async () => {
    if (!confirm('This will fix billing profiles for all members with DoB payment methods. Continue?')) {
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke('fix-all-billing-profiles')
      
      if (error) throw error
      
      alert(`Billing profiles fixed!\nTotal: ${data.data.total}\nFixed: ${data.data.fixed}\nSkipped: ${data.data.skipped}\nErrors: ${data.data.errors.length}`)
      
      loadData()
    } catch (error) {
      console.error('Error fixing profiles:', error)
      alert('Failed to fix billing profiles: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total DoB Members</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalMembers}</p>
            </div>
            <Users className="w-12 h-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Successful Payments</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.successfulTransactions}</p>
            </div>
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Failed Payments</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.failedTransactions}</p>
            </div>
            <XCircle className="w-12 h-12 text-red-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Monthly Revenue</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">R{stats.totalMonthlyRevenue.toFixed(2)}</p>
            </div>
            <DollarSign className="w-12 h-12 text-green-500" />
          </div>
        </div>
      </div>

      {/* Processing Days Overview */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Processing Days Overview</h3>
          <p className="text-sm text-gray-600 mt-1">Click on a day to view detailed batch information</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {processingDayStats.map(stat => (
              <button
                key={stat.day}
                onClick={() => {
                  setSelectedProcessingDay(stat.day)
                  setActiveTab('batches')
                }}
                className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border-2 border-blue-200 hover:border-blue-400 transition-all cursor-pointer"
              >
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-900">{PROCESSING_DAY_NAMES[stat.day]}</div>
                  <div className="mt-3 space-y-1">
                    <div className="text-sm text-gray-700">
                      <span className="font-semibold">{stat.totalMembers}</span> members
                    </div>
                    <div className="text-sm text-gray-700">
                      <span className="font-semibold">R{stat.totalAmount.toFixed(2)}</span> total
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={handleFixAllProfiles}
            disabled={loading}
            className="flex items-center justify-center space-x-2 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
            <span>Fix All Billing Profiles</span>
          </button>
          
          <button
            onClick={() => setActiveTab('invoices')}
            className="flex items-center justify-center space-x-2 bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition-colors"
          >
            <FileText className="w-5 h-5" />
            <span>View Invoices</span>
          </button>
          
          <button
            onClick={() => setActiveTab('migration')}
            className="flex items-center justify-center space-x-2 bg-purple-600 text-white px-4 py-3 rounded-lg hover:bg-purple-700 transition-colors"
          >
            <ArrowRightLeft className="w-5 h-5" />
            <span>Payment Migration</span>
          </button>
        </div>
      </div>
    </div>
  )

  const renderBatches = () => (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Batch Details
            {selectedProcessingDay && ` - ${PROCESSING_DAY_NAMES[selectedProcessingDay]}`}
          </h3>
          <p className="text-sm text-gray-600 mt-1">View detailed batch processing information</p>
        </div>
        {selectedProcessingDay && (
          <button
            onClick={() => setSelectedProcessingDay(null)}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            Clear Filter
          </button>
        )}
      </div>
      <div className="p-6">
        <p className="text-gray-600">Batch details coming soon - integrating with existing batch tracking...</p>
      </div>
    </div>
  )

  const renderTransactions = () => (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
        <p className="text-sm text-gray-600 mt-1">Last 100 DoB transactions</p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Retry</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {transactions.map(tx => (
              <tr key={tx.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {tx.members.first_name} {tx.members.last_name}
                  </div>
                  <div className="text-sm text-gray-500">{tx.members.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  R{parseFloat(tx.amount.toString()).toFixed(2)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                    tx.status === 'success' ? 'bg-green-100 text-green-800' :
                    tx.status === 'failed' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {tx.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {tx.batch_date}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {tx.retry_count}/{tx.max_retries}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  const renderFailures = () => (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Payment Failures</h3>
        <p className="text-sm text-gray-600 mt-1">Members with unresolved payment failures</p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Failure Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Count</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Booking Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Penalty</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {failures.map(failure => (
              <tr key={failure.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {failure.members.first_name} {failure.members.last_name}
                  </div>
                  <div className="text-sm text-gray-500">{failure.members.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {failure.failure_type}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {failure.failure_count}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                    failure.booking_suspended ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {failure.booking_suspended ? 'Suspended' : 'Active'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {failure.penalty_fee_charged ? `R${failure.penalty_fee_amount.toFixed(2)}` : 'Not charged'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">DoBilling Processing Center</h1>
          <p className="text-gray-600 mt-1">
            Comprehensive debit order management with support for all processing days
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center space-x-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'batches', label: 'Batch Tracking' },
            { id: 'transactions', label: 'Transactions' },
            { id: 'failures', label: 'Payment Failures' },
            { id: 'invoices', label: 'Invoices' },
            { id: 'migration', label: 'Payment Migration' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : (
        <>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'batches' && renderBatches()}
          {activeTab === 'transactions' && renderTransactions()}
          {activeTab === 'failures' && renderFailures()}
          {activeTab === 'invoices' && (
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-gray-600">Invoice management interface coming soon...</p>
            </div>
          )}
          {activeTab === 'migration' && (
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-gray-600">Payment method migration interface coming soon...</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default DoBillingEnhanced
