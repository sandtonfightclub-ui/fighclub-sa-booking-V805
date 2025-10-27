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

const PaymentCancel: React.FC = () => {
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
  
  const retryPayment = () => {
    // Redirect back to the join success page where they can retry payment
    window.location.href = `/join/success?member=${memberId}&fc=${member?.member_id}`
  }
  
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
              Start Over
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
          {/* Cancel Header */}
          <div className="text-center mb-8">
            <div className="text-yellow-500 text-6xl mb-4">⚠</div>
            <h1 className="text-4xl font-bold text-red-600 mb-2">Payment Cancelled</h1>
            <p className="text-gray-300 text-lg">Your payment was not completed</p>
          </div>
          
          {/* Member Information */}
          <div className="bg-gray-900 p-8 rounded-lg mb-8">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Membership Status</h2>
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
                <span className="text-gray-400">Status:</span>
                <span className="text-yellow-500 font-medium">Payment Pending</span>
              </div>
            </div>
          </div>
          
          {/* What Happened */}
          <div className="bg-orange-900/20 border border-orange-600 p-6 rounded-lg mb-8">
            <h2 className="text-2xl font-bold text-orange-400 mb-4">What Happened?</h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-start space-x-3">
                <div className="text-orange-400 mt-1">•</div>
                <div>
                  Your membership account has been created successfully.
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-orange-400 mt-1">•</div>
                <div>
                  However, the payment process was cancelled before completion.
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-orange-400 mt-1">•</div>
                <div>
                  Your account is currently in a "payment pending" status.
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
                  <div className="font-medium">Complete Your Payment</div>
                  <div className="text-gray-400 text-sm">
                    Click the "Complete Payment" button below to finish setting up your membership.
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">2.</div>
                <div>
                  <div className="font-medium">Contact Support</div>
                  <div className="text-gray-400 text-sm">
                    If you're having payment issues, our team can assist you with alternative payment methods.
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-blue-400 mt-1">3.</div>
                <div>
                  <div className="font-medium">Access Limited Features</div>
                  <div className="text-gray-400 text-sm">
                    You can still access some member portal features while your payment is pending.
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={retryPayment}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-8 rounded-lg transition-colors"
            >
              Complete Payment
            </button>
            <Link 
              to="/support" 
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-lg text-center transition-colors"
            >
              Contact Support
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
            <p>Need immediate assistance? Call us at <span className="text-red-400">+27 11 123 4567</span> or email <span className="text-red-400">support@fightclubsa.com</span></p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PaymentCancel