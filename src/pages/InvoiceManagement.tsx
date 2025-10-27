import React, { useState, useEffect } from 'react'
import { supabase } from '../supabase'

interface Invoice {
  id: string
  member_id: string
  invoice_number: string
  amount: number
  status: string
  issue_date: string
  due_date: string
  payment_date?: string
  payment_method: string
  expected_payment_date?: string
  notes: string
  overdue_notification_count: number
  last_notification_date?: string
  member?: {
    first_name: string
    last_name: string
    email: string
  }
}

const InvoiceManagement: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [newPaymentDate, setNewPaymentDate] = useState('')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    fetchInvoices()
  }, [filter])

  const fetchInvoices = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('invoices')
        .select(`
          *,
          member:members(
            first_name,
            last_name,
            email
          )
        `)
        .order('created_at', { ascending: false })

      if (filter !== 'all') {
        query = query.eq('status', filter)
      }

      const { data, error } = await query

      if (error) throw error
      setInvoices(data || [])
    } catch (err) {
      console.error('Error fetching invoices:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch invoices')
    } finally {
      setLoading(false)
    }
  }

  const markAsPaid = async (invoiceId: string) => {
    try {
      setProcessing(true)
      const { data, error } = await supabase.functions.invoke('enhanced-payment-notification-system', {
        body: {
          action: 'mark_as_paid',
          invoice_id: invoiceId
        }
      })

      if (error) throw error
      
      await fetchInvoices()
      alert('Invoice marked as paid successfully!')
    } catch (err) {
      console.error('Error marking invoice as paid:', err)
      alert('Failed to mark invoice as paid')
    } finally {
      setProcessing(false)
    }
  }

  const processPayFastPayment = async (invoiceId: string) => {
    try {
      setProcessing(true)
      const { data, error } = await supabase.functions.invoke('enhanced-payment-notification-system', {
        body: {
          action: 'process_payfast_payment',
          invoice_id: invoiceId
        }
      })

      if (error) throw error
      
      await fetchInvoices()
      alert('PayFast payment processed successfully!')
    } catch (err) {
      console.error('Error processing PayFast payment:', err)
      alert('Failed to process PayFast payment')
    } finally {
      setProcessing(false)
    }
  }

  const retryFailedPayment = async (invoiceId: string) => {
    try {
      setProcessing(true)
      const { data, error } = await supabase.functions.invoke('enhanced-payment-notification-system', {
        body: {
          action: 'retry_failed_payment',
          invoice_id: invoiceId
        }
      })

      if (error) throw error
      
      await fetchInvoices()
      alert('Payment retry initiated successfully!')
    } catch (err) {
      console.error('Error retrying payment:', err)
      alert('Failed to retry payment')
    } finally {
      setProcessing(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'overdue':
        return 'bg-red-100 text-red-800'
      case 'payment_failed':
        return 'bg-orange-100 text-orange-800'
      case 'pending_payment':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoice Management</h1>
          <p className="text-gray-600 mt-1">
            {invoices.length} invoice{invoices.length !== 1 ? 's' : ''} found
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex space-x-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'all' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Invoices
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'pending' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Pending
          </button>
          <button
            onClick={() => setFilter('paid')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'paid' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Paid
          </button>
          <button
            onClick={() => setFilter('overdue')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'overdue' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Overdue
          </button>
          <button
            onClick={() => setFilter('payment_failed')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'payment_failed' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Failed
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Invoice
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Due Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Method
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {invoice.invoice_number}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(invoice.issue_date).toLocaleDateString()}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {invoice.member?.first_name} {invoice.member?.last_name}
                    </div>
                    <div className="text-sm text-gray-500">{invoice.member?.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {formatCurrency(invoice.amount)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      getStatusColor(invoice.status)
                    }`}>
                      {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(invoice.due_date).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        invoice.payment_method === 'payfast' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {invoice.payment_method === 'payfast' ? 'PayFast' : 'Cash'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex space-x-2 justify-end">
                      {(invoice.status === 'pending' || invoice.status === 'overdue') && (
                        <>
                          <button
                            onClick={() => markAsPaid(invoice.id)}
                            disabled={processing}
                            className="text-green-600 hover:text-green-900 disabled:opacity-50 text-xs"
                          >
                            Mark Paid
                          </button>
                          {invoice.payment_method === 'payfast' && (
                            <button
                              onClick={() => processPayFastPayment(invoice.id)}
                              disabled={processing}
                              className="text-blue-600 hover:text-blue-900 disabled:opacity-50 text-xs"
                            >
                              Process PayFast
                            </button>
                          )}
                        </>
                      )}
                      {invoice.status === 'payment_failed' && (
                        <button
                          onClick={() => retryFailedPayment(invoice.id)}
                          disabled={processing}
                          className="text-orange-600 hover:text-orange-900 disabled:opacity-50 text-xs"
                        >
                          Retry Payment
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default InvoiceManagement
