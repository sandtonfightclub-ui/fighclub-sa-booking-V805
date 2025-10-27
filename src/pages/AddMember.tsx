import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import LoadingSpinner from '../components/LoadingSpinner'
import GroupedPackageSelect from '../components/GroupedPackageSelect'

interface MembershipPackage {
  id: string
  name: string
  price: number
  billing_frequency: string
  description: string
}

interface FormData {
  first_name: string
  last_name: string
  email: string
  phone: string
  branch: string
  id_passport_type: string
  id_passport_number: string
  date_of_birth: string
  first_billing_date: string
  package_id: string
  member_id: string
  bank_name: string
  bank_account_number: string
  bank_branch: string
  bank_account_type: string
  send_invite_email: boolean
}

const AddMember: React.FC = () => {
  const navigate = useNavigate()
  const [packages, setPackages] = useState<MembershipPackage[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingPackages, setLoadingPackages] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const [formData, setFormData] = useState<FormData>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    branch: '',
    id_passport_type: 'id',
    id_passport_number: '',
    date_of_birth: '',
    first_billing_date: '',
    package_id: '',
    member_id: '',
    bank_name: '',
    bank_account_number: '',
    bank_branch: '',
    bank_account_type: 'cheque',
    send_invite_email: false
  })

  const branches = [
    'Bassonia', 'Bellairs', 'Boskruin', 'Boxburg', 'Bryanston', 
    'Centurion', 'Clearwater', 'Dainfern', 'Kyalami', 'Menlyn', 
    'Midrand', 'Morningside', 'Umhlanga', 'Victory Park', 'FCSA'
  ]

  useEffect(() => {
    fetchPackages()
    // Generate member ID
    const memberNumber = Math.random().toString().substr(2, 6)
    setFormData(prev => ({ ...prev, member_id: `FC${memberNumber}` }))
  }, [])

  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('packages')
        .select('*')
        .order('name')

      if (error) throw error
      setPackages(data || [])
    } catch (err) {
      console.error('Error fetching packages:', err)
      setError('Failed to load membership packages')
    } finally {
      setLoadingPackages(false)
    }
  }

  const validateForm = () => {
    if (!formData.first_name.trim()) return 'First name is required'
    if (!formData.last_name.trim()) return 'Last name is required'
    if (!formData.email.trim()) return 'Email is required'
    if (!formData.phone.trim()) return 'Phone is required'
    if (!formData.branch) return 'Branch is required'
    if (!formData.id_passport_number.trim()) return 'ID/Passport number is required'
    if (formData.id_passport_type === 'passport' && !formData.date_of_birth) return 'Date of birth is required for passport holders'
    if (!formData.first_billing_date) return 'First billing date is required'
    if (!formData.package_id) return 'Membership package is required'
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) return 'Please enter a valid email address'
    
    // SA ID Number validation
    if (formData.id_passport_type === 'id') {
      const idRegex = /^\d{13}$/
      if (!idRegex.test(formData.id_passport_number)) return 'SA ID number must be exactly 13 digits'
    }
    
    // Date validation for passport holders
    if (formData.id_passport_type === 'passport' && formData.date_of_birth) {
      const today = new Date()
      const dob = new Date(formData.date_of_birth)
      const age = today.getFullYear() - dob.getFullYear()
      if (age < 16) return 'Member must be at least 16 years old'
    }
    
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }
    
    try {
      setLoading(true)
      setError(null)
      
      // Calculate last billing date based on package cycle
      const selectedPackage = packages.find(p => p.id === formData.package_id)
      const firstBilling = new Date(formData.first_billing_date)
      const lastBilling = new Date(firstBilling)
      
      if (selectedPackage) {
        switch (selectedPackage.billing_frequency) {
          case 'monthly':
            lastBilling.setMonth(lastBilling.getMonth() + 1)
            break
          case 'quarterly':
            lastBilling.setMonth(lastBilling.getMonth() + 3)
            break
          case 'annually':
          case '12_month_upfront':
            lastBilling.setFullYear(lastBilling.getFullYear() + 1)
            break
          case '6_month_upfront':
            lastBilling.setMonth(lastBilling.getMonth() + 6)
            break
          default:
            lastBilling.setMonth(lastBilling.getMonth() + 1)
        }
      }
      
      // Create member record - transform data to match database schema
      const memberData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone,
        branch: formData.branch,
        id_passport_number: formData.id_passport_number,
        is_passport_holder: formData.id_passport_type === 'passport', // Convert to boolean
        date_of_birth: formData.date_of_birth || null,
        first_billing_date: formData.first_billing_date,
        last_billing_date: lastBilling.toISOString().split('T')[0],
        package_id: formData.package_id,
        member_id: formData.member_id,
        bank_name: formData.bank_name || null,
        bank_account_number: formData.bank_account_number || null,
        bank_branch: formData.bank_branch || null,
        bank_account_type: formData.bank_account_type || null,
        membership_status: 'active',
        status: 'active'
        // Note: send_invite_email is not inserted - it's only used for logic flow
      }
      
      const { data: newMember, error: memberError } = await supabase
        .from('members')
        .insert([memberData])
        .select()
        .maybeSingle()
      
      if (memberError) {
        console.error('Member creation error details:', memberError)
        throw new Error(`Failed to create member: ${memberError.message || memberError.hint || 'Unknown database error'}`)
      }
      if (!newMember) {
        throw new Error('Failed to create member - no data returned from database')
      }
      
      // CRITICAL: Create benefit allocations for the new member
      try {
        await supabase.functions.invoke('create-member-allocations', {
          body: {
            memberId: newMember.id,
            packageId: formData.package_id,
            firstBillingDate: formData.first_billing_date
          }
        })
      } catch (allocError) {
        console.error('Failed to create benefit allocations:', allocError)
        // Don't fail the entire process, but log it
      }

      // CRITICAL: Create invoices for the new member
      try {
        const invoiceResult = await supabase.functions.invoke('create-member-invoices', {
          body: {
            memberId: newMember.id,
            packageId: formData.package_id,
            firstBillingDate: formData.first_billing_date
          }
        })
        
        if (invoiceResult.error) {
          console.error('Failed to create member invoices:', invoiceResult.error)
        } else {
          console.log('Successfully created invoices:', invoiceResult.data)
        }
      } catch (invoiceError) {
        console.error('Failed to create member invoices:', invoiceError)
        // Don't fail the entire process, but log it
      }
      
      // Create WordPress user
      try {
        await supabase.functions.invoke('wordpress-integration', {
          body: {
            action: 'create_user',
            member_data: {
              first_name: formData.first_name,
              last_name: formData.last_name,
              email: formData.email,
              member_id: newMember.id
            }
          }
        })
      } catch (wpError) {
        console.warn('WordPress user creation failed:', wpError)
        // Don't fail the entire process if WordPress creation fails
      }

      // Send invite email if requested
      if (formData.send_invite_email) {
        try {
          await supabase.functions.invoke('send-member-invite', {
            body: {
              member_id: newMember.id,
              email: formData.email,
              first_name: formData.first_name,
              last_name: formData.last_name
            }
          })
        } catch (inviteError) {
          console.warn('Failed to send invite email:', inviteError)
          // Don't fail the entire process if invite email fails
        }
      }
      
      // Navigate to the new member's detail page
      navigate(`/members/${newMember.id}`)
      
    } catch (err) {
      console.error('Error creating member:', err)
      setError(err instanceof Error ? err.message : 'Failed to create member')
    } finally {
      setLoading(false)
    }
  }

  const extractDOBFromID = (idNumber: string) => {
    if (idNumber.length >= 6) {
      const year = idNumber.substring(0, 2)
      const month = idNumber.substring(2, 4)
      const day = idNumber.substring(4, 6)
      
      // Handle century (if year is > 50, assume 19xx, else 20xx)
      const fullYear = parseInt(year) > 50 ? `19${year}` : `20${year}`
      
      // Validate the date
      const date = new Date(`${fullYear}-${month}-${day}`)
      if (!isNaN(date.getTime()) && date.getMonth() === parseInt(month) - 1) {
        return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
      }
    }
    return ''
  }

  const handleInputChange = (field: keyof FormData, value: string) => {
    const updates: Partial<FormData> = { [field]: value }
    
    // Handle ID/Passport type changes
    if (field === 'id_passport_type') {
      if (value === 'id') {
        // Clear DOB when switching to ID, it will be auto-extracted
        updates.date_of_birth = ''
        updates.id_passport_number = ''
      } else if (value === 'passport') {
        // Clear DOB when switching to passport, user must enter manually
        updates.date_of_birth = ''
      }
    }
    
    // Auto-extract DOB from SA ID number
    if (field === 'id_passport_number' && formData.id_passport_type === 'id') {
      const extractedDOB = extractDOBFromID(value)
      if (extractedDOB) {
        updates.date_of_birth = extractedDOB
      }
    }
    
    setFormData(prev => ({ ...prev, ...updates }))
    if (error) setError(null)
  }

  if (loadingPackages) {
    return <LoadingSpinner />
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <button 
            onClick={() => navigate('/members')}
            className="text-gray-600 hover:text-gray-900 mb-2 flex items-center"
          >
            ← Back to Members
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Add New Member</h1>
          <p className="text-gray-600">Create a new Fight Club SA membership</p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="md:col-span-2">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Personal Information</h3>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              First Name *
            </label>
            <input
              type="text"
              value={formData.first_name}
              onChange={(e) => handleInputChange('first_name', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Last Name *
            </label>
            <input
              type="text"
              value={formData.last_name}
              onChange={(e) => handleInputChange('last_name', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Branch *
            </label>
            <select
              value={formData.branch}
              onChange={(e) => handleInputChange('branch', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            >
              <option value="">Select a branch</option>
              {branches.map(branch => (
                <option key={branch} value={branch}>{branch}</option>
              ))}
            </select>
          </div>
          
          {formData.id_passport_type === 'passport' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date of Birth *
              </label>
              <input
                type="date"
                value={formData.date_of_birth}
                onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                required={formData.id_passport_type === 'passport'}
              />
            </div>
          )}

          {/* Identification */}
          <div className="md:col-span-2">
            <h3 className="text-lg font-medium text-gray-900 mb-4 mt-6">Identification</h3>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              ID/Passport Type *
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="id_passport_type"
                  value="id"
                  checked={formData.id_passport_type === 'id'}
                  onChange={(e) => handleInputChange('id_passport_type', e.target.value)}
                  className="mr-2 text-red-600 focus:ring-red-500"
                />
                <span className="text-gray-700">South African ID Number</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="id_passport_type"
                  value="passport"
                  checked={formData.id_passport_type === 'passport'}
                  onChange={(e) => handleInputChange('id_passport_type', e.target.value)}
                  className="mr-2 text-red-600 focus:ring-red-500"
                />
                <span className="text-gray-700">Passport Number + Date of Birth</span>
              </label>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {formData.id_passport_type === 'id' ? 'ID Number' : 'Passport Number'} *
            </label>
            <input
              type="text"
              value={formData.id_passport_number}
              onChange={(e) => handleInputChange('id_passport_number', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>

          {/* Membership Details */}
          <div className="md:col-span-2">
            <h3 className="text-lg font-medium text-gray-900 mb-4 mt-6">Membership Details</h3>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Member ID
            </label>
            <input
              type="text"
              value={formData.member_id}
              onChange={(e) => handleInputChange('member_id', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              placeholder="Auto-generated"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              First Billing Date *
            </label>
            <input
              type="date"
              value={formData.first_billing_date}
              onChange={(e) => handleInputChange('first_billing_date', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Membership Package *
            </label>
            <GroupedPackageSelect
              packages={packages}
              value={formData.package_id}
              onChange={(value) => handleInputChange('package_id', value)}
              placeholder="Select a membership package"
              showPrice={true}
            />
          </div>

          {/* Banking Details */}
          <div className="md:col-span-2">
            <h3 className="text-lg font-medium text-gray-900 mb-4 mt-6">Banking Details (Optional)</h3>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Bank Name
            </label>
            <input
              type="text"
              value={formData.bank_name}
              onChange={(e) => handleInputChange('bank_name', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              placeholder="e.g., Standard Bank, FNB, ABSA"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Account Type
            </label>
            <select
              value={formData.bank_account_type}
              onChange={(e) => handleInputChange('bank_account_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
            >
              <option value="cheque">Cheque</option>
              <option value="savings">Savings</option>
              <option value="transmission">Transmission</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Account Number
            </label>
            <input
              type="text"
              value={formData.bank_account_number}
              onChange={(e) => handleInputChange('bank_account_number', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              placeholder="Account number"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Branch Code
            </label>
            <input
              type="text"
              value={formData.bank_branch}
              onChange={(e) => handleInputChange('bank_branch', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
              placeholder="Branch code"
            />
          </div>

          {/* User Account Creation */}
          <div className="md:col-span-2">
            <h3 className="text-lg font-medium text-gray-900 mb-4 mt-6">Member Portal Access</h3>
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.send_invite_email}
                onChange={(e) => setFormData(prev => ({ ...prev, send_invite_email: e.target.checked }))}
                className="mr-3 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
              />
              <span className="text-sm text-gray-700">
                Send invitation email to member to create their portal account
              </span>
            </label>
            <p className="text-xs text-gray-500 mt-2 ml-7">
              If checked, the member will receive an email with instructions to set up their login for the member portal.
            </p>
          </div>
        </div>
        
        {/* Submit Buttons */}
        <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
          <button
            type="button"
            onClick={() => navigate('/members')}
            className="px-6 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="bg-red-600 text-white px-6 py-2 rounded-md hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating Member...' : 'Create Member'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default AddMember