import React, { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import SignatureCanvas from 'react-signature-canvas'
import { ChevronLeft, ChevronRight, Check, X, RefreshCw, CreditCard, FileText, Shield } from 'lucide-react'

interface Package {
  id: string
  name: string
  description: string
  price: number
  billing_frequency: 'monthly' | 'quarterly' | 'biannually' | 'annually' | 'upfront'
  duration_months: number
  type: string
}

interface PackageBenefit {
  id: string
  package_id: string
  one_on_one_sessions: number
  two_on_one_sessions: number
  group_classes: number
  yoga_class: number
  sparring: number
  run_club: number
  open_gym: number
}

interface FormData {
  // Personal Information
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: string
  idPassportNumber: string
  isPassportHolder: boolean
  homeClub: string
  
  // Password Creation
  password: string
  confirmPassword: string
  partnerPassword: string
  partnerConfirmPassword: string
  
  // Emergency Contact
  emergencyContactName: string
  emergencyContactPhone: string
  
  // Package Selection
  packageId: string | null
  worldChampUpgrade: boolean
  
  // Partner Information (for duo packages)
  partnerFirstName: string
  partnerLastName: string
  partnerEmail: string
  partnerPhone: string
  partnerDateOfBirth: string
  partnerIdPassportNumber: string
  
  // Parental Consent (for under-18)
  parentGuardianFirstName: string
  parentGuardianLastName: string
  parentGuardianEmail: string
  parentGuardianPhone: string
  parentGuardianIdNumber: string
  parentGuardianRelationship: string
  
  // Additional Fields
  satisfactionGuaranteeAgreed: boolean
  howDidYouHear: string
  
  // Billing Information
  paymentMethod: 'card' | 'debit_order'
  debitDate: number
  autoRenewal: boolean
  
  // Bank Details (for debit orders)
  bankName: string
  bankAccountNumber: string
  bankBranch: string
  bankAccountType: 'checking' | 'savings' | 'cheque'
  accountHolderName: string
  
  // Agreement
  signature: string
  agreeToTerms: boolean
  
  // Payment Information
  cardholderName: string
  cardNumber: string
  expiryDate: string
  cvv: string
  billingAddress: string
  billingCity: string
  billingPostalCode: string
  billingCountry: string
}

interface LocationData {
  ip: string
  country: string
  region: string
  city: string
  latitude: number
  longitude: number
}

const Join: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const signatureRef = useRef<SignatureCanvas>(null)
  
  // IMPROVED PACKAGE SELECTION - Read from navigation state (reliable) or URL (fallback)
  const getPreSelectedPackageId = (): string | null => {
    // Method 1: Check navigation state first (MOST RELIABLE - from package builder)
    const stateData = location.state as { packageId?: string } | null
    if (stateData?.packageId) {
      console.log('✅ Package ID from navigation state:', stateData.packageId)
      return stateData.packageId
    }
    
    // Method 2: Fallback to URL parameter (for backward compatibility with direct links)
    // Try useSearchParams (works for BrowserRouter)
    const packageFromSearch = searchParams.get('package')
    if (packageFromSearch) {
      console.log('🎯 Package name from useSearchParams (will match by name):', packageFromSearch)
      return packageFromSearch
    }
    
    // Method 3: Parse hash manually (works for HashRouter)
    const hash = window.location.hash
    if (hash) {
      const hashUrl = new URL(hash.substring(1), window.location.origin)
      const packageFromHash = hashUrl.searchParams.get('package')
      if (packageFromHash) {
        console.log('🎯 Package name from hash parsing (will match by name):', packageFromHash)
        return packageFromHash
      }
    }
    
    // Method 4: Fallback regex parsing
    const packageMatch = window.location.href.match(/[?&]package=([^&]*)/)
    if (packageMatch) {
      const packageFromRegex = decodeURIComponent(packageMatch[1])
      console.log('🎯 Package name from regex (will match by name):', packageFromRegex)
      return packageFromRegex
    }
    
    console.log('❌ No package parameter found')
    return null
  }
  
  const [preSelectedPackageId, setPreSelectedPackageId] = useState<string | null>(getPreSelectedPackageId())
  
  const [packages, setPackages] = useState<Package[]>([])
  const [packageBenefits, setPackageBenefits] = useState<PackageBenefit[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [currentStep, setCurrentStep] = useState(1) // Start at Personal Details
  const [locationData, setLocationData] = useState<LocationData | null>(null)
  const [submitting, setSubmitting] = useState(false)
  
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    idPassportNumber: '',
    isPassportHolder: false,
    homeClub: '',
    password: '',
    confirmPassword: '',
    partnerPassword: '',
    partnerConfirmPassword: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    packageId: null,
    worldChampUpgrade: false,
    partnerFirstName: '',
    partnerLastName: '',
    partnerEmail: '',
    partnerPhone: '',
    partnerDateOfBirth: '',
    partnerIdPassportNumber: '',
    parentGuardianFirstName: '',
    parentGuardianLastName: '',
    parentGuardianEmail: '',
    parentGuardianPhone: '',
    parentGuardianIdNumber: '',
    parentGuardianRelationship: '',
    satisfactionGuaranteeAgreed: false,
    howDidYouHear: '',
    paymentMethod: 'card',
    debitDate: 25,
    autoRenewal: true,
    bankName: '',
    bankAccountNumber: '',
    bankBranch: '',
    bankAccountType: 'checking',
    accountHolderName: '',
    signature: '',
    agreeToTerms: false,
    cardholderName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    billingAddress: '',
    billingCity: '',
    billingPostalCode: '',
    billingCountry: 'South Africa'
  })
  
  // Apply dark theme for join page
  useEffect(() => {
    document.body.classList.add('dark-theme');
    return () => {
      document.body.classList.remove('dark-theme');
    };
  }, []);
  
  // Load available packages, benefits and capture location
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        // Fetch packages
        const { data: packagesData, error: packagesError } = await supabase
          .from('packages')
          .select('*')
          .order('price')
        
        if (packagesError) throw packagesError
        setPackages(packagesData || [])
        
        // Fetch package benefits
        const { data: benefitsData, error: benefitsError } = await supabase
          .from('package_benefits')
          .select('*')
        
        if (benefitsError) throw benefitsError
        setPackageBenefits(benefitsData || [])
        
      } catch (err) {
        console.error('Error loading data:', err)
        setError('Failed to load membership packages and benefits')
      } finally {
        setLoading(false)
      }
    }
    
    const captureLocation = async () => {
      try {
        const response = await fetch('https://ipapi.co/json/')
        if (response.ok) {
          const data = await response.json()
          setLocationData({
            ip: data.ip || '',
            country: data.country_name || '',
            region: data.region || '',
            city: data.city || '',
            latitude: data.latitude || 0,
            longitude: data.longitude || 0
          })
        }
      } catch (err) {
        console.warn('Could not capture location data:', err)
      }
    }
    
    fetchData()
    captureLocation()
  }, [])
  
  // Monitor navigation state and URL changes
  useEffect(() => {
    const updatePackageFromNavigation = () => {
      const newPackageId = getPreSelectedPackageId()
      if (newPackageId !== preSelectedPackageId) {
        console.log('🔄 Package parameter changed:', newPackageId)
        setPreSelectedPackageId(newPackageId)
      }
    }
    
    // Listen for hash changes (HashRouter navigation)
    window.addEventListener('hashchange', updatePackageFromNavigation)
    window.addEventListener('popstate', updatePackageFromNavigation)
    
    return () => {
      window.removeEventListener('hashchange', updatePackageFromNavigation)
      window.removeEventListener('popstate', updatePackageFromNavigation)
    }
  }, [preSelectedPackageId])
  
  // Match package ID or name after packages are loaded
  useEffect(() => {
    if (packages.length > 0) {
      if (preSelectedPackageId) {
        // First try to match by ID (when coming from package builder via state)
        let matchingPackage = packages.find(pkg => pkg.id === preSelectedPackageId)
        
        // If not found, try matching by name (when coming from URL parameter)
        if (!matchingPackage) {
          matchingPackage = packages.find(pkg => 
            pkg.name.toLowerCase() === decodeURIComponent(preSelectedPackageId).toLowerCase()
          )
        }
        
        if (matchingPackage) {
          console.log('✅ Package matched and selected:', matchingPackage.name, '(ID:', matchingPackage.id, ')')
          setFormData(prev => ({ ...prev, packageId: matchingPackage.id }))
        } else {
          console.log('⚠️ Package not found, selecting first package')
          setFormData(prev => ({ ...prev, packageId: packages[0].id }))
        }
      } else {
        setFormData(prev => ({ ...prev, packageId: packages[0].id }))
      }
    }
  }, [preSelectedPackageId, packages])
  
  // AUTO-REFRESH WORKAROUND: Since manual refresh works, auto-refresh once after navigation
  useEffect(() => {
    // Check if we came from the package builder (state will have packageId)
    const stateData = location.state as { packageId?: string } | null
    const packageIdFromState = stateData?.packageId
    
    // Check for stored refresh flag
    const hasRefreshed = sessionStorage.getItem('join-page-refreshed')
    const storedPackageId = sessionStorage.getItem('selected-package-id')
    
    // SCENARIO 1: First navigation from homepage (has state, no refresh flag yet)
    if (packageIdFromState && hasRefreshed !== 'true') {
      console.log('🔄 First load - will auto-refresh once')
      // Store package ID and set refresh flag
      sessionStorage.setItem('selected-package-id', packageIdFromState)
      sessionStorage.setItem('join-page-refreshed', 'true')
      
      // Trigger refresh
      setTimeout(() => {
        window.location.reload()
      }, 100)
      
      return // Exit early to prevent further execution
    }
    
    // SCENARIO 2: After refresh (no state, but has refresh flag and stored package ID)
    if (!packageIdFromState && hasRefreshed === 'true' && storedPackageId) {
      console.log('✅ After refresh - clearing flags and will scroll')
      
      // IMMEDIATELY clear the flags to prevent re-triggering
      sessionStorage.removeItem('join-page-refreshed')
      sessionStorage.removeItem('selected-package-id')
      
      // Wait for content to load before scrolling
      if (loading || packages.length === 0) {
        return
      }
      
      // Ensure the correct package is selected
      if (!formData.packageId && packages.length > 0) {
        const matchedPackage = packages.find(pkg => pkg.id === storedPackageId)
        if (matchedPackage) {
          setFormData(prev => ({ ...prev, packageId: matchedPackage.id }))
        }
      }
      
      // Scroll to form
      const timeoutId = setTimeout(() => {
        const element = document.getElementById('signup-form')
        if (element) {
          console.log('📍 Scrolling to form')
          element.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }, 500)
      
      return () => clearTimeout(timeoutId)
    }
    
    console.log('ℹ️ No action needed', { packageIdFromState, hasRefreshed, storedPackageId })
  }, [loading, packages, formData.packageId, location.state])
  
  // Calculate age from date of birth and automatically show parental consent
  const calculateAge = (dateOfBirth: string): number => {
    if (!dateOfBirth) return 0
    const today = new Date()
    const birthDate = new Date(dateOfBirth)
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    
    return age
  }
  
  // Check if user is under 18 based on date of birth
  const isUnder18 = (): boolean => {
    return calculateAge(formData.dateOfBirth) < 18
  }
  
  // Check if selected package is duo type
  const isDuoPackage = (): boolean => {
    const selectedPackage = packages.find(p => p.id === formData.packageId)
    return selectedPackage?.type === 'duo' || selectedPackage?.name.toLowerCase().includes('duo') || false
  }
  
  // Check if selected package is month-to-month or upfront (PayFast only)
  const isImmediateBillingPackage = (): boolean => {
    const selectedPackage = packages.find(p => p.id === formData.packageId)
    if (!selectedPackage) return false
    return selectedPackage.duration_months === 1 || selectedPackage.billing_frequency === 'upfront'
  }
  
  // Check if selected package is commitment package (6/12/24 months with monthly billing)
  const isCommitmentPackage = (): boolean => {
    const selectedPackage = packages.find(p => p.id === formData.packageId)
    if (!selectedPackage) return false
    return selectedPackage.billing_frequency === 'monthly' && 
           [6, 12, 24].includes(selectedPackage.duration_months)
  }
  
  // Get package benefits for display
  const getPackageBenefits = (packageId: string): PackageBenefit | null => {
    return packageBenefits.find(b => b.package_id === packageId) || null
  }
  
  // Calculate first billing date with corrected business logic (for commitment packages only)
  const calculateFirstBillingDate = (): string => {
    const today = new Date()
    const currentDay = today.getDate()
    let firstPaymentDate = new Date(today)
    
    if (currentDay <= 20) {
      if (formData.debitDate === 25) {
        firstPaymentDate.setDate(25) // 25th of current month
      } else { // formData.debitDate === 1
        firstPaymentDate.setMonth(firstPaymentDate.getMonth() + 1, 1) // 1st of next month
      }
    } else { // currentDay > 20
      if (formData.debitDate === 25) {
        firstPaymentDate.setMonth(firstPaymentDate.getMonth() + 1, 25) // 25th of next month
      } else { // formData.debitDate === 1
        firstPaymentDate.setMonth(firstPaymentDate.getMonth() + 2, 1) // 1st of month after next
      }
    }
    
    return firstPaymentDate.toISOString().split('T')[0]
  }
  
  // Format the first payment date message (for commitment packages only)
  const getFirstPaymentMessage = (): string => {
    if (!isCommitmentPackage()) return ''
    
    const firstPaymentDate = new Date(calculateFirstBillingDate())
    const monthName = firstPaymentDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    
    return `First payment: ${monthName}`
  }
  
  // Handle signature
  const clearSignature = () => {
    if (signatureRef.current) {
      signatureRef.current.clear()
    }
    setFormData(prev => ({ ...prev, signature: '' }))
  }
  
  const saveSignature = () => {
    if (signatureRef.current) {
      const signatureData = signatureRef.current.toDataURL()
      setFormData(prev => ({ ...prev, signature: signatureData }))
    }
  }
  
  // Handle step navigation with improved scrolling
  const nextStep = () => {
    const validationError = validateCurrentStep()
    if (validationError) {
      setError(validationError)
      return
    }
    
    setError(null)
    
    if (currentStep === 3) {
      handleSubmit()
      return
    }
    
    setCurrentStep(currentStep + 1)
    // Fix scrolling issue with multiple approaches
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }, 100)
  }
  
  const prevStep = () => {
    setCurrentStep(Math.max(currentStep - 1, 1))
    // Fix scrolling issue with multiple approaches
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }, 100)
  }
  
  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError(null)
  }
  
  const validateCurrentStep = (): string | null => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    
    switch (currentStep) {
      case 1: // Personal Information
        if (!formData.firstName.trim()) return 'First name is required'
        if (!formData.lastName.trim()) return 'Last name is required'
        if (!formData.email.trim()) return 'Email is required'
        if (!emailRegex.test(formData.email)) return 'Please enter a valid email address'
        if (!formData.phone.trim()) return 'Phone number is required'
        if (!formData.dateOfBirth) return 'Date of birth is required'
        if (!formData.idPassportNumber.trim()) return 'ID/Passport number is required'
        if (!formData.homeClub.trim()) return 'Home club selection is required'
        if (!formData.emergencyContactName.trim()) return 'Emergency contact name is required'
        if (!formData.emergencyContactPhone.trim()) return 'Emergency contact phone is required'
        if (!formData.password.trim()) return 'Password is required'
        if (formData.password.length < 8) return 'Password must be at least 8 characters'
        if (formData.password !== formData.confirmPassword) return 'Passwords do not match'
        if (!formData.satisfactionGuaranteeAgreed) return 'Please accept the 7-Day Satisfaction Guarantee'
        if (!formData.howDidYouHear.trim()) return 'Please tell us how you heard about us'
        
        // Parental consent validation for under 18
        if (isUnder18()) {
          if (!formData.parentGuardianFirstName.trim()) return 'Parent/Guardian first name is required'
          if (!formData.parentGuardianLastName.trim()) return 'Parent/Guardian last name is required'
          if (!formData.parentGuardianEmail.trim()) return 'Parent/Guardian email is required'
          if (!emailRegex.test(formData.parentGuardianEmail)) return 'Please enter a valid parent/guardian email'
          if (!formData.parentGuardianPhone.trim()) return 'Parent/Guardian phone is required'
          if (!formData.parentGuardianIdNumber.trim()) return 'Parent/Guardian ID number is required'
          if (!formData.parentGuardianRelationship.trim()) return 'Relationship to member is required'
        }
        
        // Partner validation for duo packages
        if (isDuoPackage()) {
          if (!formData.partnerFirstName.trim()) return 'Partner first name is required'
          if (!formData.partnerLastName.trim()) return 'Partner last name is required'
          if (!formData.partnerEmail.trim()) return 'Partner email is required'
          if (!emailRegex.test(formData.partnerEmail)) return 'Please enter a valid partner email'
          if (!formData.partnerPhone.trim()) return 'Partner phone is required'
          if (!formData.partnerDateOfBirth) return 'Partner date of birth is required'
          if (!formData.partnerPassword.trim()) return 'Partner password is required'
          if (formData.partnerPassword.length < 8) return 'Partner password must be at least 8 characters'
          if (formData.partnerPassword !== formData.partnerConfirmPassword) return 'Partner passwords do not match'
        }
        break
        
      case 2: // Sign Agreement
        if (!formData.agreeToTerms) return 'Please agree to the terms and conditions'
        if (!formData.signature.trim()) return 'Digital signature is required'
        break
        
      case 3: // Payment Details
        // For debit orders, validate bank details
        if (formData.paymentMethod === 'debit_order') {
          if (!formData.accountHolderName.trim()) return 'Account holder name is required'
          if (!formData.bankName || formData.bankName === '') return 'Please select your bank'
          if (!formData.bankBranch.trim()) return 'Branch code is required'
          if (formData.bankBranch.length !== 6) return 'Branch code must be exactly 6 digits'
          if (!formData.bankAccountNumber.trim()) return 'Account number is required'
          if (formData.bankAccountNumber.length < 6) return 'Account number must be at least 6 digits'
          if (!formData.debitDate || formData.debitDate === 0) return 'Please select your monthly debit date'
        }
        // For card payments, no validation needed - PayFast handles card collection
        
        if (!formData.billingAddress.trim()) return 'Billing address is required'
        if (!formData.billingPostalCode.trim()) return 'Postal code is required'
        break
        
      default:
        break
    }
    
    return null
  }
  
  const handleSubmit = async () => {
    const validationError = validateCurrentStep()
    if (validationError) {
      setError(validationError)
      return
    }
    
    setSubmitting(true)
    setError(null)
    
    try {
      const selectedPackage = packages.find(p => p.id === formData.packageId)
      if (!selectedPackage) throw new Error('Selected package not found')
      
      const totalAmount = selectedPackage.price + (formData.worldChampUpgrade ? 30 : 0)
      const firstBillingDate = calculateFirstBillingDate()
      
      const memberPayload = {
        ...formData,
        packageId: selectedPackage.id,
        totalAmount: totalAmount,
        firstBillingDate: firstBillingDate,
        locationData: locationData
      }
      
      console.log('Registering member...', {
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        package: selectedPackage.name,
        paymentMethod: formData.paymentMethod,
        totalAmount: totalAmount
      })
      
      // NEW FLOW: Create member immediately, THEN redirect to PayFast for payment verification
      console.log('Creating member account...', {
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        package: selectedPackage.name,
        paymentMethod: formData.paymentMethod
      })

      // Step 1: Create member account immediately (before PayFast)
      const { data: memberData, error: memberError } = await supabase.functions.invoke('register-member', {
        body: {
          ...formData,
          packageId: selectedPackage.id,
          totalAmount: totalAmount
        }
      })

      // Handle member creation errors
      if (memberError) {
        console.error('Member Creation Error:', memberError)
        throw new Error(memberError.message || 'Failed to create member account')
      }

      if (!memberData?.data?.member) {
        throw new Error('No member data received from registration')
      }

      console.log('Member created successfully:', memberData.data.member.email)

      // If debit order payment, create DoBilling payment method
      if (formData.paymentMethod === 'debit_order') {
        console.log('Creating DoBilling payment method...')
        
        try {
          const dobillingResponse = await supabase.functions.invoke('dobilling-payment-method-creator', {
            body: {
              memberId: memberData.data.member.id,
              bankName: formData.bankName,
              accountNumber: formData.bankAccountNumber,
              branchCode: formData.bankBranch,
              accountType: formData.bankAccountType,
              accountHolderName: formData.accountHolderName,
              debitDate: formData.debitDate
            }
          })

          if (dobillingResponse.error) {
            console.error('DoBilling payment method creation failed:', dobillingResponse.error)
            // Don't block registration - member already created
            setError('Member created but payment method setup encountered an issue. Please contact support.')
          } else {
            console.log('DoBilling payment method created:', dobillingResponse.data)
          }
          
          // Store member info for welcome page
          localStorage.setItem('newMemberInfo', JSON.stringify({
            email: memberData.data.member.email,
            memberNumber: memberData.data.member.member_number,
            packageName: selectedPackage.name,
            paymentMethod: 'debit_order',
            timestamp: new Date().toISOString()
          }))

          // Redirect to welcome page
          setSuccess(true)
          setTimeout(() => {
            navigate('/welcome?payment=debit_order')
          }, 2000)
          
        } catch (err) {
          console.error('DoBilling integration error:', err)
          // Don't block - member already created
          setSuccess(true)
          setTimeout(() => {
            navigate('/welcome?payment=debit_order')
          }, 2000)
        }
        
        return // Don't continue to PayFast flow
      }

      // Step 2: Generate PayFast payment form for payment verification (Card payments only)
      const { data: paymentFormData, error: paymentError } = await supabase.functions.invoke('payfast-tokenization', {
        body: {
          memberId: memberData.data.member.id,
          memberEmail: memberData.data.member.email,
          packageId: selectedPackage.id,
          packageName: selectedPackage.name,
          amount: totalAmount || '0.00',
          returnUrl: `${window.location.origin}/welcome?payment=success`,
          cancelUrl: `${window.location.origin}/welcome?payment=cancelled`
        }
      })

      // Handle PayFast form generation errors
      if (paymentError) {
        console.error('PayFast Form Error:', paymentError)
        // Member already created, so redirect to welcome with warning
        navigate('/welcome?payment=error&message=Payment setup failed, please complete later')
        return
      }

      if (!paymentFormData) {
        console.warn('No PayFast form data received, redirecting to welcome')
        navigate('/welcome?payment=pending')
        return
      }

      console.log('PayFast form created successfully')

      // Store member info for welcome page
      localStorage.setItem('newMemberInfo', JSON.stringify({
        email: memberData.data.member.email,
        memberNumber: memberData.data.member.member_number,
        packageName: selectedPackage.name,
        paymentMethodVerified: false,
        timestamp: new Date().toISOString()
      }))

      // Display the PayFast payment form in a new window/tab
      const paymentWindow = window.open('', '_blank', 'width=800,height=600')
      if (paymentWindow) {
        paymentWindow.document.write(paymentFormData)
        paymentWindow.document.close()
        
        // Navigate the underlying page to welcome page
        // This way if user closes popup, they're already on welcome page
        navigate('/welcome?payment=pending')
      } else {
        // Fallback if popup is blocked - redirect current window
        const blob = new Blob([paymentFormData], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        window.location.href = url
      }
      
    } catch (err) {
      console.error('Member registration error:', err)
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }
  
  const selectedPackage = packages.find(p => p.id === formData.packageId)
  const selectedBenefits = selectedPackage ? getPackageBenefits(selectedPackage.id) : null
  
  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg max-w-md w-full mx-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Loading...</h2>
            <p className="text-gray-600">Setting up your membership form</p>
          </div>
        </div>
      </div>
    )
  }
  
  // Success state
  if (success) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-green-600 text-5xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Registration Successful!</h2>
            <p className="text-gray-600 mb-4">
              Your membership has been created successfully. Redirecting to your welcome page...
            </p>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
            <p className="text-sm text-gray-500">
              Please wait while we redirect you to your member welcome page.
            </p>
          </div>
        </div>
      </div>
    )
  }
  
  const renderStepContent = () => {
    switch (currentStep) {
      case 1: // Personal Information
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Personal Information</h2>
              <p className="text-gray-300">Tell us about yourself</p>
            </div>
            
            {/* Selected Package Display */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">Your Selected Package</h3>
              {selectedPackage ? (
                <div className="p-4 border border-red-500 bg-red-900/20 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-white font-semibold">{selectedPackage.name}</h4>
                      <p className="text-gray-300 text-sm">{selectedPackage.description}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-red-500 font-bold text-lg">R{selectedPackage.price}</div>
                      <div className="text-gray-400 text-sm">per month</div>
                    </div>
                  </div>
                  
                  {selectedBenefits && (
                    <div className="grid grid-cols-2 gap-2 text-sm text-gray-300 mt-3">
                      {selectedBenefits.one_on_one_sessions > 0 && <div>• {selectedBenefits.one_on_one_sessions} 1-on-1 sessions</div>}
                      {selectedBenefits.two_on_one_sessions > 0 && <div>• {selectedBenefits.two_on_one_sessions} 2-on-1 sessions</div>}
                      {selectedBenefits.group_classes > 0 && <div>• {selectedBenefits.group_classes} group classes</div>}
                      {selectedBenefits.yoga_class > 0 && <div>• {selectedBenefits.yoga_class} yoga classes</div>}
                      {selectedBenefits.sparring > 0 && <div>• {selectedBenefits.sparring} sparring sessions</div>}
                      {selectedBenefits.run_club > 0 && <div>• {selectedBenefits.run_club} run club sessions</div>}
                      {selectedBenefits.open_gym > 0 && <div>• {selectedBenefits.open_gym} open gym sessions</div>}
                    </div>
                  )}
                  
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => window.history.back()}
                      className="text-red-400 hover:text-red-300 text-sm underline"
                    >
                      Change package
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 border border-gray-600 rounded-lg text-center">
                  <p className="text-gray-400">No package selected. Please go back to select a package.</p>
                </div>
              )}
            </div>
            
            {/* How did you hear about us */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">How did you hear about us? *</h3>
              <select
                value={formData.howDidYouHear}
                onChange={(e) => handleInputChange('howDidYouHear', e.target.value)}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="">Please select an option</option>
                <option value="billboard">Billboard</option>
                <option value="instagram">Instagram</option>
                <option value="gym">Joining at the Gym</option>
                <option value="flyer">Flyer</option>
                <option value="referral">Referral from friend</option>
                <option value="previous-member">Previously a member</option>
              </select>
            </div>
            
            {/* Home Club Selection */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">Select Your Home Club *</h3>
              <p className="text-gray-300 text-sm mb-4">
                Choose your preferred Fight Club SA location. You can visit any branch, but this will be your primary location for billing and communications.
              </p>
              <select
                name="homeClub"
                value={formData.homeClub}
                onChange={(e) => handleInputChange('homeClub', e.target.value)}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="">Select your home club</option>
                <option value="Bassonia">Bassonia Fight Club</option>
                <option value="Bellairs">Bellairs Fight Club</option>
                <option value="Boskruin">Boskruin Fight Club</option>
                <option value="Boxburg">Boxburg Fight Club</option>
                <option value="Bryanston">Bryanston Fight Club</option>
                <option value="Clearwater">Clearwater Fight Club</option>
                <option value="Centurion">Centurion Fight Club</option>
                <option value="Dainfern">Dainfern Fight Club</option>
                <option value="Kyalami">Kyalami Fight Club</option>
                <option value="Menlyn">Menlyn Fight Club</option>
                <option value="Morningside">Morningside Fight Club</option>
                <option value="Midrand">Midrand Fight Club</option>
                <option value="Umhlanga">Umhlanga Fight Club</option>
                <option value="Victory Park">Victory Park Fight Club</option>
              </select>
              {formData.homeClub && (
                <div className="mt-3 p-3 bg-gray-800 rounded-lg">
                  <div className="text-green-400 text-sm font-semibold">Selected: {formData.homeClub} Fight Club</div>
                  <div className="text-gray-300 text-xs mt-1">You can visit any Fight Club SA location with your membership</div>
                </div>
              )}
            </div>
            
            {/* Basic Personal Info */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">First Name *</label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  placeholder="Your first name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Last Name *</label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  placeholder="Your last name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Email Address *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  placeholder="your.email@example.com"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Phone Number *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  placeholder="083 123 4567"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Date of Birth *</label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">ID/Passport Number *</label>
                <div className="space-y-3">
                  <input
                    type="text"
                    value={formData.idPassportNumber}
                    onChange={(e) => handleInputChange('idPassportNumber', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    placeholder={formData.isPassportHolder ? "Passport number" : "ID number"}
                  />
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="isPassportHolder"
                      checked={formData.isPassportHolder}
                      onChange={(e) => handleInputChange('isPassportHolder', e.target.checked)}
                      className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                    />
                    <label htmlFor="isPassportHolder" className="text-sm text-gray-300 cursor-pointer">
                      I am a passport holder (non-SA citizen)
                    </label>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Password Creation */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">Create Your Login Password *</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    placeholder="Minimum 8 characters"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Confirm Password</label>
                  <input
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    placeholder="Confirm your password"
                  />
                </div>
              </div>
              <p className="text-gray-400 text-sm mt-2">
                This password will be used to access your member portal for booking sessions and managing your membership.
              </p>
            </div>
            
            {/* Parental Consent Fields (shown when under 18 based on DOB) */}
            {isUnder18() && (
              <div className="bg-yellow-900 border border-yellow-600 p-6 rounded-lg">
                <div className="flex items-center space-x-2 mb-4">
                  <div className="text-yellow-400">⚠</div>
                  <div className="text-yellow-200">
                    <div className="font-semibold">Parental Consent Required</div>
                    <div className="text-sm">Since you are under 18, please provide your parent or guardian's information for consent.</div>
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Parent/Guardian First Name *</label>
                    <input
                      type="text"
                      value={formData.parentGuardianFirstName}
                      onChange={(e) => handleInputChange('parentGuardianFirstName', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Parent/Guardian first name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Parent/Guardian Last Name *</label>
                    <input
                      type="text"
                      value={formData.parentGuardianLastName}
                      onChange={(e) => handleInputChange('parentGuardianLastName', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Parent/Guardian last name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Parent/Guardian Email *</label>
                    <input
                      type="email"
                      value={formData.parentGuardianEmail}
                      onChange={(e) => handleInputChange('parentGuardianEmail', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="parent@example.com"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Parent/Guardian Phone *</label>
                    <input
                      type="tel"
                      value={formData.parentGuardianPhone}
                      onChange={(e) => handleInputChange('parentGuardianPhone', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Parent/Guardian phone"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Parent/Guardian ID Number *</label>
                    <input
                      type="text"
                      value={formData.parentGuardianIdNumber}
                      onChange={(e) => handleInputChange('parentGuardianIdNumber', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Parent/Guardian ID number"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Relationship to Member *</label>
                    <select
                      value={formData.parentGuardianRelationship}
                      onChange={(e) => handleInputChange('parentGuardianRelationship', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    >
                      <option value="">Select relationship</option>
                      <option value="parent">Parent</option>
                      <option value="guardian">Legal Guardian</option>
                      <option value="grandparent">Grandparent</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
            
            {/* Partner Information for Duo Packages */}
            {isDuoPackage() && (
              <div className="bg-blue-900 border border-blue-600 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-white mb-4">Partner Information</h3>
                <p className="text-blue-200 text-sm mb-4">
                  Please provide your partner's details for the duo membership.
                </p>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Partner First Name *</label>
                    <input
                      type="text"
                      value={formData.partnerFirstName}
                      onChange={(e) => handleInputChange('partnerFirstName', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Partner's first name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Partner Last Name *</label>
                    <input
                      type="text"
                      value={formData.partnerLastName}
                      onChange={(e) => handleInputChange('partnerLastName', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Partner's last name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Partner Email *</label>
                    <input
                      type="email"
                      value={formData.partnerEmail}
                      onChange={(e) => handleInputChange('partnerEmail', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="partner@example.com"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Partner Phone *</label>
                    <input
                      type="tel"
                      value={formData.partnerPhone}
                      onChange={(e) => handleInputChange('partnerPhone', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Partner's phone number"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Partner Date of Birth *</label>
                    <input
                      type="date"
                      value={formData.partnerDateOfBirth}
                      onChange={(e) => handleInputChange('partnerDateOfBirth', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Partner Password *</label>
                    <input
                      type="password"
                      value={formData.partnerPassword}
                      onChange={(e) => handleInputChange('partnerPassword', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Minimum 8 characters"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Confirm Partner Password *</label>
                    <input
                      type="password"
                      value={formData.partnerConfirmPassword}
                      onChange={(e) => handleInputChange('partnerConfirmPassword', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      placeholder="Confirm partner's password"
                    />
                  </div>
                </div>
              </div>
            )}
            
            {/* 7-Day Satisfaction Guarantee */}
            <div className="bg-green-900 border border-green-600 p-6 rounded-lg">
              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="satisfactionGuaranteeAgreed"
                  checked={formData.satisfactionGuaranteeAgreed}
                  onChange={(e) => handleInputChange('satisfactionGuaranteeAgreed', e.target.checked)}
                  className="mt-1 w-5 h-5 text-green-600 rounded focus:ring-green-500"
                />
                <div className="flex-1">
                  <label htmlFor="satisfactionGuaranteeAgreed" className="text-white font-semibold cursor-pointer">
                    FightClub 7-Day Satisfaction Guarantee *
                  </label>
                  <p className="text-green-200 text-sm mt-1">
                    We want you to love it here. Once you've completed the joining form, you can start booking and attending classes right away. If, within the first 7 days, you feel it's not the right fit, you can cancel your membership on the app — no questions asked - no charge.
                  </p>
                </div>
              </div>
            </div>
            
            {/* Emergency Contact */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">Emergency Contact *</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Contact Name</label>
                  <input
                    type="text"
                    value={formData.emergencyContactName}
                    onChange={(e) => handleInputChange('emergencyContactName', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    placeholder="Emergency contact full name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Contact Phone</label>
                  <input
                    type="tel"
                    value={formData.emergencyContactPhone}
                    onChange={(e) => handleInputChange('emergencyContactPhone', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    placeholder="Emergency contact phone"
                  />
                </div>
              </div>
            </div>
          </div>
        )
        
      case 2: // Sign Agreement
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Membership Agreement</h2>
              <p className="text-gray-300">Review and accept the terms and conditions</p>
            </div>
            
            {/* Terms and Conditions Display */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <div className="flex items-center space-x-2 mb-4">
                <FileText className="w-5 h-5 text-red-500" />
                <h3 className="text-lg font-semibold text-white">FightClub Membership Agreement - Terms & Conditions</h3>
              </div>
              
              <div className="max-h-96 overflow-y-auto text-gray-300 text-sm space-y-3 border border-gray-600 rounded p-4 bg-gray-800">
                <div className="space-y-4">
                  <div className="text-center font-bold text-white mb-4">
                    FIGHTCLUB MEMBERSHIP AGREEMENT – TERMS & CONDITIONS
                  </div>
                  
                  <p className="text-gray-300">
                    Abbreviated short name as registered with the acquiring bank: FIGHTCLUB
                  </p>
                  
                  <p className="text-gray-300">
                    First debit of this agreement is due on the first occurrence of the selected debit order date at the end of the free joining period. Payments are monthly in advance.
                  </p>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">1. INITIAL DURATION</h4>
                    <p className="text-gray-300 mb-2">1.1 The initial duration of this Agreement shall be as per the requested package option ("initial contract duration") and will be calculated from the date of the first successful debit after the free joining period has ended.</p>
                    <p className="text-gray-300 mb-2">1.2 A month is defined as a 30-day period for which full payment has been received.</p>
                    <p className="text-gray-300 mb-2">1.3 Free months or part free months do not form part of the initial period.</p>
                    <p className="text-gray-300">1.4 Periods during which we are legally not allowed to operate do not form part of the initial period and will attract a freeze fee of not more than 50% of your monthly membership. This will be credited to future premiums.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">2. AUTOMATIC RENEWAL</h4>
                    <p className="text-gray-300 mb-2">2.1 The Agreement shall automatically continue on a month-to-month basis after the initial contract duration until cancelled. Cancellation requires a 30-day cancellation notice, which may be submitted in the final month of the initial period.</p>
                    <p className="text-gray-300 mb-2">2.2 Cancellation must be done via the Client Admin Portal on our website or via https://www.fightclubsa.co.za/contact-us/cancellation-request/.</p>
                    <p className="text-gray-300">2.3 Cancellations for the current month close on the 7th day of each month. Notice received after the 7th will be processed for the following month to align with billing cycles.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">3. JOINING FEE, MEMBERSHIP FEE AND PAYMENTS</h4>
                    <p className="text-gray-300 mb-2">3.1 The Club charges a non-refundable joining fee for all new agreements unless otherwise stipulated.</p>
                    <p className="text-gray-300 mb-2">3.2 The Membership fee is due in advance by debit order on the selected day of every month. If this day falls on a weekend or public holiday, the debit will occur on the next business day.</p>
                    <p className="text-gray-300 mb-2">3.3 Extra Private Sessions and/or Group Classes exceeding the package allocation will be charged at the contract rate selected on joining.</p>
                    <p className="text-gray-300 mb-2">3.4 The Member agrees to pay the full membership fee as long as this Agreement is in effect, regardless of attendance.</p>
                    <p className="text-gray-300 mb-2">3.5 It is the Member's responsibility to update any banking detail changes or resolve failed debit orders.</p>
                    <p className="text-gray-300 mb-2">3.6 Undisputed unpaid amounts are considered past due and may attract a 2% per month late fee at the Club's discretion.</p>
                    <p className="text-gray-300 mb-2">3.7 If the account is handed over for collection, the Member will be liable for all arrears, unpaid debit fees, legal/collection fees, and a recalculated fee if they received a discounted rate for a longer term not completed.</p>
                    <p className="text-gray-300 mb-2">3.8 Failed debit orders will automatically be resubmitted on the 5th or 25th of the month, whichever is sooner.</p>
                    <p className="text-gray-300 mb-2">3.9 A R150 fee applies for any returned debit orders.</p>
                    <p className="text-gray-300">3.10 Month-to-month memberships and joining fees are billed in advance and require 30-day cancellation notice.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">4. CLASS SESSIONS, BOOKINGS & STAFF</h4>
                    <p className="text-gray-300 mb-2">4.1 All sessions must be booked online via the website or app.</p>
                    <p className="text-gray-300 mb-2">4.2 Private sessions must also be booked in advance on the same platforms.</p>
                    <p className="text-gray-300 mb-2">4.3 Sessions must be cancelled at least 12 hours in advance if the member cannot attend.</p>
                    <p className="text-gray-300 mb-2">4.4 Sessions may be rescheduled to an available time slot. An alternate trainer may be assigned if the preferred trainer is unavailable.</p>
                    <p className="text-gray-300 mb-2">4.5 Missed sessions without cancellation will be forfeited.</p>
                    <p className="text-gray-300 mb-2">4.6 Sessions must be used in the month they are issued; unused sessions do not roll over.</p>
                    <p className="text-gray-300 mb-2">4.7 The Club reserves the right to alter class times/days based on operational needs.</p>
                    <p className="text-gray-300">4.8 Any off-site or home training by Club staff is strictly prohibited. Breaches may result in billing at the month-to-month rate and/or termination of membership with full outstanding fees due.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">5. COOLING OFF PERIOD</h4>
                    <p className="text-gray-300 mb-2">5.1 Members may cancel within 7 days of signing up. All payments will be refunded.</p>
                    <p className="text-gray-300">5.2 Promotional items must be returned unused and in original packaging. Used or unreturned items will be billed at market value.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">6. TERMINATION</h4>
                    <p className="text-gray-300 mb-2">6.1 Cancellations require 30 days' notice and must be submitted via https://www.fightclubsa.co.za/client-portal-login/.</p>
                    <p className="text-gray-300 mb-2">6.2 The Club may terminate the agreement for conduct deemed harmful to the Club, its staff, or members.</p>
                    <p className="text-gray-300 mb-2">6.3 FightClub offers 1, 6, 12, and 24-month rates. Members who cancel before completing their package term will have their membership fees recalculated based on the rate applicable to the period actually completed. This is not a penalty, but a fair adjustment, as the discounted rate is only earned upon full completion of the agreed term.</p>
                    <p className="text-gray-300 mb-2">6.4 Any free months or promotional items must be returned unused or will be billed at full value.</p>
                    <p className="text-gray-300">6.5 Cancellation notices received after the 7th of the month will be processed the following month, to align with billing cycles.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">7. USE OF FACILITIES AND RISK</h4>
                    <p className="text-gray-300 mb-2">7.1 Use of facilities is at the member's own risk. Members must follow safety instructions.</p>
                    <p className="text-gray-300 mb-2">7.2 Injury risks include but are not limited to: slipping on wet floors, being struck by weights, colliding with equipment or members, engaging in strenuous activities, incorrect equipment use.</p>
                    <p className="text-gray-300 mb-2">7.3 Injuries may result from your own actions or others.</p>
                    <p className="text-gray-300 mb-2">7.4 You acknowledge known and unknown risks exist.</p>
                    <p className="text-gray-300">7.5 By participating, you accept all such risks.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">8. WARRANTY & LIABILITY</h4>
                    <p className="text-gray-300 mb-2">8.1 You warrant you are medically fit for exercise and accept responsibility for related risks.</p>
                    <p className="text-gray-300 mb-2">8.2 Consult a physician before starting any program. Improper use of equipment can result in injury or death.</p>
                    <p className="text-gray-300 mb-2">8.3 You indemnify Fight Club SA against all claims arising from participation, including injury or death.</p>
                    <p className="text-gray-300 mb-2">8.4 Fight Club SA is not liable for indirect, special, or consequential damages.</p>
                    <p className="text-gray-300 mb-2">8.5 Maximum liability is limited to 6 months of paid membership fees preceding any claim.</p>
                    <p className="text-gray-300">8.6 Members indemnify the Club for third-party claims exceeding this limit.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">9. PRIVACY</h4>
                    <p className="text-gray-300">9.1 We will never sell or share your personal information. Your data is used solely for service delivery, membership administration, and legal compliance.</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-white mb-2">10. GOVERNING LAW & JURISDICTION</h4>
                    <p className="text-gray-300 mb-2">10.1 This agreement is governed by South African law.</p>
                    <p className="text-gray-300">10.2 Disputes may be brought before the Magistrate's Court, regardless of amount. Either party may choose to escalate to the High Court.</p>
                  </div>
                  
                  <p className="pt-4 font-semibold text-white text-center">
                    By signing below, I acknowledge that I have read, understood, and agree to be bound by these terms and conditions.
                  </p>
                  
                  <p className="text-center text-gray-400 text-xs">
                    For assistance, cancellation requests, or billing questions, please visit: https://www.fightclubsa.co.za/client-portal-login/
                  </p>
                </div>
              </div>
            </div>
            
            {/* Agreement Acceptance */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <input
                  type="checkbox"
                  id="agreeToTerms"
                  checked={formData.agreeToTerms}
                  onChange={(e) => handleInputChange('agreeToTerms', e.target.checked)}
                  className="w-5 h-5 text-red-600 rounded focus:ring-red-500"
                />
                <label htmlFor="agreeToTerms" className="text-white font-semibold cursor-pointer">
                  I have read and agree to the terms and conditions *
                </label>
              </div>
            </div>
            
            {/* Digital Signature */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">Digital Signature</h3>
              <p className="text-gray-300 text-sm mb-4">
                Please sign below to accept the membership agreement. This serves as your legal signature.
              </p>
              
              <div className="border border-gray-600 rounded-lg p-4 bg-white">
                <SignatureCanvas
                  ref={signatureRef}
                  canvasProps={{
                    width: 500,
                    height: 200,
                    className: 'signature-canvas w-full max-w-full'
                  }}
                  backgroundColor="rgb(255, 255, 255)"
                  penColor="rgb(0, 0, 0)"
                  onEnd={saveSignature}
                />
              </div>
              
              <div className="flex space-x-3 mt-4">
                <button
                  type="button"
                  onClick={clearSignature}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Clear Signature</span>
                </button>
                
                {formData.signature && (
                  <div className="flex items-center space-x-2 text-green-400">
                    <Check className="w-4 h-4" />
                    <span className="text-sm">Signature captured</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
        
      case 3: // Payment Setup
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Payment Setup</h2>
              <p className="text-gray-300">Choose your preferred payment method</p>
            </div>
            
            {/* Payment Method Selection - for commitment packages */}
            {isCommitmentPackage() && (
              <div className="bg-gradient-to-r from-blue-900 to-blue-800 p-6 rounded-lg border border-blue-600">
                <h3 className="text-lg font-semibold text-white mb-4">Payment Method</h3>
                <p className="text-blue-200 text-sm mb-4">
                  Select your preferred payment method
                </p>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => handleInputChange('paymentMethod', 'card')}
                    className={`p-4 rounded-lg border-2 transition-all ${formData.paymentMethod === 'card'
                      ? 'border-blue-400 bg-blue-800/50'
                      : 'border-blue-600 hover:border-blue-500'
                    }`}
                  >
                    <div className="text-white font-semibold mb-1">💳 Credit/Debit Card</div>
                    <div className="text-blue-200 text-sm">Pay with your card</div>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => handleInputChange('paymentMethod', 'debit_order')}
                    className={`p-4 rounded-lg border-2 transition-all ${formData.paymentMethod === 'debit_order'
                      ? 'border-blue-400 bg-blue-800/50'
                      : 'border-blue-600 hover:border-blue-500'
                    }`}
                  >
                    <div className="text-white font-semibold mb-1">🏦 Debit Order</div>
                    <div className="text-blue-200 text-sm">Direct bank debit</div>
                  </button>
                </div>
              </div>
            )}
            
            {/* Card Payment Information */}
            {formData.paymentMethod === 'card' && (
              <div className="bg-blue-900 border border-blue-600 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-white mb-4">💳 Secure Card Payment</h3>
                <p className="text-blue-200 text-sm mb-3">
                  When you click "Proceed to Payment", you'll be redirected to PayFast's secure payment page to enter your card details.
                </p>
                <div className="bg-blue-800/50 p-4 rounded-lg">
                  <ul className="text-blue-200 text-sm space-y-2">
                    <li className="flex items-start">
                      <span className="text-green-400 mr-2">✓</span>
                      <span>PCI-DSS compliant security</span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-green-400 mr-2">✓</span>
                      <span>Your card details are never stored on our servers</span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-green-400 mr-2">✓</span>
                      <span>Automatic monthly recurring payments</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}
            
            {/* Bank Details for Debit Order */}
            {isCommitmentPackage() && formData.paymentMethod === 'debit_order' && (
              <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                <h3 className="text-lg font-semibold text-white mb-4">Bank Account Details</h3>
                <p className="text-gray-300 text-sm mb-4">
                  Your bank account will be debited on day {formData.debitDate} of each month.
                </p>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Account Holder Name *
                    </label>
                    <input
                      type="text"
                      value={formData.accountHolderName}
                      onChange={(e) => handleInputChange('accountHolderName', e.target.value)}
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      placeholder="Full name as it appears on the account"
                      required
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Must match the name on your bank account
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Bank Name *
                    </label>
                    <select
                      value={formData.bankName}
                      onChange={(e) => handleInputChange('bankName', e.target.value)}
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select your bank</option>
                      <option value="ABSA">ABSA</option>
                      <option value="African Bank">African Bank</option>
                      <option value="Bank of Athens">Bank of Athens</option>
                      <option value="Bidvest Bank">Bidvest Bank</option>
                      <option value="Capitec">Capitec</option>
                      <option value="Discovery Bank">Discovery Bank</option>
                      <option value="FNB">FNB (First National Bank)</option>
                      <option value="Investec">Investec</option>
                      <option value="Nedbank">Nedbank</option>
                      <option value="Standard Bank">Standard Bank</option>
                      <option value="TymeBank">TymeBank</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Branch Code *
                      </label>
                      <input
                        type="text"
                        value={formData.bankBranch}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '').slice(0, 6)
                          handleInputChange('bankBranch', value)
                        }}
                        className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                        placeholder="123456"
                        maxLength={6}
                        required
                      />
                      <p className="text-xs text-gray-400 mt-1">6 digits</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Account Type *
                      </label>
                      <select
                        value={formData.bankAccountType}
                        onChange={(e) => handleInputChange('bankAccountType', e.target.value)}
                        className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="checking">Checking</option>
                        <option value="savings">Savings</option>
                        <option value="cheque">Cheque</option>
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Account Number *
                    </label>
                    <input
                      type="text"
                      value={formData.bankAccountNumber}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '')
                        handleInputChange('bankAccountNumber', value)
                      }}
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      placeholder="1234567890"
                      required
                    />
                    <p className="text-xs text-gray-400 mt-1">Minimum 6 digits</p>
                  </div>
                  

                  
                  <div className="bg-blue-900/30 border border-blue-600/50 p-4 rounded-lg">
                    <div className="flex items-start">
                      <Shield className="w-5 h-5 text-blue-400 mr-2 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-blue-200 text-sm font-medium mb-1">Secure Debit Order</p>
                        <ul className="text-blue-300 text-xs space-y-1">
                          <li>Your bank details are encrypted and secure</li>
                          <li>Processed via DoBilling secure payment platform</li>
                          <li>Automatic monthly billing on your selected date</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Billing Address */}
            <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">Billing Address</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    value={formData.billingAddress}
                    onChange={(e) => handleInputChange('billingAddress', e.target.value)}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                    placeholder="123 Main Street"
                  />
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      value={formData.billingCity}
                      onChange={(e) => handleInputChange('billingCity', e.target.value)}
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      placeholder="Johannesburg"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Postal Code *
                    </label>
                    <input
                      type="text"
                      value={formData.billingPostalCode}
                      onChange={(e) => handleInputChange('billingPostalCode', e.target.value)}
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      placeholder="2000"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Country *
                  </label>
                  <input
                    type="text"
                    value={formData.billingCountry}
                    onChange={(e) => handleInputChange('billingCountry', e.target.value)}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                    placeholder="South Africa"
                  />
                </div>
              </div>
            </div>
            
            {/* Debit Date Selection - Only for commitment packages */}
            {isCommitmentPackage() && (
              <div className="bg-gradient-to-r from-green-900 to-green-800 p-6 rounded-lg border border-green-600">
                <h3 className="text-lg font-semibold text-white mb-4">Choose Your Payment Date</h3>
                <p className="text-green-200 text-sm mb-4">
                  Select when you'd like to be billed each month.
                </p>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => handleInputChange('debitDate', 25)}
                    className={`p-4 rounded-lg border-2 transition-all ${formData.debitDate === 25
                      ? 'border-green-400 bg-green-800/50'
                      : 'border-green-600 hover:border-green-500'
                    }`}
                  >
                    <div className="text-white font-semibold mb-1">25th of the month</div>
                    <div className="text-green-200 text-sm">Most popular choice</div>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => handleInputChange('debitDate', 1)}
                    className={`p-4 rounded-lg border-2 transition-all ${formData.debitDate === 1
                      ? 'border-green-400 bg-green-800/50'
                      : 'border-green-600 hover:border-green-500'
                    }`}
                  >
                    <div className="text-white font-semibold mb-1">1st of the month</div>
                    <div className="text-green-200 text-sm">Start of month billing</div>
                  </button>
                </div>
                
                <div className="mt-4 p-3 bg-green-800/30 rounded-lg">
                  <div className="text-green-200 text-sm font-medium">
                    Your first payment: {new Date(calculateFirstBillingDate()).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </div>
                  <div className="text-green-300 text-xs mt-1">
                    Billing frequency: Monthly on the {formData.debitDate === 25 ? '25th' : '1st'}
                  </div>
                </div>
              </div>
            )}
            
            {/* World Champ Upgrade */}
            <div className="bg-gradient-to-r from-yellow-600 to-yellow-500 p-6 rounded-lg border border-yellow-400">
              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="worldChampUpgradePayment"
                  checked={formData.worldChampUpgrade}
                  onChange={(e) => handleInputChange('worldChampUpgrade', e.target.checked)}
                  className="mt-1 w-5 h-5 text-yellow-600 rounded focus:ring-yellow-500"
                />
                <div className="flex-1">
                  <label htmlFor="worldChampUpgradePayment" className="text-white font-bold text-lg cursor-pointer">
                    World Champ Upgrade
                  </label>
                  <div className="text-yellow-100 font-semibold mt-1">
                    +R30 adds to your membership fee
                  </div>
                  <p className="text-yellow-100 text-sm mt-2">
                    Freeze your membership for up to 60 days when you can't attend. 
                    Perfect for holidays, work trips, or busy periods.
                  </p>
                  <div className="text-yellow-100 text-sm mt-2 font-medium">
                    Includes: 60-day freeze capability + exclusive World Champ avatar
                  </div>
                </div>
              </div>
            </div>
            
            {/* Package Summary */}
            {selectedPackage && (
              <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                <h3 className="text-lg font-semibold text-white mb-4">Payment Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Package:</span>
                    <span className="text-white font-semibold">{selectedPackage.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">
                      {selectedPackage.billing_frequency === 'upfront' ? 'Total Amount:' : 'Monthly Fee:'}
                    </span>
                    <span className="text-white font-semibold">R{selectedPackage.price.toFixed(0)}</span>
                  </div>
                  {formData.worldChampUpgrade && (
                    <div className="flex justify-between">
                      <span className="text-gray-300">World Champ Upgrade:</span>
                      <span className="text-white font-semibold">+R30</span>
                    </div>
                  )}
                  {isCommitmentPackage() && (
                    <div className="flex justify-between">
                      <span className="text-gray-300">First Payment Date:</span>
                      <span className="text-white font-semibold">
                        {new Date(calculateFirstBillingDate()).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric' 
                        })}
                      </span>
                    </div>
                  )}
                  {isCommitmentPackage() && (
                    <div className="flex justify-between">
                      <span className="text-gray-300">Billing Frequency:</span>
                      <span className="text-white font-semibold">
                        Monthly on the {formData.debitDate === 25 ? '25th' : '1st'}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-gray-600 pt-2">
                    <div className="flex justify-between text-lg">
                      <span className="text-gray-300">
                        {selectedPackage.billing_frequency === 'upfront' ? 'Total Due:' : 'Monthly Total:'}
                      </span>
                      <span className="text-red-500 font-bold">
                        R{(selectedPackage.price + (formData.worldChampUpgrade ? 30 : 0)).toFixed(0)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Payment Details - HIDDEN FOR TESTING PHASE */}
            {/* Card details, bank details, and billing information hidden during testing */}
            
            {/* Payment Terms - Only show for commitment packages */}
            {isCommitmentPackage() && (
              <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                <h4 className="text-lg font-semibold text-white mb-3">Payment Schedule</h4>
                <div className="space-y-2 text-gray-300 text-sm">
                  <p>• First billing date: {new Date(calculateFirstBillingDate()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  <p>• Billing frequency: Monthly on the {formData.debitDate === 25 ? '25th' : '1st'}</p>
                </div>
              </div>
            )}
          </div>
        )
        
      default:
        return null
    }
  }
  
  const getStepTitle = (step: number): string => {
    switch (step) {
      case 1: return 'Personal Information'
      case 2: return 'Sign Agreement'
      case 3: return 'Payment Setup'
      default: return ''
    }
  }
  
  const isStepComplete = (step: number): boolean => {
    switch (step) {
      case 1: 
        const basicValid = !!(formData.firstName && formData.lastName && formData.email && formData.phone && 
                           formData.dateOfBirth && formData.idPassportNumber && formData.emergencyContactName && 
                           formData.emergencyContactPhone && formData.password && formData.confirmPassword &&
                           formData.satisfactionGuaranteeAgreed && formData.howDidYouHear)
        
        // Check parental consent if under 18
        const parentalValid = !isUnder18() || !!(formData.parentGuardianFirstName && formData.parentGuardianLastName &&
                                               formData.parentGuardianEmail && formData.parentGuardianPhone &&
                                               formData.parentGuardianIdNumber && formData.parentGuardianRelationship)
        
        // Check partner details if duo package
        const partnerValid = !isDuoPackage() || !!(formData.partnerFirstName && formData.partnerLastName &&
                                                 formData.partnerEmail && formData.partnerPhone &&
                                                 formData.partnerDateOfBirth && formData.partnerIdPassportNumber &&
                                                 formData.partnerPassword && formData.partnerConfirmPassword)
        
        return basicValid && parentalValid && partnerValid
        
      case 2: 
        return !!(formData.signature && formData.agreeToTerms)
        
      case 3: 
        let paymentValid = false
        
        if (formData.paymentMethod === 'card') {
          // For card payments, no fields required - PayFast handles everything
          paymentValid = true
        } else {
          // For debit orders, validate account holder name and bank details
          const nameValid = !!formData.cardholderName
          paymentValid = nameValid && !!(formData.bankName && formData.bankAccountNumber && formData.bankBranch)
        }
        
        const addressValid = !!(formData.billingAddress && formData.billingCity && formData.billingPostalCode)
        return paymentValid && addressValid
        
      default: 
        return false
    }
  }
  
  return (
    <div className="min-h-screen bg-black text-white" style={{ minHeight: '100vh', overflowY: 'auto' }}>
      <div className="container mx-auto px-4 py-8" style={{ minHeight: '100vh' }}>
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-red-600 mb-2">Join Fight Club SA</h1>
            <p className="text-gray-300">Complete your membership application in 3 easy steps</p>
          </div>
          
          {/* Progress Bar - Perfectly Centered Step Indicators */}
          <div className="mb-8">
            <div className="relative mb-4">
              {/* Background line */}
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-600"></div>
              
              {/* Progress line */}
              <div 
                className="absolute top-5 left-0 h-0.5 bg-green-500 transition-all duration-300"
                style={{ width: `${((currentStep - 1) / 2) * 100}%` }}
              ></div>
              
              {/* Step indicators */}
              <div className="relative flex justify-between">
                {[1, 2, 3].map(step => {
                  const isActive = step === currentStep
                  const isCompleted = step < currentStep || isStepComplete(step)
                  
                  return (
                    <div 
                      key={step} 
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 bg-black z-10 ${
                        isActive ? 'border-red-500 bg-red-500 text-white' :
                        isCompleted ? 'border-green-500 bg-green-500 text-white' :
                        'border-gray-600 text-gray-400'
                      }`}
                    >
                      {isCompleted && !isActive ? <Check className="w-5 h-5" /> : step}
                    </div>
                  )
                })}
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-sm">
              {[1, 2, 3].map(step => {
                const isActive = step === currentStep
                const isCompleted = step < currentStep || isStepComplete(step)
                
                return (
                  <div key={step} className={`text-center ${
                    isActive ? 'text-red-500 font-semibold' :
                    isCompleted ? 'text-green-500' :
                    'text-gray-400'
                  }`}>
                    {getStepTitle(step)}
                  </div>
                )
              })}
            </div>
          </div>
          
          {error && (
            <div className="bg-red-600 text-white p-4 rounded-lg mb-6 flex items-center space-x-2">
              <X className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          
          {/* Step Content */}
          <div id="signup-form" className="bg-gray-900 p-8 rounded-lg border border-gray-700 mb-8" data-form="signup">
            {renderStepContent()}
          </div>
          
          {/* Navigation Buttons */}
          <div className="flex justify-between">
            <button
              type="button"
              onClick={prevStep}
              disabled={currentStep === 1}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium ${
                currentStep === 1
                  ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-700 hover:bg-gray-600 text-white'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Previous</span>
            </button>
            
            {currentStep < 3 ? (
              <button
                type="button"
                onClick={nextStep}
                className="flex items-center space-x-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium"
              >
                <span>Next</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !formData.signature || !formData.agreeToTerms}
                className={`flex items-center space-x-2 px-8 py-3 rounded-lg font-medium ${
                  submitting || !formData.signature || !formData.agreeToTerms
                    ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>{formData.paymentMethod === 'card' ? 'Preparing Payment...' : 'Registering Member...'}</span>
                  </>
                ) : (
                  <>
                    <span>{formData.paymentMethod === 'card' ? 'Proceed to Payment' : 'Complete Registration'}</span>
                    <Check className="w-5 h-5" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Join