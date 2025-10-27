import React, { useState } from 'react'
import { supabase } from '../supabase'
import { MembershipPackage } from '../lib/memberService'
import GroupedPackageSelect from './GroupedPackageSelect'
import { addMemberHistoryEntry, getCurrentStaffMember } from '../lib/memberHistory'

interface Member {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  branch: string | null
  package_id: string
  membership_status: string
  status: string
  freeze_start_date?: string
  freeze_end_date?: string
  cancellation_date?: string
}

interface MemberActionsProps {
  member: Member
  packages: MembershipPackage[]
  onUpdate: () => void
}

type ActionType = 'freeze' | 'reactivate' | 'cancel' | 'change_package' | 'create_invoice'

const MemberActions: React.FC<MemberActionsProps> = ({ member, packages, onUpdate }) => {
  const [showModal, setShowModal] = useState(false)
  const [currentAction, setCurrentAction] = useState<ActionType | null>(null)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    freeze_start_date: '',
    freeze_end_date: '',
    cancellation_date: '',
    new_package_id: '',
    invoice_amount: '',
    invoice_notes: '',
    invoice_due_date: '',
    payment_method: 'cash',
    mark_as_paid: false,
    expected_payment_date: '',
    enable_payfast_tokenization: false
  })

  const handleAction = async () => {
    try {
      setLoading(true)
      let body: any = {
        action: currentAction,
        member_id: member.id
      }

      switch (currentAction) {
        case 'freeze':
          body.freeze_start_date = formData.freeze_start_date
          body.freeze_end_date = formData.freeze_end_date
          break
        case 'cancel':
          body.cancellation_date = formData.cancellation_date
          break
        case 'change_package':
          body.new_package_id = formData.new_package_id
          break
        case 'create_invoice':
          const invoiceData = {
            member_id: member.id,
            amount: parseFloat(formData.invoice_amount),
            due_date: formData.invoice_due_date,
            description: formData.invoice_notes,
            payment_method: formData.payment_method,
            mark_as_paid: formData.mark_as_paid,
            expected_payment_date: formData.expected_payment_date,
            enable_payfast_tokenization: formData.payment_method === 'payfast' && formData.enable_payfast_tokenization
          }
          
          const { data, error } = await supabase.functions.invoke('ad-hoc-invoice-creator', {
            body: invoiceData
          })
          
          if (error) throw error
          
          // Handle PayFast payment URL redirection
          if (data?.data?.invoice?.payfast_payment_url && formData.payment_method === 'payfast') {
            window.open(data.data.invoice.payfast_payment_url, '_blank')
            alert('PayFast payment page opened in new tab. Complete payment to process invoice.')
          } else if (formData.payment_method === 'cash' && formData.mark_as_paid) {
            alert('Invoice created and marked as paid successfully!')
          } else {
            alert('Invoice created successfully!')
          }
          
          setShowModal(false)
          onUpdate()
          setLoading(false)
          return
      }

      const { data, error } = await supabase.functions.invoke('enhanced-member-manager', {
        body
      })

      if (error) {
        throw error
      }

      // Add history tracking for successful actions
      const staffMember = getCurrentStaffMember()
      
      if (currentAction === 'freeze') {
        await addMemberHistoryEntry({
          member_id: member.id,
          action_type: 'freeze',
          action_description: `Membership frozen from ${formData.freeze_start_date} to ${formData.freeze_end_date}`,
          old_values: { membership_status: member.membership_status },
          new_values: { 
            membership_status: 'frozen',
            freeze_start_date: formData.freeze_start_date,
            freeze_end_date: formData.freeze_end_date
          },
          staff_member_name: staffMember.name,
          staff_member_id: staffMember.id
        })
      } else if (currentAction === 'cancel') {
        await addMemberHistoryEntry({
          member_id: member.id,
          action_type: 'cancel',
          action_description: `Membership cancelled on ${formData.cancellation_date}`,
          old_values: { membership_status: member.membership_status },
          new_values: { 
            membership_status: 'cancelled',
            cancellation_date: formData.cancellation_date
          },
          staff_member_name: staffMember.name,
          staff_member_id: staffMember.id
        })
      } else if (currentAction === 'reactivate') {
        await addMemberHistoryEntry({
          member_id: member.id,
          action_type: 'reactivate',
          action_description: 'Membership reactivated',
          old_values: { membership_status: member.membership_status },
          new_values: { membership_status: 'active' },
          staff_member_name: staffMember.name,
          staff_member_id: staffMember.id
        })
      } else if (currentAction === 'change_package') {
        const oldPackage = packages.find(p => p.id === member.package_id)
        const newPackage = packages.find(p => p.id === formData.new_package_id)
        await addMemberHistoryEntry({
          member_id: member.id,
          action_type: 'package_change',
          action_description: `Package changed from ${oldPackage?.name || 'Unknown'} to ${newPackage?.name || 'Unknown'}`,
          old_values: { package_id: member.package_id, package_name: oldPackage?.name },
          new_values: { package_id: formData.new_package_id, package_name: newPackage?.name },
          staff_member_name: staffMember.name,
          staff_member_id: staffMember.id
        })
      }

      setShowModal(false)
      onUpdate()
    } catch (err) {
      console.error('Error performing action:', err)
      alert('Failed to perform action')
    } finally {
      setLoading(false)
    }
  }

  const openModal = (action: ActionType) => {
    setCurrentAction(action)
    
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0]
    
    // Use deep copy to ensure fresh state
    const newFormData = {
      freeze_start_date: action === 'freeze' ? today : '',
      freeze_end_date: '',
      cancellation_date: action === 'cancel' ? today : '',
      new_package_id: '',
      invoice_amount: '',
      invoice_notes: '',
      invoice_due_date: action === 'create_invoice' ? today : '',
      payment_method: 'cash',
      mark_as_paid: false,
      expected_payment_date: action === 'create_invoice' ? today : '',
      enable_payfast_tokenization: false
    }
    setFormData(JSON.parse(JSON.stringify(newFormData)))
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setCurrentAction(null)
  }



  const getActionTitle = () => {
    switch (currentAction) {
      case 'freeze': return 'Freeze Membership'
      case 'reactivate': return 'Reactivate Membership'
      case 'cancel': return 'Cancel Membership'
      case 'change_package': return 'Change Package'
      case 'create_invoice': return 'Create Ad-Hoc Invoice'
      default: return 'Action'
    }
  }

  const canFreeze = member.membership_status === 'active'
  const canReactivate = member.membership_status === 'frozen'
  const canCancel = member.membership_status !== 'cancelled'

  const [showDropdown, setShowDropdown] = useState(false)

  return (
    <>
      <div className="flex space-x-2">
        {canCancel && (
          <button
            onClick={() => openModal('cancel')}
            className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
          >
            Cancel Membership
          </button>
        )}
        
        <button
          onClick={() => openModal('change_package')}
          className="bg-purple-600 text-white px-3 py-2 rounded-lg hover:bg-purple-700 transition-colors text-sm"
        >
          Change Package
        </button>
        
        {canFreeze && (
          <button
            onClick={() => openModal('freeze')}
            className="bg-orange-600 text-white px-3 py-2 rounded-lg hover:bg-orange-700 transition-colors text-sm"
          >
            Freeze Membership
          </button>
        )}
        
        {canReactivate && (
          <button
            onClick={() => openModal('reactivate')}
            className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm"
          >
            Reactivate Membership
          </button>
        )}
        

        

      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{getActionTitle()}</h3>
            
            {currentAction === 'freeze' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Freeze Start Date</label>
                  <input
                    type="date"
                    value={formData.freeze_start_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, freeze_start_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Freeze End Date</label>
                  <input
                    type="date"
                    value={formData.freeze_end_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, freeze_end_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>
            )}
            
            {currentAction === 'cancel' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cancellation Date</label>
                <input
                  type="date"
                  value={formData.cancellation_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, cancellation_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <p className="text-sm text-red-600 mt-2">This action will also delete the WordPress user on the specified date.</p>
              </div>
            )}
            
            {currentAction === 'change_package' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Package</label>
                <GroupedPackageSelect
                  packages={packages.filter(p => p.id !== member.package_id)}
                  value={formData.new_package_id}
                  onChange={(value) => setFormData(prev => ({ ...prev, new_package_id: value }))}
                  placeholder="Select a package"
                  showPrice={true}
                />
              </div>
            )}
            
            {currentAction === 'create_invoice' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (R)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.invoice_amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoice_amount: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={formData.invoice_notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoice_notes: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    rows={2}
                    placeholder="Enter invoice description..."
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={formData.invoice_due_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoice_due_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData(prev => ({ ...prev, payment_method: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="cash">Cash Payment</option>
                    <option value="payfast">PayFast (Automatic)</option>
                  </select>
                </div>

                {formData.payment_method === 'cash' && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center mb-3">
                      <input
                        type="checkbox"
                        id="mark_as_paid"
                        checked={formData.mark_as_paid}
                        onChange={(e) => setFormData(prev => ({ ...prev, mark_as_paid: e.target.checked }))}
                        className="mr-2 text-red-600 focus:ring-red-500"
                      />
                      <label htmlFor="mark_as_paid" className="text-sm font-medium text-gray-700">
                        Mark as Paid Immediately
                      </label>
                    </div>
                    
                    {!formData.mark_as_paid && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Expected Payment Date</label>
                        <input
                          type="date"
                          value={formData.expected_payment_date}
                          onChange={(e) => setFormData(prev => ({ ...prev, expected_payment_date: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                        <p className="text-xs text-gray-500 mt-1">Expected payment date can be the same as due date. Notifications will be sent if payment is overdue.</p>
                      </div>
                    )}
                  </div>
                )}

                {formData.payment_method === 'payfast' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center mb-3">
                      <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-sm text-green-700 font-medium">PayFast Secure Payment</p>
                    </div>
                    
                    <div className="flex items-center mb-3">
                      <input
                        type="checkbox"
                        id="enable_payfast_tokenization"
                        checked={formData.enable_payfast_tokenization}
                        onChange={(e) => setFormData(prev => ({ ...prev, enable_payfast_tokenization: e.target.checked }))}
                        className="mr-2 text-green-600 focus:ring-green-500"
                      />
                      <label htmlFor="enable_payfast_tokenization" className="text-sm font-medium text-gray-700">
                        Enable Card Tokenization
                      </label>
                    </div>
                    
                    {formData.enable_payfast_tokenization ? (
                      <div className="bg-white border border-green-300 rounded p-3">
                        <p className="text-xs text-green-700 font-medium mb-1">Secure Card Storage</p>
                        <p className="text-xs text-green-600">Member will be redirected to PayFast to securely save their card details for future automatic payments.</p>
                      </div>
                    ) : (
                      <div className="bg-white border border-green-300 rounded p-3">
                        <p className="text-xs text-green-700 font-medium mb-1">One-time Payment</p>
                        <p className="text-xs text-green-600">Member will complete a one-time payment via PayFast without saving card details.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            
            {currentAction === 'reactivate' && (
              <p className="text-gray-600">This will reactivate the membership and restore normal billing.</p>
            )}
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={closeModal}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={loading}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default MemberActions