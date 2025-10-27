import React, { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const PayFastRedirect: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)
  const hasSubmitted = useRef(false)

  useEffect(() => {
    // Get form data from navigation state
    const state = location.state as { formData?: Record<string, string> } | null
    
    if (!state || !state.formData) {
      // No form data, redirect back to join page
      console.error('No payment form data provided')
      navigate('/join')
      return
    }

    console.log('PayFast form data received:', state.formData)

    // Auto-submit the form - matching PayFast's working example
    if (!hasSubmitted.current && formRef.current) {
      hasSubmitted.current = true
      console.log('Submitting form to PayFast...')
      
      // Immediate submission like PayFast's onLoad example
      formRef.current.submit()
    }
  }, [location.state, navigate])

  const formData = (location.state as { formData?: Record<string, string> })?.formData || {}

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg max-w-md w-full mx-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Redirecting to Payment</h2>
          <p className="text-gray-600 mb-4">
            Please wait while we redirect you to our secure payment partner, PayFast...
          </p>
          <div className="text-sm text-gray-500">
            <p className="mb-1">You will be redirected to PayFast's secure payment page.</p>
            <p>Do not close this window.</p>
          </div>
        </div>
      </div>

      {/* Hidden auto-submit form - matches PayFast's working example */}
      <form
        ref={formRef}
        action="https://www.payfast.co.za/eng/process"
        method="post"
        name="payfast_form"
      >
        {Object.entries(formData).map(([key, value]) => (
          <input
            key={key}
            type="hidden"
            name={key}
            value={value}
          />
        ))}
      </form>
    </div>
  )
}

export default PayFastRedirect
