import React, { useState } from 'react'
import { supabase } from '../supabase'
import { MembershipPackage } from '../lib/memberService'

interface Member {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  cell_phone?: string
  branch: string
  id_passport_number: string
  date_of_birth: string
  first_billing_date: string
  last_billing_date: string
  package_id: string
  membership_status: string
  status: string
  freeze_start_date?: string
  freeze_end_date?: string
  cancellation_date?: string
  created_at: string
  updated_at: string
  
  // Emergency Contact
  emergency_contact_name?: string
  emergency_contact_phone?: string
  
  // Additional Details
  how_did_you_hear?: string
  is_passport_holder?: boolean
  chosen_debit_date?: number
  world_champ_upgrade?: boolean
  wc_upgrade_active?: boolean
  contract_start_date?: string
  contract_end_date?: string
  auto_renewal_type?: string
  payment_method?: string
  
  // Payment Information
  cardholder_name?: string
  card_last_four?: string
  bank_name?: string
  bank_account_number?: string
  bank_branch?: string
  bank_account_type?: string
  
  // Partner Information
  partner_first_name?: string
  partner_last_name?: string
  partner_email?: string
  partner_phone?: string
  partner_date_of_birth?: string
  partner_id_passport_number?: string
  
  // Parental/Guardian Information
  parent_guardian_first_name?: string
  parent_guardian_last_name?: string
  parent_guardian_email?: string
  parent_guardian_phone?: string
  parent_guardian_id_number?: string
  parent_guardian_relationship?: string
  
  // Address Information
  physical_address?: string
  postal_address?: string
  address?: string
  city?: string
  country?: string
  postal_code?: string
  
  // Medical Information
  medical_aid_name?: string
  medical_aid_number?: string
}

interface MemberProfileProps {
  member: Member
  currentPackage?: MembershipPackage
  packages: MembershipPackage[]
  onUpdate: () => void
}

const MemberProfile: React.FC<MemberProfileProps> = ({ member, currentPackage, packages, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({
    first_name: member.first_name || '',
    last_name: member.last_name || '',
    email: member.email || '',
    phone: member.phone || '',
    branch: member.branch || '',
    id_passport_number: member.id_passport_number || '',
    date_of_birth: member.date_of_birth || '',
    first_billing_date: member.first_billing_date || ''
  })
  const [saving, setSaving] = useState(false)

  // Update edit data when member prop changes
  React.useEffect(() => {
    console.log('Setting edit data from member:', {
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email,
      phone: member.phone,
      branch: member.branch,
      id_passport_number: member.id_passport_number,
      date_of_birth: member.date_of_birth,
      first_billing_date: member.first_billing_date
    })
    
    setEditData({
      first_name: member.first_name || '',
      last_name: member.last_name || '',
      email: member.email || '',
      phone: member.phone || '',
      branch: member.branch || '',
      id_passport_number: member.id_passport_number || '',
      date_of_birth: member.date_of_birth ? member.date_of_birth.split('T')[0] : '',
      first_billing_date: member.first_billing_date ? member.first_billing_date.split('T')[0] : ''
    })
  }, [member])

  const branches = [
    'Bassonia', 'Bellairs', 'Boskruin', 'Boxburg', 'Bryanston', 
    'Centurion', 'Clearwater', 'Dainfern', 'Kyalami', 'Menlyn', 
    'Midrand', 'Morningside', 'Umhlanga', 'Victory Park'
  ]

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-ZA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const maskSensitiveData = (value: string) => {
    if (!value) return 'N/A'
    if (value.length <= 4) return '****'
    return '****' + value.slice(-4)
  }

  const getStatusColor = (status: string | undefined) => {
    if (!status) return 'bg-gray-100 text-gray-800'
    
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'frozen':
        return 'bg-blue-100 text-blue-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      case 'suspended':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      
      console.log('Saving member data:', editData)
      
      const response = await supabase.functions.invoke('enhanced-member-manager', {
        body: {
          action: 'update_member_profile',
          member_id: member.id,
          data: editData
        }
      })

      console.log('Save response:', response)

      if (response.error) {
        throw response.error
      }

      alert('Member profile updated successfully!')
      setIsEditing(false)
      onUpdate()
    } catch (err) {
      console.error('Error updating member:', err)
      alert(`Failed to update member profile: ${err.message || 'Unknown error'}`)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditData({
      first_name: member.first_name || '',
      last_name: member.last_name || '',
      email: member.email || '',
      phone: member.phone || '',
      branch: member.branch || '',
      id_passport_number: member.id_passport_number || '',
      date_of_birth: member.date_of_birth ? member.date_of_birth.split('T')[0] : '',
      first_billing_date: member.first_billing_date ? member.first_billing_date.split('T')[0] : ''
    })
    setIsEditing(false)
  }

  const hasPartnerInfo = member.partner_first_name || member.partner_last_name || member.partner_email
  const hasParentInfo = member.parent_guardian_first_name || member.parent_guardian_last_name
  const hasMedicalInfo = member.medical_aid_name || member.medical_aid_number
  const hasAddressInfo = member.physical_address || member.postal_address || member.address

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Personal Information */}
      <div className="bg-white rounded-lg shadow p-6" data-profile-section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Personal Information</h3>
          {!isEditing && (
            <button
              onClick={() => {
                console.log('Edit Member button clicked!')
                console.log('Current member data:', member)
                setIsEditing(true)
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              Edit Member
            </button>
          )}
        </div>
        
        {isEditing ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input
                  type="text"
                  value={editData.first_name}
                  onChange={(e) => setEditData(prev => ({ ...prev, first_name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input
                  type="text"
                  value={editData.last_name}
                  onChange={(e) => setEditData(prev => ({ ...prev, last_name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={editData.email}
                onChange={(e) => setEditData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                value={editData.phone}
                onChange={(e) => setEditData(prev => ({ ...prev, phone: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
              <select
                value={editData.branch}
                onChange={(e) => setEditData(prev => ({ ...prev, branch: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">Select a branch</option>
                {branches.map(branch => (
                  <option key={branch} value={branch}>{branch}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ID/Passport Number</label>
              <input
                type="text"
                value={editData.id_passport_number}
                onChange={(e) => setEditData(prev => ({ ...prev, id_passport_number: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={editData.date_of_birth}
                onChange={(e) => setEditData(prev => ({ ...prev, date_of_birth: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Billing Start</label>
              <input
                type="date"
                value={editData.first_billing_date}
                onChange={(e) => setEditData(prev => ({ ...prev, first_billing_date: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            
            <div className="flex space-x-3 pt-4">
              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                onClick={handleCancel}
                className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{member.first_name} {member.last_name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Member ID</p>
                <p className="font-medium text-gray-900">{member.member_id}</p>
              </div>
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Email</p>
              <p className="font-medium text-gray-900">{member.email}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium text-gray-900">{member.phone || 'N/A'}</p>
              </div>
              {member.cell_phone && (
                <div>
                  <p className="text-sm text-gray-600">Cell Phone</p>
                  <p className="font-medium text-gray-900">{member.cell_phone}</p>
                </div>
              )}
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Branch</p>
              <p className="font-medium text-gray-900">{member.branch || 'N/A'}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">ID/Passport</p>
                <p className="font-medium text-gray-900">{member.id_passport_number || 'N/A'}</p>
              </div>
              {member.is_passport_holder !== undefined && (
                <div>
                  <p className="text-sm text-gray-600">Passport Holder</p>
                  <p className="font-medium text-gray-900">{member.is_passport_holder ? 'Yes' : 'No'}</p>
                </div>
              )}
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Date of Birth</p>
              <p className="font-medium text-gray-900">{formatDate(member.date_of_birth)}</p>
            </div>
            
            {member.how_did_you_hear && (
              <div>
                <p className="text-sm text-gray-600">How Did You Hear About Us</p>
                <p className="font-medium text-gray-900">{member.how_did_you_hear}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Emergency Contact */}
      {(member.emergency_contact_name || member.emergency_contact_phone) && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Emergency Contact</h3>
          <div className="space-y-3">
            {member.emergency_contact_name && (
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{member.emergency_contact_name}</p>
              </div>
            )}
            {member.emergency_contact_phone && (
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium text-gray-900">{member.emergency_contact_phone}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Address Information */}
      {hasAddressInfo && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Address Information</h3>
          <div className="space-y-3">
            {member.physical_address && (
              <div>
                <p className="text-sm text-gray-600">Physical Address</p>
                <p className="font-medium text-gray-900">{member.physical_address}</p>
              </div>
            )}
            {member.postal_address && (
              <div>
                <p className="text-sm text-gray-600">Postal Address</p>
                <p className="font-medium text-gray-900">{member.postal_address}</p>
              </div>
            )}
            {member.address && (
              <div>
                <p className="text-sm text-gray-600">Address</p>
                <p className="font-medium text-gray-900">{member.address}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              {member.city && (
                <div>
                  <p className="text-sm text-gray-600">City</p>
                  <p className="font-medium text-gray-900">{member.city}</p>
                </div>
              )}
              {member.postal_code && (
                <div>
                  <p className="text-sm text-gray-600">Postal Code</p>
                  <p className="font-medium text-gray-900">{member.postal_code}</p>
                </div>
              )}
            </div>
            {member.country && (
              <div>
                <p className="text-sm text-gray-600">Country</p>
                <p className="font-medium text-gray-900">{member.country}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment & Billing Information */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Payment & Billing</h3>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                try {
                  const { data, error } = await supabase.functions.invoke('fix-member-billing-profile', {
                    body: { memberId: member.id }
                  })
                  
                  if (error) throw error
                  
                  alert('Billing profile updated successfully!')
                  onUpdate()
                } catch (err) {
                  console.error('Error fixing billing profile:', err)
                  alert('Failed to update billing profile: ' + (err instanceof Error ? err.message : 'Unknown error'))
                }
              }}
              className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
            >
              Sync Payment Data
            </button>
            <button
              onClick={async () => {
                const setupManually = confirm('This will open a form to manually configure payment details. Continue?')
                if (!setupManually) return
                
                const paymentMethod = prompt('Payment Method (debit_order or card):')
                if (!paymentMethod) return
                
                if (paymentMethod === 'debit_order') {
                  const bankName = prompt('Bank Name:')
                  const accountNumber = prompt('Account Number:')
                  const branchCode = prompt('Branch Code:')
                  const debitDay = prompt('Debit Day (1, 5, 15, 25, 28):')
                  
                  if (!bankName || !accountNumber || !branchCode || !debitDay) {
                    alert('All fields are required')
                    return
                  }
                  
                  try {
                    const { data, error } = await supabase.functions.invoke('manual-dobilling-setup', {
                      body: {
                        memberId: member.id,
                        bankName,
                        accountNumber,
                        branchCode,
                        accountType: 'checking',
                        accountHolderName: `${member.first_name} ${member.last_name}`,
                        preferredDebitDay: parseInt(debitDay),
                        syncToApi: true
                      }
                    })
                    
                    if (error) throw error
                    
                    alert('Payment method configured successfully!')
                    onUpdate()
                  } catch (err) {
                    console.error('Error setting up payment method:', err)
                    alert('Failed to configure payment method: ' + (err instanceof Error ? err.message : 'Unknown error'))
                  }
                }
              }}
              className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors"
            >
              Manual Setup
            </button>
            <button
              onClick={async () => {
                const paymentDays = [1, 5, 15, 25, 28]
                const currentDay = member.chosen_debit_date || 'Not set'
                
                // Create custom prompt with dropdown for payment days
                const response = prompt(
                  `Current payment day: ${currentDay}\n\nEnter new payment day:\n1 = 1st of month\n5 = 5th of month\n15 = 15th of month\n25 = 25th of month\n28 = 28th of month\n\nEnter number (1, 5, 15, 25, or 28):`,
                  currentDay !== 'Not set' ? currentDay.toString() : ''
                )
                
                if (!response) return
                
                const newDay = parseInt(response)
                if (!paymentDays.includes(newDay)) {
                  alert('Please enter a valid payment day: 1, 5, 15, 25, or 28')
                  return
                }
                
                const confirmUpdate = confirm(
                  `This will change the payment day from ${currentDay} to the ${newDay} of each month.\n\nAll unpaid future invoices will be adjusted to use the new payment day.\n\nContinue?`
                )
                if (!confirmUpdate) return
                
                try {
                  const { data, error } = await supabase.functions.invoke('update-billing-date', {
                    body: { 
                      member_id: member.id,
                      new_payment_day: newDay
                    }
                  })
                  
                  if (error) throw error
                  
                  alert(`Payment day updated successfully! All future invoices will now be due on the ${newDay} of each month.`)
                  onUpdate()
                } catch (err) {
                  console.error('Error updating billing date:', err)
                  alert('Failed to update billing date: ' + (err instanceof Error ? err.message : 'Unknown error'))
                }
              }}
              className="bg-purple-600 text-white px-3 py-1 rounded text-sm hover:bg-purple-700 transition-colors"
            >
              Change Date
            </button>
          </div>
        </div>
        <div className="space-y-3">
          {member.payment_method && (
            <div>
              <p className="text-sm text-gray-600">Payment Method</p>
              <p className="font-medium capitalize">{member.payment_method.replace('_', ' ')}</p>
            </div>
          )}
          
          {!member.payment_method && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-sm text-yellow-800">
                No payment method configured. Use "Sync Payment Data" if member has an existing payment method, or "Manual Setup" to create one.
              </p>
            </div>
          )}
          
          {member.chosen_debit_date && (
            <div>
              <p className="text-sm text-gray-600">Debit Date</p>
              <p className="font-medium text-gray-900">{member.chosen_debit_date} of each month</p>
            </div>
          )}
          
          <div>
            <p className="text-sm text-gray-600">Billing Start</p>
            <p className="font-medium text-gray-900">{formatDate(member.first_billing_date)}</p>
          </div>
          
          {member.cardholder_name && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm font-medium text-gray-700 mb-2">Card Details</p>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600">Cardholder Name</p>
                  <p className="font-medium text-gray-900">{member.cardholder_name}</p>
                </div>
                {member.card_last_four && (
                  <div>
                    <p className="text-sm text-gray-600">Card Number</p>
                    <p className="font-medium text-gray-900">**** **** **** {member.card_last_four}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {member.bank_name && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm font-medium text-gray-700 mb-2">Bank Details</p>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600">Bank Name</p>
                  <p className="font-medium text-gray-900">{member.bank_name}</p>
                </div>
                {member.bank_account_number && (
                  <div>
                    <p className="text-sm text-gray-600">Account Number</p>
                    <p className="font-medium text-gray-900">{maskSensitiveData(member.bank_account_number)}</p>
                  </div>
                )}
                {member.bank_branch && (
                  <div>
                    <p className="text-sm text-gray-600">Branch</p>
                    <p className="font-medium text-gray-900">{member.bank_branch}</p>
                  </div>
                )}
                {member.bank_account_type && (
                  <div>
                    <p className="text-sm text-gray-600">Account Type</p>
                    <p className="font-medium capitalize">{member.bank_account_type}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Contract Details */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Contract Details</h3>
        <div className="space-y-3">
          {member.contract_start_date && (
            <div>
              <p className="text-sm text-gray-600">Contract Start Date</p>
              <p className="font-medium text-gray-900">{formatDate(member.contract_start_date)}</p>
            </div>
          )}
          
          {member.contract_end_date && (
            <div>
              <p className="text-sm text-gray-600">Contract End Date</p>
              <p className="font-medium text-gray-900">{formatDate(member.contract_end_date)}</p>
            </div>
          )}
          
          {member.auto_renewal_type && (
            <div>
              <p className="text-sm text-gray-600">Auto Renewal</p>
              <p className="font-medium capitalize">{member.auto_renewal_type.replace('_', ' ')}</p>
            </div>
          )}
          
          {(member.world_champ_upgrade || member.wc_upgrade_active) && (
            <div>
              <p className="text-sm text-gray-600">World Champion Upgrade</p>
              <div className="flex items-center gap-2">
                <span className="inline-flex px-3 py-1 bg-gradient-to-r from-yellow-400 to-yellow-600 text-gray-900 text-sm font-bold rounded-lg">
                  Active
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Partner Information */}
      {hasPartnerInfo && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Partner Information</h3>
          <div className="space-y-3">
            {(member.partner_first_name || member.partner_last_name) && (
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{member.partner_first_name} {member.partner_last_name}</p>
              </div>
            )}
            {member.partner_email && (
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium text-gray-900">{member.partner_email}</p>
              </div>
            )}
            {member.partner_phone && (
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium text-gray-900">{member.partner_phone}</p>
              </div>
            )}
            {member.partner_date_of_birth && (
              <div>
                <p className="text-sm text-gray-600">Date of Birth</p>
                <p className="font-medium text-gray-900">{formatDate(member.partner_date_of_birth)}</p>
              </div>
            )}
            {member.partner_id_passport_number && (
              <div>
                <p className="text-sm text-gray-600">ID/Passport Number</p>
                <p className="font-medium text-gray-900">{member.partner_id_passport_number}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Parental Consent */}
      {hasParentInfo && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Parental/Guardian Information</h3>
          <div className="space-y-3">
            {(member.parent_guardian_first_name || member.parent_guardian_last_name) && (
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{member.parent_guardian_first_name} {member.parent_guardian_last_name}</p>
              </div>
            )}
            {member.parent_guardian_relationship && (
              <div>
                <p className="text-sm text-gray-600">Relationship</p>
                <p className="font-medium capitalize">{member.parent_guardian_relationship}</p>
              </div>
            )}
            {member.parent_guardian_email && (
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium text-gray-900">{member.parent_guardian_email}</p>
              </div>
            )}
            {member.parent_guardian_phone && (
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium text-gray-900">{member.parent_guardian_phone}</p>
              </div>
            )}
            {member.parent_guardian_id_number && (
              <div>
                <p className="text-sm text-gray-600">ID Number</p>
                <p className="font-medium text-gray-900">{member.parent_guardian_id_number}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Medical Information */}
      {hasMedicalInfo && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Medical Information</h3>
          <div className="space-y-3">
            {member.medical_aid_name && (
              <div>
                <p className="text-sm text-gray-600">Medical Aid Name</p>
                <p className="font-medium text-gray-900">{member.medical_aid_name}</p>
              </div>
            )}
            {member.medical_aid_number && (
              <div>
                <p className="text-sm text-gray-600">Medical Aid Number</p>
                <p className="font-medium text-gray-900">{member.medical_aid_number}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Membership Information */}
      <div className="space-y-6">
        {/* Membership Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Membership Status</h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-gray-600">Current Status</p>
              <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                getStatusColor(member.membership_status)
              }`}>
                {member.membership_status ? member.membership_status.charAt(0).toUpperCase() + member.membership_status.slice(1) : 'N/A'}
              </span>
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Package</p>
              <p className="font-medium text-gray-900">
                {currentPackage ? `${currentPackage.name} (R${currentPackage.price}/${currentPackage.billing_frequency})` : 'Unknown Package'}
              </p>
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Member Since</p>
              <p className="font-medium text-gray-900">{formatDate(member.created_at)}</p>
            </div>
            
            {member.freeze_start_date && member.freeze_end_date && (
              <div>
                <p className="text-sm text-gray-600">Freeze Period</p>
                <p className="font-medium text-gray-900">
                  {formatDate(member.freeze_start_date)} - {formatDate(member.freeze_end_date)}
                </p>
              </div>
            )}
            
            {member.cancellation_date && (
              <div>
                <p className="text-sm text-gray-600">Cancellation Date</p>
                <p className="font-medium text-red-600">{formatDate(member.cancellation_date)}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MemberProfile