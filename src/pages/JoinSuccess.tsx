import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../supabase'

interface PaymentSetupButtonProps {
  memberId: string
  amount: number
  packageId: string
  email: string
  firstName: string
  lastName: string
}

const PaymentSetupButton: React.FC<PaymentSetupButtonProps> = ({ 
  memberId, amount, packageId, email, firstName, lastName 
}) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const setupPayment = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const { data, error: functionError } = await supabase.functions.invoke('payfast-tokenization', {
        body: {
          memberId,
          amount,
          packageId,
          email,
          firstName,
          lastName
        }
      })
      
      if (functionError) throw functionError
      if (!data?.data?.paymentUrl) throw new Error('No payment URL received')
      
      // Redirect to PayFast payment page
      window.location.href = data.data.paymentUrl
      
    } catch (err) {
      console.error('Payment setup error:', err)
      setError(err instanceof Error ? err.message : 'Payment setup failed')
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div>
      {error && (
        <div className="bg-red-600 text-white p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}
      <button
        onClick={setupPayment}
        disabled={loading}
        className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors"
      >
        {loading ? 'Setting up payment...' : `Setup Payment (R${amount}/month)`}
      </button>
      <p className="text-gray-400 text-sm mt-2">
        You'll be redirected to PayFast to securely set up your payment method
      </p>
    </div>
  )
}

interface MemberData {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
  package_id: string
  wc_upgrade_active: boolean
  first_billing_date: string
}

interface PackageData {
  id: string
  name: string
  price: number
  duration_months: number
}

const JoinSuccess: React.FC = () => {
  const [searchParams] = useSearchParams()
  const memberId = searchParams.get('member')
  const fcAccountNumber = searchParams.get('fc')
  
  const [member, setMember] = useState<MemberData | null>(null)
  const [package_, setPackage] = useState<PackageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  useEffect(() => {
    const fetchMemberData = async () => {
      if (!memberId) {
        setError('No member ID provided')
        setLoading(false)
        return
      }
      
      try {
        // Fetch member data
        const { data: memberData, error: memberError } = await supabase
          .from('members')
          .select('*')
          .eq('id', memberId)
          .maybeSingle()
        
        if (memberError) throw memberError
        if (!memberData) throw new Error('Member not found')
        
        setMember(memberData)
        
        // Fetch package data
        const { data: packageData, error: packageError } = await supabase
          .from('packages')
          .select('*')
          .eq('id', memberData.package_id)
          .maybeSingle()
        
        if (packageError) throw packageError
        if (!packageData) throw new Error('Package not found')
        
        setPackage(packageData)
        
      } catch (err) {
        console.error('Error fetching member data:', err)
        setError(err instanceof Error ? err.message : 'Failed to load member information')
      } finally {
        setLoading(false)
      }
    }
    
    fetchMemberData()
  }, [memberId])
  
  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    )
  }
  
  if (error || !member || !package_) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-gray-900 p-8 rounded-lg max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-red-600 text-5xl mb-4">✗</div>
            <h2 className="text-2xl font-bold text-white mb-4">Error</h2>
            <p className="text-gray-300 mb-6">
              {error || 'Unable to load membership information'}
            </p>
            <Link 
              to="/join" 
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              Try Again
            </Link>
          </div>
        </div>
      </div>
    )
  }
  
  const monthlyTotal = package_.price + (member.wc_upgrade_active ? 30 : 0)
  
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="text-green-500 text-6xl mb-4">✓</div>
            <h1 className="text-4xl font-bold text-red-600 mb-2">Welcome to Fight Club SA!</h1>
            <p className="text-gray-300 text-lg">Your membership has been successfully created</p>
          </div>
          
          {/* Member Information Card */}
          <div className="bg-gray-900 p-8 rounded-lg mb-8">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-red-600 mb-2">Membership Details</h2>
              <div className="text-3xl font-bold text-white mb-2">{member.member_id}</div>
              <p className="text-gray-400">Your Fight Club SA Account Number</p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-red-600 mb-3">Member Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Name:</span>
                    <span className="font-medium">{member.first_name} {member.last_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Email:</span>
                    <span className="font-medium">{member.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Account Number:</span>
                    <span className="font-medium">{member.member_id}</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-red-600 mb-3">Package Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Package:</span>
                    <span className="font-medium">{package_.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Monthly Price:</span>
                    <span className="font-medium">R{package_.price}</span>
                  </div>
                  {member.wc_upgrade_active && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">World Champ Upgrade:</span>
                      <span className="font-medium">+R30</span>
                    </div>
                  )}
                  <div className="border-t border-gray-600 pt-2 mt-2">
                    <div className="flex justify-between font-bold">
                      <span className="text-gray-400">Total Monthly:</span>
                      <span className="text-red-500">R{monthlyTotal}</span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Contract Period:</span>
                    <span className="font-medium">
                      {package_.duration_months > 1 
                        ? `${package_.duration_months} months`
                        : 'Month-to-month'
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">First Billing:</span>
                    <span className="font-medium">{member.first_billing_date}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Next Steps */}
          <div className="bg-blue-900/20 border border-blue-600 p-6 rounded-lg mb-8">
            <h2 className="text-2xl font-bold text-blue-400 mb-4">Next Steps</h2>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">1.</div>
                <div>
                  <div className="font-medium">Check Your Email</div>
                  <div className="text-gray-400 text-sm">
                    Your personalized membership agreement will be sent to {member.email} within the next few minutes.
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">2.</div>
                <div>
                  <div className="font-medium">Payment Setup</div>
                  <div className="text-gray-400 text-sm">
                    You'll receive payment instructions and can set up your preferred payment method.
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">3.</div>
                <div>
                  <div className="font-medium">Visit Our Gym</div>
                  <div className="text-gray-400 text-sm">
                    Present your FC account number ({member.member_id}) at any Fight Club SA location to begin training.
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">4.</div>
                <div>
                  <div className="font-medium">Access Member Portal</div>
                  <div className="text-gray-400 text-sm">
                    Log into the member portal to track your progress, book sessions, and manage your account.
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Important Information */}
          <div className="bg-yellow-900/20 border border-yellow-600 p-6 rounded-lg mb-8">
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">Important Information</h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-start space-x-3">
                <div className="text-yellow-400 mt-1">•</div>
                <div>
                  Your first billing date is <strong>{member.first_billing_date}</strong>. You have free access until then.
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-yellow-400 mt-1">•</div>
                <div>
                  All future invoices for your contract term have been pre-generated and will be sent automatically.
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-yellow-400 mt-1">•</div>
                <div>
                  For any questions or support, contact us at info@fightclubsa.com or visit any of our locations.
                </div>
              </div>
              {member.wc_upgrade_active && (
                <div className="flex items-start space-x-3">
                  <div className="text-yellow-400 mt-1">•</div>
                  <div>
                    Your World Champ Upgrade includes a 60-day freeze capability that you can use once per year.
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Payment Setup */}
          <div className="bg-red-900/20 border border-red-600 p-6 rounded-lg mb-8">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Complete Your Payment Setup</h2>
            <p className="text-gray-300 mb-4">
              To activate your membership and start training, please complete your payment setup.
            </p>
            <PaymentSetupButton 
              memberId={member.id}
              amount={monthlyTotal}
              packageId={member.package_id}
              email={member.email}
              firstName={member.first_name}
              lastName={member.last_name}
            />
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              to="/client-portal" 
              className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-4 px-8 rounded-lg text-center transition-colors"
            >
              Access Member Portal
            </Link>
            <Link 
              to="/" 
              className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-4 px-8 rounded-lg text-center transition-colors"
            >
              Return to Homepage
            </Link>
          </div>
          
          {/* Contact Information */}
          <div className="text-center mt-8 text-gray-400 text-sm">
            <p>Need help? Contact us at <span className="text-red-400">info@fightclubsa.com</span> or call <span className="text-red-400">+27 11 123 4567</span></p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default JoinSuccess