import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../supabase'

interface MemberData {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
}

const PaymentSuccess: React.FC = () => {
  const [searchParams] = useSearchParams()
  const memberId = searchParams.get('member')
  const [member, setMember] = useState<MemberData | null>(null)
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
        const { data: memberData, error: memberError } = await supabase
          .from('members')
          .select('*')
          .eq('id', memberId)
          .maybeSingle()
        
        if (memberError) throw memberError
        if (!memberData) throw new Error('Member not found')
        
        setMember(memberData)
        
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
  
  if (error || !member) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-gray-900 p-8 rounded-lg max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-red-600 text-5xl mb-4">✗</div>
            <h2 className="text-2xl font-bold text-white mb-4">Error</h2>
            <p className="text-gray-300 mb-6">
              {error || 'Unable to load payment information'}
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
  
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="text-green-500 text-6xl mb-4">✓</div>
            <h1 className="text-4xl font-bold text-red-600 mb-2">Payment Successful!</h1>
            <p className="text-gray-300 text-lg">Your membership payment has been processed</p>
          </div>
          
          {/* Payment Confirmation */}
          <div className="bg-gray-900 p-8 rounded-lg mb-8">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Payment Confirmation</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Member:</span>
                <span className="font-medium">{member.first_name} {member.last_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Account Number:</span>
                <span className="font-medium">{member.member_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Payment Status:</span>
                <span className="text-green-500 font-medium">Successful</span>
              </div>
            </div>
          </div>
          
          {/* Next Steps */}
          <div className="bg-blue-900/20 border border-blue-600 p-6 rounded-lg mb-8">
            <h2 className="text-2xl font-bold text-blue-400 mb-4">What's Next?</h2>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">1.</div>
                <div>
                  <div className="font-medium">Payment Setup Complete</div>
                  <div className="text-gray-400 text-sm">
                    Your payment method has been securely tokenized for future billing.
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">2.</div>
                <div>
                  <div className="font-medium">Membership Agreement</div>
                  <div className="text-gray-400 text-sm">
                    Check your email for your personalized membership agreement PDF.
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">3.</div>
                <div>
                  <div className="font-medium">Start Training</div>
                  <div className="text-gray-400 text-sm">
                    Visit any Fight Club SA location with your account number to begin training.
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
                  Your recurring billing has been set up and will process automatically on your billing dates.
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-yellow-400 mt-1">•</div>
                <div>
                  You can manage your payment methods and billing information in the member portal.
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-yellow-400 mt-1">•</div>
                <div>
                  For any billing questions, contact us at billing@fightclubsa.com
                </div>
              </div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              to="/client-portal" 
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-8 rounded-lg text-center transition-colors"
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
        </div>
      </div>
    </div>
  )
}

export default PaymentSuccess