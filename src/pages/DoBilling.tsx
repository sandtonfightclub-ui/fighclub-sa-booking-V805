import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { CreditCard, AlertCircle, CheckCircle, XCircle, DollarSign, Users, RefreshCw } from 'lucide-react'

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

const DoBilling: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'failures' | 'blocked'>('overview')
  const [transactions, setTransactions] = useState<DoBillingTransaction[]>([])
  const [failures, setFailures] = useState<PaymentFailure[]>([])
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({
    totalTransactions: 0,
    successfulTransactions: 0,
    failedTransactions: 0,
    pendingTransactions: 0,
    blockedMembers: 0,
    totalPenaltyFees: 0
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      // Load transactions
      const { data: txData, error: txError } = await supabase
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

      if (txError) throw txError
      setTransactions(txData || [])

      // Load failures
      const { data: failData, error: failError } = await supabase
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
        .order('last_failure_date', { ascending: false })

      if (failError) throw failError
      setFailures(failData || [])

      // Calculate stats
      const successful = txData?.filter(t => t.status === 'success').length || 0
      const failed = txData?.filter(t => t.status.startsWith('failed_')).length || 0
      const pending = txData?.filter(t => t.status === 'pending' || t.status === 'submitted').length || 0
      const blocked = failData?.filter(f => f.booking_suspended).length || 0
      const totalFees = failData?.reduce((sum, f) => sum + (f.penalty_fee_amount || 0), 0) || 0

      setStats({
        totalTransactions: txData?.length || 0,
        successfulTransactions: successful,
        failedTransactions: failed,
        pendingTransactions: pending,
        blockedMembers: blocked,
        totalPenaltyFees: totalFees
      })

    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRestoreBooking = async (memberId: string) => {
    if (!confirm('Are you sure you want to restore booking privileges for this member?')) {
      return
    }

    try {
      // Update member booking_allowed
      const { error: memberError } = await supabase
        .from('members')
        .update({ booking_allowed: true })
        .eq('id', memberId)

      if (memberError) throw memberError

      // Resolve payment failures
      const { error: failError } = await supabase
        .from('payment_failures')
        .update({ 
          resolved: true,
          resolved_date: new Date().toISOString()
        })
        .eq('member_id', memberId)
        .eq('payment_method_type', 'dobilling')
        .eq('resolved', false)

      if (failError) throw failError

      alert('Booking privileges restored successfully')
      loadData()
    } catch (error) {
      console.error('Error restoring booking:', error)
      alert('Failed to restore booking privileges')
    }
  }

  const handleMarkAsPaid = async (transactionId: string) => {
    if (!confirm('Mark this transaction as paid? This will restore member booking privileges.')) {
      return
    }

    try {
      // Get transaction details
      const { data: transaction, error } = await supabase
        .from('dobilling_transactions')
        .select('*')
        .eq('id', transactionId)
        .maybeSingle()

      if (error) throw error
      if (!transaction) throw new Error('Transaction not found')

      // Update transaction
      const { error: txError } = await supabase
        .from('dobilling_transactions')
        .update({
          status: 'success',
          transaction_date: new Date().toISOString()
        })
        .eq('id', transactionId)

      if (txError) throw txError

      // Update invoice if exists
      if (transaction.invoice_id) {
        await supabase
          .from('invoices')
          .update({ status: 'paid' })
          .eq('id', transaction.invoice_id)
      }

      // Restore booking
      await supabase
        .from('members')
        .update({ booking_allowed: true })
        .eq('id', transaction.member_id)

      // Resolve failures
      await supabase
        .from('payment_failures')
        .update({
          resolved: true,
          resolved_date: new Date().toISOString()
        })
        .eq('member_id', transaction.member_id)
        .eq('payment_method_type', 'dobilling')
        .eq('resolved', false)

      alert('Transaction marked as paid successfully')
      loadData()
    } catch (error) {
      console.error('Error marking as paid:', error)
      alert('Failed to mark transaction as paid')
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
      success: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Success' },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: AlertCircle, label: 'Pending' },
      submitted: { color: 'bg-blue-100 text-blue-800', icon: RefreshCw, label: 'Submitted' },
      processing: { color: 'bg-blue-100 text-blue-800', icon: RefreshCw, label: 'Processing' },
      failed_insufficient_funds: { color: 'bg-orange-100 text-orange-800', icon: XCircle, label: 'Insufficient Funds' },
      failed_stopped_payment: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Stopped Payment' },
      failed_reversed_payment: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Reversed' },
      failed_other: { color: 'bg-gray-100 text-gray-800', icon: XCircle, label: 'Failed' },
    }

    const config = statusConfig[status] || statusConfig.failed_other
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">DoBilling Management</h1>
        <p className="text-gray-600">Manage debit order payments and failed transactions</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Transactions</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalTransactions}</p>
            </div>
            <CreditCard className="w-8 h-8 text-gray-400" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Successful</p>
              <p className="text-2xl font-bold text-green-600">{stats.successfulTransactions}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Failed</p>
              <p className="text-2xl font-bold text-red-600">{stats.failedTransactions}</p>
            </div>
            <XCircle className="w-8 h-8 text-red-400" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pendingTransactions}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Blocked Members</p>
              <p className="text-2xl font-bold text-orange-600">{stats.blockedMembers}</p>
            </div>
            <Users className="w-8 h-8 text-orange-400" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Penalty Fees</p>
              <p className="text-2xl font-bold text-red-600">R{stats.totalPenaltyFees}</p>
            </div>
            <DollarSign className="w-8 h-8 text-red-400" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('transactions')}
              className={`px-6 py-3 border-b-2 font-medium text-sm ${
                activeTab === 'transactions'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All Transactions
            </button>
            <button
              onClick={() => setActiveTab('failures')}
              className={`px-6 py-3 border-b-2 font-medium text-sm ${
                activeTab === 'failures'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Failed Payments ({failures.length})
            </button>
            <button
              onClick={() => setActiveTab('blocked')}
              className={`px-6 py-3 border-b-2 font-medium text-sm ${
                activeTab === 'blocked'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Blocked Members ({stats.blockedMembers})
            </button>
          </nav>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-4">Loading...</p>
            </div>
          ) : (
            <>
              {/* Transactions Tab */}
              {activeTab === 'transactions' && (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Retries</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {tx.members.first_name} {tx.members.last_name}
                              </div>
                              <div className="text-sm text-gray-500">{tx.members.email}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">R{tx.total_amount.toFixed(2)}</div>
                            {tx.fee_amount > 0 && (
                              <div className="text-xs text-red-600">+R{tx.fee_amount} penalty</div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(tx.status)}
                            {tx.failure_reason && (
                              <div className="text-xs text-gray-500 mt-1">{tx.failure_reason}</div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(tx.batch_date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {tx.retry_count} / {tx.max_retries}
                            {tx.next_retry_date && (
                              <div className="text-xs">Next: {new Date(tx.next_retry_date).toLocaleDateString()}</div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {tx.status.startsWith('failed_') && (
                              <button
                                onClick={() => handleMarkAsPaid(tx.id)}
                                className="text-blue-600 hover:text-blue-900"
                              >
                                Mark as Paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Failures Tab */}
              {activeTab === 'failures' && (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Failure Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Count</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Penalty Fee</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Failure</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {failures.map((failure) => (
                        <tr key={failure.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {failure.members.first_name} {failure.members.last_name}
                              </div>
                              <div className="text-sm text-gray-500">{failure.members.email}</div>
                              {failure.booking_suspended && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 mt-1">
                                  Bookings Suspended
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {failure.failure_type.replace(/_/g, ' ').toUpperCase()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {failure.failure_count}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {failure.penalty_fee_amount > 0 ? (
                              <div>
                                <div className="text-sm font-medium text-red-600">
                                  R{failure.penalty_fee_amount.toFixed(2)}
                                </div>
                                {failure.penalty_fee_charged && (
                                  <span className="text-xs text-green-600">Charged</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-gray-500">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(failure.last_failure_date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {failure.booking_suspended && (
                              <button
                                onClick={() => handleRestoreBooking(failure.member_id)}
                                className="text-green-600 hover:text-green-900"
                              >
                                Restore Booking
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Blocked Members Tab */}
              {activeTab === 'blocked' && (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Failure Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Failures</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Penalty</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {failures.filter(f => f.booking_suspended).map((failure) => (
                        <tr key={failure.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {failure.members.first_name} {failure.members.last_name}
                              </div>
                              <div className="text-sm text-gray-500">{failure.members.email}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                              {failure.failure_type.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {failure.failure_count} time(s)
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {failure.penalty_fee_amount > 0 && (
                              <span className="text-red-600 font-medium">R{failure.penalty_fee_amount.toFixed(2)}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <button
                              onClick={() => handleRestoreBooking(failure.member_id)}
                              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded"
                            >
                              Restore Access
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Refresh Button */}
      <div className="mt-4">
        <button
          onClick={loadData}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded inline-flex items-center"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh Data
        </button>
      </div>
    </div>
  )
}

export default DoBilling
