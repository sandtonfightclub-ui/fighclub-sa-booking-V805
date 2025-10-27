import React, { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { MembershipPackage } from '../lib/memberService'
import { Download, Plus, FileText, AlertCircle, CheckCircle, Clock } from 'lucide-react'

interface Invoice {
  id: string
  member_id: string
  invoice_number: string
  amount: number
  due_date: string
  invoice_date?: string
  billing_period_start?: string
  billing_period_end?: string
  status: string
  notes: string
  description?: string
  payment_method_type?: string
  package_id: string
  created_at: string
  updated_at: string
}

interface InvoiceLineItem {
  id: string
  invoice_id: string
  description: string
  quantity: number
  unit_price: number
  amount: number
}

interface MemberInvoicesProps {
  invoices: Invoice[]
  packages: MembershipPackage[]
  memberId: string
  memberEmail?: string
  packageId?: string
  onUpdate: () => void
}

const MemberInvoices: React.FC<MemberInvoicesProps> = ({ invoices, packages, memberId, memberEmail, packageId, onUpdate }) => {
  // Ensure invoices is always an array
  const safeInvoices = Array.isArray(invoices) ? invoices : []
  const [showCreateInvoice, setShowCreateInvoice] = useState(false)
  const [showEnhancedCreate, setShowEnhancedCreate] = useState(false)
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([])
  const [loading, setLoading] = useState(false)
  const [invoiceData, setInvoiceData] = useState({
    amount: '',
    due_date: '',
    notes: ''
  })
  
  const [newInvoice, setNewInvoice] = useState({
    amount: '',
    paymentDueDate: '',
    description: '',
    lineItems: [
      { description: 'Monthly Membership Fee', quantity: 1, unitPrice: '', amount: '' }
    ]
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'overdue':
        return 'bg-red-100 text-red-800'
      case 'cancelled':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPackageName = (packageId: string) => {
    const pkg = packages.find(p => p.id === packageId)
    return pkg ? pkg.name : 'Unknown Package'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-ZA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount)
  }

  const handleCreateInvoice = async () => {
    try {
      setLoading(true)
      
      console.log('Creating invoice with data:', {
        member_id: memberId,
        amount: parseFloat(invoiceData.amount),
        due_date: invoiceData.due_date,
        description: invoiceData.notes
      })
      
      const { data, error } = await supabase.functions.invoke('ad-hoc-invoice-creator', {
        body: {
          member_id: memberId,
          amount: parseFloat(invoiceData.amount),
          due_date: invoiceData.due_date,
          description: invoiceData.notes,
          payment_method: 'cash',
          mark_as_paid: false
        }
      })

      console.log('Invoice creation response:', { data, error })

      if (error) {
        console.error('Invoice creation error:', error)
        throw error
      }

      if (data?.error) {
        console.error('Invoice creation error from data:', data.error)
        throw new Error(data.error.message || 'Failed to create invoice')
      }

      alert('Invoice created successfully!')
      setShowCreateInvoice(false)
      setInvoiceData({ amount: '', due_date: '', notes: '' })
      onUpdate()
    } catch (err) {
      console.error('Error creating invoice:', err)
      alert(`Failed to create invoice: ${err.message || 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateEnhancedInvoice = async () => {
    if (!newInvoice.amount || !newInvoice.paymentDueDate) {
      alert('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      // Create ad-hoc invoice (no package required)
      const { data, error } = await supabase.functions.invoke('ad-hoc-invoice-creator', {
        body: {
          member_id: memberId,
          amount: parseFloat(newInvoice.amount),
          due_date: newInvoice.paymentDueDate,
          description: newInvoice.description || newInvoice.lineItems.map(item => item.description).join(', '),
          payment_method: 'manual',
          mark_as_paid: false
        }
      })

      if (error) throw error

      if (data?.error) {
        throw new Error(data.error.message || 'Failed to create invoice')
      }

      alert('Invoice created successfully!')
      setShowEnhancedCreate(false)
      resetNewInvoiceForm()
      onUpdate()
    } catch (error) {
      console.error('Error creating invoice:', error)
      alert('Failed to create invoice: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const resetNewInvoiceForm = () => {
    setNewInvoice({
      amount: '',
      paymentDueDate: '',
      description: '',
      lineItems: [
        { description: 'Monthly Membership Fee', quantity: 1, unitPrice: '', amount: '' }
      ]
    })
  }

  const addLineItem = () => {
    setNewInvoice(prev => ({
      ...prev,
      lineItems: [
        ...prev.lineItems,
        { description: '', quantity: 1, unitPrice: '', amount: '' }
      ]
    }))
  }

  const removeLineItem = (index: number) => {
    setNewInvoice(prev => ({
      ...prev,
      lineItems: prev.lineItems.filter((_, i) => i !== index)
    }))
  }

  const updateLineItem = (index: number, field: string, value: string | number) => {
    setNewInvoice(prev => {
      const updated = [...prev.lineItems]
      updated[index] = { ...updated[index], [field]: value }
      
      // Auto-calculate amount
      if (field === 'quantity' || field === 'unitPrice') {
        const qty = field === 'quantity' ? parseFloat(value.toString()) : parseFloat(updated[index].quantity.toString())
        const price = field === 'unitPrice' ? parseFloat(value.toString()) : parseFloat(updated[index].unitPrice.toString())
        updated[index].amount = (qty * price).toFixed(2)
      }
      
      // Calculate total
      const total = updated.reduce((sum, item) => sum + parseFloat(item.amount.toString() || '0'), 0)
      
      return {
        ...prev,
        lineItems: updated,
        amount: total.toFixed(2)
      }
    })
  }

  const viewInvoiceDetails = async (invoice: Invoice) => {
    setSelectedInvoice(invoice)
    
    // Fetch line items
    const { data } = await supabase
      .from('invoice_line_items')
      .select('*')
      .eq('invoice_id', invoice.id)
    
    setLineItems(data || [])
  }

  const downloadInvoice = async (invoice: Invoice) => {
    try {
      // Get member details
      const { data: memberData } = await supabase
        .from('members')
        .select('first_name, last_name, email, phone')
        .eq('id', memberId)
        .maybeSingle()

      const memberName = memberData ? `${memberData.first_name} ${memberData.last_name}` : memberEmail || 'N/A'
      const memberPhone = memberData?.phone || 'N/A'

      // Get line items for the invoice
      const { data: invoiceLineItems } = await supabase
        .from('invoice_line_items')
        .select('*')
        .eq('invoice_id', invoice.id)

      const invoiceDate = new Date(invoice.invoice_date || invoice.created_at)
      const dueDate = new Date(invoice.due_date)
      
      // Create professional HTML invoice
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Invoice ${invoice.invoice_number}</title>
          <style>
            @page { 
              size: A4; 
              margin: 0.5in; 
            }
            body { 
              font-family: Arial, sans-serif; 
              line-height: 1.4; 
              color: #333; 
              margin: 0;
              padding: 20px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 30px;
              border-bottom: 3px solid #DC2626;
              padding-bottom: 20px;
            }
            .logo {
              width: 150px;
              height: auto;
            }
            .company-info {
              text-align: right;
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #DC2626;
              margin: 0;
            }
            .company-details {
              color: #666;
              margin: 5px 0;
            }
            .invoice-title {
              text-align: center;
              margin: 30px 0;
            }
            .invoice-title h1 {
              font-size: 36px;
              color: #DC2626;
              margin: 0;
            }
            .invoice-details {
              display: flex;
              justify-content: space-between;
              margin: 30px 0;
            }
            .invoice-info, .member-info {
              flex: 1;
            }
            .section-title {
              font-size: 16px;
              font-weight: bold;
              color: #DC2626;
              margin-bottom: 10px;
              border-bottom: 1px solid #DC2626;
              padding-bottom: 5px;
            }
            .detail-row {
              display: flex;
              justify-content: space-between;
              margin: 5px 0;
            }
            .table-container {
              margin: 30px 0;
            }
            .items-table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }
            .items-table th {
              background-color: #DC2626;
              color: white;
              padding: 12px;
              text-align: left;
              font-weight: bold;
            }
            .items-table td {
              padding: 10px 12px;
              border-bottom: 1px solid #ddd;
            }
            .items-table tr:nth-child(even) {
              background-color: #f9f9f9;
            }
            .total-section {
              display: flex;
              justify-content: flex-end;
              margin: 30px 0;
            }
            .total-table {
              width: 300px;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              padding: 10px 0;
              border-bottom: 1px solid #ddd;
            }
            .total-final {
              background-color: #DC2626;
              color: white;
              font-weight: bold;
              font-size: 18px;
            }
            .status-badge {
              display: inline-block;
              padding: 5px 15px;
              border-radius: 20px;
              font-weight: bold;
              text-transform: uppercase;
            }
            .status-paid { background-color: #10B981; color: white; }
            .status-pending { background-color: #F59E0B; color: white; }
            .status-overdue { background-color: #EF4444; color: white; }
            .footer {
              margin-top: 50px;
              text-align: center;
              color: #666;
              font-size: 12px;
              border-top: 1px solid #ddd;
              padding-top: 20px;
            }
            @media print {
              body { margin: 0; padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <!-- Header with Logo and Company Info -->
          <div class="header">
            <div>
              <img src="/images/fc-logo.png" alt="Fight Club Logo" class="logo" onerror="this.style.display='none'">
            </div>
            <div class="company-info">
              <h1 class="company-name">FIGHT CLUB SOUTH AFRICA</h1>
              <div class="company-details">info@fightclubsa.com</div>
              <div class="company-details">087 095 1666</div>
            </div>
          </div>

          <!-- Invoice Title -->
          <div class="invoice-title">
            <h1>INVOICE</h1>
          </div>

          <!-- Invoice and Member Details -->
          <div class="invoice-details">
            <div class="invoice-info">
              <div class="section-title">Invoice Details</div>
              <div class="detail-row">
                <span><strong>Invoice Number:</strong></span>
                <span>${invoice.invoice_number}</span>
              </div>
              <div class="detail-row">
                <span><strong>Invoice Date:</strong></span>
                <span>${invoiceDate.toLocaleDateString('en-ZA')}</span>
              </div>
              <div class="detail-row">
                <span><strong>Due Date:</strong></span>
                <span>${dueDate.toLocaleDateString('en-ZA')}</span>
              </div>
              <div class="detail-row">
                <span><strong>Status:</strong></span>
                <span class="status-badge status-${invoice.status}">${invoice.status.toUpperCase()}</span>
              </div>
              ${invoice.billing_period_start ? `
              <div class="detail-row">
                <span><strong>Billing Period:</strong></span>
                <span>${new Date(invoice.billing_period_start).toLocaleDateString('en-ZA')} - ${new Date(invoice.billing_period_end).toLocaleDateString('en-ZA')}</span>
              </div>` : ''}
            </div>
            
            <div class="member-info">
              <div class="section-title">Bill To</div>
              <div class="detail-row">
                <span><strong>Name:</strong></span>
                <span>${memberName}</span>
              </div>
              <div class="detail-row">
                <span><strong>Email:</strong></span>
                <span>${memberEmail || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span><strong>Phone:</strong></span>
                <span>${memberPhone}</span>
              </div>
              <div class="detail-row">
                <span><strong>Package:</strong></span>
                <span>${getPackageName(invoice.package_id)}</span>
              </div>
            </div>
          </div>

          <!-- Line Items Table -->
          ${invoiceLineItems && invoiceLineItems.length > 0 ? `
          <div class="table-container">
            <div class="section-title">Invoice Items</div>
            <table class="items-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th style="text-align: right;">Quantity</th>
                  <th style="text-align: right;">Unit Price</th>
                  <th style="text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${invoiceLineItems.map(item => `
                <tr>
                  <td>${item.description}</td>
                  <td style="text-align: right;">${item.quantity}</td>
                  <td style="text-align: right;">R${parseFloat(item.unit_price.toString()).toFixed(2)}</td>
                  <td style="text-align: right;">R${parseFloat(item.amount.toString()).toFixed(2)}</td>
                </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          ` : `
          <div class="table-container">
            <div class="section-title">Description</div>
            <p style="margin: 10px 0;">${invoice.description || invoice.notes || 'Monthly Membership Fee'}</p>
          </div>
          `}

          <!-- Total Section -->
          <div class="total-section">
            <div class="total-table">
              <div class="total-row">
                <span><strong>Subtotal:</strong></span>
                <span>R${parseFloat(invoice.amount.toString()).toFixed(2)}</span>
              </div>
              <div class="total-row">
                <span><strong>VAT (15%):</strong></span>
                <span>R${(parseFloat(invoice.amount.toString()) * 0.15).toFixed(2)}</span>
              </div>
              <div class="total-row total-final">
                <span><strong>TOTAL:</strong></span>
                <span>R${parseFloat(invoice.amount.toString()).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <!-- Payment Information -->
          <div style="margin: 30px 0;">
            <div class="section-title">Payment Information</div>
            <p><strong>Payment Method:</strong> ${invoice.payment_method_type ? invoice.payment_method_type.toUpperCase() : 'CASH'}</p>
            ${invoice.status !== 'paid' ? `<p><strong>Please pay by:</strong> ${dueDate.toLocaleDateString('en-ZA')}</p>` : '<p><strong>Status:</strong> Paid</p>'}
          </div>

          <!-- Footer -->
          <div class="footer">
            <p>Thank you for your business with Fight Club South Africa!</p>
            <p>For any queries, please contact us at info@fightclubsa.com or 087 095 1666</p>
          </div>
        </body>
        </html>
      `

      // Create and open print dialog
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        printWindow.document.write(htmlContent)
        printWindow.document.close()
        
        // Wait for content to load, then trigger print
        printWindow.onload = () => {
          printWindow.print()
        }
      } else {
        // Fallback: download as HTML file
        const blob = new Blob([htmlContent], { type: 'text/html' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${invoice.invoice_number}.html`
        a.click()
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error generating invoice:', error)
      alert('Failed to generate invoice. Please try again.')
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'overdue':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      default:
        return <FileText className="w-4 h-4 text-gray-500" />
    }
  }

  const updateInvoiceStatus = async (invoiceId: string, newStatus: string) => {
    try {
      // Use edge function to update invoice status
      const { data, error } = await supabase.functions.invoke('update-invoice-status', {
        body: {
          invoice_id: invoiceId,
          new_status: newStatus
        }
      })

      if (error) {
        throw error
      }

      onUpdate()
    } catch (err) {
      console.error('Error updating invoice status:', err)
      alert('Failed to update invoice status')
    }
  }

  const totalAmount = safeInvoices.reduce((sum, invoice) => sum + invoice.amount, 0)
  const paidAmount = safeInvoices.filter(i => i.status === 'paid').reduce((sum, invoice) => sum + invoice.amount, 0)
  const outstandingAmount = totalAmount - paidAmount

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Invoiced</h3>
          <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(totalAmount)}</p>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Paid</h3>
          <p className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(paidAmount)}</p>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Outstanding</h3>
          <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(outstandingAmount)}</p>
        </div>
      </div>

      {/* Invoices List */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">Invoices ({safeInvoices.length})</h3>
          <div className="flex space-x-2">
            <button
              onClick={() => setShowEnhancedCreate(true)}
              className="flex items-center space-x-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Generate Invoice</span>
            </button>
            <button
              onClick={() => setShowCreateInvoice(true)}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
            >
              Quick Invoice
            </button>
          </div>
        </div>
        
        {safeInvoices.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            No invoices found for this member.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Invoice
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Due Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Package
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {safeInvoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {invoice.invoice_number}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(invoice.created_at)}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(invoice.amount)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatDate(invoice.due_date)}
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
                        {getPackageName(invoice.package_id)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      {invoice.status === 'pending' && (
                        <button
                          onClick={() => updateInvoiceStatus(invoice.id, 'paid')}
                          className="text-green-600 hover:text-green-900"
                        >
                          Mark Paid
                        </button>
                      )}
                      <button
                        onClick={() => viewInvoiceDetails(invoice)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View
                      </button>
                      <button
                        onClick={() => downloadInvoice(invoice)}
                        className="text-gray-600 hover:text-gray-900"
                      >
                        <Download className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Invoice Modal */}
      {showCreateInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Create Quick Invoice</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (R)</label>
                <input
                  type="number"
                  step="0.01"
                  value={invoiceData.amount}
                  onChange={(e) => setInvoiceData(prev => ({ ...prev, amount: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={invoiceData.due_date}
                  onChange={(e) => setInvoiceData(prev => ({ ...prev, due_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={invoiceData.notes}
                  onChange={(e) => setInvoiceData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Additional notes for this invoice..."
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateInvoice(false)
                  setInvoiceData({ amount: '', due_date: '', notes: '' })
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateInvoice}
                disabled={loading || !invoiceData.amount || !invoiceData.due_date}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Invoice Creation Modal */}
      {showEnhancedCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Generate Detailed Invoice</h2>
                <button
                  onClick={() => setShowEnhancedCreate(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>

              <div className="space-y-4">
                {/* Payment Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Due Date</label>
                  <input
                    type="date"
                    value={newInvoice.paymentDueDate}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, paymentDueDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                  <input
                    type="text"
                    value={newInvoice.description}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="e.g., Monthly membership fee"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                {/* Line Items */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-gray-700">Line Items</label>
                    <button
                      onClick={addLineItem}
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      + Add Item
                    </button>
                  </div>
                  
                  {newInvoice.lineItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 mb-2">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                        placeholder="Description"
                        className="col-span-5 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                      />
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateLineItem(index, 'quantity', e.target.value)}
                        placeholder="Qty"
                        className="col-span-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateLineItem(index, 'unitPrice', e.target.value)}
                        placeholder="Price"
                        className="col-span-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={item.amount}
                        readOnly
                        placeholder="Amount"
                        className="col-span-2 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                      />
                      {newInvoice.lineItems.length > 1 && (
                        <button
                          onClick={() => removeLineItem(index)}
                          className="col-span-1 text-red-600 hover:text-red-700 text-xl"
                        >
                          &times;
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Total Amount */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-medium text-gray-700">Total Amount:</span>
                    <span className="text-2xl font-bold text-gray-900">R{newInvoice.amount || '0.00'}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={handleCreateEnhancedInvoice}
                    disabled={loading || !newInvoice.amount}
                    className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                  >
                    {loading ? 'Generating...' : 'Generate Invoice'}
                  </button>
                  <button
                    onClick={() => setShowEnhancedCreate(false)}
                    disabled={loading}
                    className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Details Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Invoice Details</h2>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Invoice Number</p>
                    <p className="font-semibold text-gray-900">{selectedInvoice.invoice_number}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(selectedInvoice.status)}
                      <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedInvoice.status)}`}>
                        {selectedInvoice.status}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Invoice Date</p>
                    <p className="font-semibold text-gray-900">{formatDate(selectedInvoice.invoice_date || selectedInvoice.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Due Date</p>
                    <p className="font-semibold text-gray-900">{formatDate(selectedInvoice.due_date)}</p>
                  </div>
                </div>

                {lineItems.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Line Items</h3>
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Description</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">Qty</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">Unit Price</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {lineItems.map(item => (
                          <tr key={item.id}>
                            <td className="px-3 py-2 text-sm text-gray-900">{item.description}</td>
                            <td className="px-3 py-2 text-sm text-gray-900 text-right">{item.quantity}</td>
                            <td className="px-3 py-2 text-sm text-gray-900 text-right">R{parseFloat(item.unit_price.toString()).toFixed(2)}</td>
                            <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-right">R{parseFloat(item.amount.toString()).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-medium text-gray-700">Total:</span>
                    <span className="text-2xl font-bold text-gray-900">{formatCurrency(selectedInvoice.amount)}</span>
                  </div>
                </div>

                <button
                  onClick={() => downloadInvoice(selectedInvoice)}
                  className="w-full flex items-center justify-center space-x-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download className="w-5 h-5" />
                  <span>Download Invoice</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MemberInvoices