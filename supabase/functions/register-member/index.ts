interface MemberData {
  // Personal Information
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: string
  idPassportNumber: string
  isPassportHolder: boolean
  homeClub: string
  
  // Password
  password: string
  
  // Emergency Contact
  emergencyContactName: string
  emergencyContactPhone: string
  
  // Package Selection
  packageId: string
  worldChampUpgrade: boolean
  
  // Partner Information (for duo packages)
  partnerFirstName?: string
  partnerLastName?: string
  partnerEmail?: string
  partnerPhone?: string
  partnerDateOfBirth?: string
  partnerIdPassportNumber?: string
  partnerPassword?: string
  
  // Parental Consent (for under-18)
  parentGuardianFirstName?: string
  parentGuardianLastName?: string
  parentGuardianEmail?: string
  parentGuardianPhone?: string
  parentGuardianIdNumber?: string
  parentGuardianRelationship?: string
  
  // Additional Fields
  satisfactionGuaranteeAgreed: boolean
  howDidYouHear: string
  
  // Billing Information
  paymentMethod: 'card' | 'debit_order'
  debitDate?: number
  autoRenewal: boolean
  
  // Bank Details (for debit orders)
  bankName?: string
  bankAccountNumber?: string
  bankBranch?: string
  bankAccountType?: 'checking' | 'savings'
  
  // Agreement
  signature: string
  agreeToTerms: boolean
  
  // Payment Information
  cardholderName?: string
  cardNumber?: string
  expiryDate?: string
  cvv?: string
  billingAddress: string
  billingCity: string
  billingPostalCode: string
  billingCountry: string
  
  // Additional data
  totalAmount: number
  firstBillingDate?: string
  locationData?: any
}

interface PackageInfo {
  id: string
  name: string
  price: number
  billing_frequency: string
  duration_months: number
  type: string
}

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const memberData: MemberData = await req.json()

    // Validate required fields
    if (!memberData.firstName || !memberData.lastName || !memberData.email || !memberData.packageId) {
      return new Response(
        JSON.stringify({ 
          error: 'VALIDATION_ERROR', 
          message: 'Missing required fields: firstName, lastName, email, packageId' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate payment method
    if (!memberData.paymentMethod || (memberData.paymentMethod !== 'card' && memberData.paymentMethod !== 'debit_order')) {
      return new Response(
        JSON.stringify({ 
          error: 'VALIDATION_ERROR', 
          message: 'Invalid payment method. Must be "card" or "debit_order"' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Initialize Supabase client using REST API
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // Get package information FIRST (needed for both flows)
    const packageResponse = await fetch(
      `${supabaseUrl}/rest/v1/packages?id=eq.${memberData.packageId}&select=*`,
      {
        headers: {
          'apikey': supabaseServiceKey,
          'Authorization': `Bearer ${supabaseServiceKey}`,
          'Content-Type': 'application/json'
        }
      }
    )

    if (!packageResponse.ok) {
      console.error('Package fetch error:', await packageResponse.text())
      return new Response(
        JSON.stringify({ 
          error: 'PACKAGE_NOT_FOUND', 
          message: 'Selected package not found' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const packageData = await packageResponse.json()
    if (!packageData || packageData.length === 0) {
      return new Response(
        JSON.stringify({ 
          error: 'PACKAGE_NOT_FOUND', 
          message: 'Selected package not found' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const package_info = packageData[0] as PackageInfo

    // ========================================
    // PAYMENT METHOD ROUTING
    // ========================================
    
    // ROUTE 1: PayFast Card Payment - Generate redirect URL
    if (memberData.paymentMethod === 'card') {
      console.log('🔄 PayFast Card Payment Flow - Generating redirect URL')
      
      // Generate unique payment reference
      const paymentRef = `REG-${Date.now()}-${Math.floor(Math.random() * 10000)}`
      
      // Store registration data temporarily (to be used by webhook)
      // We'll use a temporary table or just pass via custom_str fields
      const registrationData = {
        firstName: memberData.firstName,
        lastName: memberData.lastName,
        email: memberData.email,
        phone: memberData.phone,
        dateOfBirth: memberData.dateOfBirth,
        idPassportNumber: memberData.idPassportNumber,
        isPassportHolder: memberData.isPassportHolder,
        homeClub: memberData.homeClub,
        password: memberData.password,
        emergencyContactName: memberData.emergencyContactName,
        emergencyContactPhone: memberData.emergencyContactPhone,
        packageId: memberData.packageId,
        worldChampUpgrade: memberData.worldChampUpgrade,
        debitDate: memberData.debitDate,
        autoRenewal: memberData.autoRenewal,
        billingAddress: memberData.billingAddress,
        billingCity: memberData.billingCity,
        billingPostalCode: memberData.billingPostalCode,
        billingCountry: memberData.billingCountry,
        satisfactionGuaranteeAgreed: memberData.satisfactionGuaranteeAgreed,
        howDidYouHear: memberData.howDidYouHear,
        signature: memberData.signature,
        agreeToTerms: memberData.agreeToTerms,
        locationData: memberData.locationData,
        // Partner data for duo packages
        partnerFirstName: memberData.partnerFirstName,
        partnerLastName: memberData.partnerLastName,
        partnerEmail: memberData.partnerEmail,
        partnerPhone: memberData.partnerPhone,
        partnerDateOfBirth: memberData.partnerDateOfBirth,
        partnerIdPassportNumber: memberData.partnerIdPassportNumber,
        partnerPassword: memberData.partnerPassword,
        // Parental consent
        parentGuardianFirstName: memberData.parentGuardianFirstName,
        parentGuardianLastName: memberData.parentGuardianLastName,
        parentGuardianEmail: memberData.parentGuardianEmail,
        parentGuardianPhone: memberData.parentGuardianPhone,
        parentGuardianIdNumber: memberData.parentGuardianIdNumber,
        parentGuardianRelationship: memberData.parentGuardianRelationship
      }
      
      // Prepare PayFast payment data for TOKENIZATION (not subscription)
      const payfastData = {
        merchant_id: Deno.env.get('PAYFAST_MERCHANT_ID'),
        merchant_key: Deno.env.get('PAYFAST_MERCHANT_KEY'),
        return_url: `${supabaseUrl.replace('.supabase.co', '.space.minimax.io')}/#/welcome`,
        cancel_url: `${supabaseUrl.replace('.supabase.co', '.space.minimax.io')}/#/join`,
        notify_url: `${supabaseUrl}/functions/v1/payfast-webhook`,
        name_first: memberData.firstName,
        name_last: memberData.lastName,
        email_address: memberData.email,
        cell_number: memberData.phone.replace(/\s+/g, ''),
        m_payment_id: paymentRef,
        amount: '0.00', // Tokenization only - no initial charge, token will be used for future ad-hoc payments
        item_name: `${package_info.name} Membership Registration`,
        item_description: `Fight Club SA - ${package_info.name}`,
        // Tokenization setting - PayFast stores card token, we charge via API later
        subscription_type: '2' // 2 = Tokenization (NOT subscription)
      }
      
      // Call generate-payfast-signature function to get signature
      const signatureResponse = await fetch(
        `${supabaseUrl}/functions/v1/generate-payfast-signature`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            returnUrl: payfastData.return_url,
            cancelUrl: payfastData.cancel_url,
            notifyUrl: payfastData.notify_url,
            amount: payfastData.amount,
            itemName: payfastData.item_name,
            itemDescription: payfastData.item_description,
            emailAddress: payfastData.email_address,
            nameFirst: payfastData.name_first,
            nameLast: payfastData.name_last,
            cellNumber: payfastData.cell_number,
            mPaymentId: payfastData.m_payment_id,
            subscriptionType: parseInt(payfastData.subscription_type)
          })
        }
      )
      
      if (!signatureResponse.ok) {
        const errorText = await signatureResponse.text()
        console.error('Signature generation failed:', errorText)
        return new Response(
          JSON.stringify({ 
            error: 'SIGNATURE_GENERATION_FAILED', 
            message: 'Failed to generate payment signature',
            details: errorText
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
      
      const signatureData = await signatureResponse.json()
      const signature = signatureData.data.signature
      
      // Build PayFast redirect URL (LIVE MODE - Production)
      // CRITICAL: Must use same parameter ORDER and encoding as signature generation
      const payfastUrl = 'https://www.payfast.co.za/eng/process'
      
      // Custom URL encoding to match signature generation (must match Python's quote_plus)
      const encodePayfastValue = (value: string): string => {
        return encodeURIComponent(value)
          .replace(/%20/g, '+')  // Spaces as +
          .replace(/%([0-9A-Fa-f]{2})/gi, (match, hex) => `%${hex.toLowerCase()}`)  // Lowercase hex to match Python
      }
      
      // CRITICAL: Use SAME parameter order as signature generation
      const PAYFAST_PARAM_ORDER = [
        'merchant_id',
        'merchant_key',
        'return_url',
        'cancel_url',
        'notify_url',
        'name_first',
        'name_last',
        'email_address',
        'cell_number',
        'm_payment_id',
        'amount',
        'item_name',
        'item_description',
        'subscription_type'
      ]
      
      // Build URL parameters in EXACT same order as signature
      const urlParams: string[] = []
      PAYFAST_PARAM_ORDER.forEach(key => {
        const value = payfastData[key as keyof typeof payfastData]
        if (value !== undefined && value !== null) {
          urlParams.push(`${key}=${encodePayfastValue(value.toString())}`);
        }
      })
      urlParams.push(`signature=${signature}`)
      
      const redirectUrl = `${payfastUrl}?${urlParams.join('&')}`
      
      console.log('✅ PayFast redirect URL generated successfully')
      
      // Store pending registration in database for webhook to complete
      const transactionInsert = await fetch(
        `${supabaseUrl}/rest/v1/payfast_transactions`,
        {
          method: 'POST',
          headers: {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify({
            payment_id: paymentRef,
            transaction_type: 'registration',
            status: 'pending',
            amount: 0, // Tokenization setup - no initial charge
            registration_data: registrationData,
            created_at: new Date().toISOString()
          })
        }
      )
      
      if (!transactionInsert.ok) {
        console.error('Failed to store registration data:', await transactionInsert.text())
        return new Response(
          JSON.stringify({ 
            error: 'REGISTRATION_STORAGE_FAILED', 
            message: 'Failed to store registration data'
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // PRIORITY 3: Immediately generate invoices for PayFast card payment
      try {
        console.log('📊 Auto-generating invoices for PayFast payment, member:', memberData.email)
        
        // First, fetch package details
        const packageResponse = await fetch(
          `${supabaseUrl}/rest/v1/packages?id=eq.${memberData.packageId}`,
          {
            headers: {
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'apikey': supabaseServiceKey
            }
          }
        )
        
        if (!packageResponse.ok) {
          throw new Error('Failed to fetch package details')
        }
        
        const packages = await packageResponse.json()
        if (!packages || packages.length === 0) {
          throw new Error('Package not found')
        }
        
        const packageInfo = packages[0]
        
        // Calculate invoice dates starting from tomorrow
        const invoiceAmount = parseFloat(packageInfo.price || 0)
        const durationMonths = packageInfo.duration_months || 1
        
        // Create invoices directly (will be linked to member via webhook later)
        const invoicesToCreate = []
        for (let i = 0; i < durationMonths; i++) {
          const invoiceDate = new Date()
          invoiceDate.setDate(invoiceDate.getDate() + 1 + i * 30) // Start tomorrow, then monthly
          
          invoicesToCreate.push({
            member_id: null, // Will be updated by webhook when member is created
            amount: invoiceAmount,
            description: `${packageInfo.name} - Month ${i + 1} of ${durationMonths}`,
            invoice_date: invoiceDate.toISOString().split('T')[0],
            due_date: invoiceDate.toISOString().split('T')[0],
            status: 'pending',
            package_id: memberData.packageId,
            payment_method_type: 'payfast',
            payment_reference: paymentRef, // Link to PayFast transaction
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
        }
        
        // Bulk insert invoices
        const invoiceResponse = await fetch(
          `${supabaseUrl}/rest/v1/invoices`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'apikey': supabaseServiceKey,
              'Content-Type': 'application/json',
              'Prefer': 'return=representation'
            },
            body: JSON.stringify(invoicesToCreate)
          }
        )
        
        if (invoiceResponse.ok) {
          const createdInvoices = await invoiceResponse.json()
          console.log(`✅ Auto-generated ${createdInvoices.length} invoices for PayFast member ${memberData.email}`)
        } else {
          const errorText = await invoiceResponse.text()
          console.error('❌ Auto invoice generation failed:', errorText)
          // Don't fail registration if invoice generation fails
        }
      } catch (invoiceError) {
        console.error('❌ Auto invoice generation error:', invoiceError)
        // Don't fail registration if invoice generation fails
      }
      
      return new Response(
        JSON.stringify({ 
          success: true,
          paymentMethod: 'payfast',
          redirectUrl: redirectUrl,
          paymentReference: paymentRef,
          message: 'Redirecting to PayFast for payment...'
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }
    
    // ROUTE 2: Debit Order - Create member immediately
    if (memberData.paymentMethod === 'debit_order') {
      
      // Create Supabase Auth user account for primary member
      console.log('Creating Auth user account for:', memberData.email)
      const authUserResponse = await fetch(
        `${supabaseUrl}/auth/v1/admin/users`,
        {
          method: 'POST',
          headers: {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: memberData.email.toLowerCase(),
            password: memberData.password,
            email_confirm: true,
            user_metadata: {
              first_name: memberData.firstName,
              last_name: memberData.lastName,
              phone: memberData.phone
            }
          })
        }
      )

      if (!authUserResponse.ok) {
        const errorText = await authUserResponse.text()
        console.error('Auth user creation error:', errorText)
        
        // Check if error is due to email already registered
        if (errorText.includes('already') || errorText.includes('registered') || authUserResponse.status === 422) {
          return new Response(
            JSON.stringify({ 
              error: 'EMAIL_ALREADY_REGISTERED', 
              message: 'This email address has already been registered. Please use a different email or contact support to recover your account.'
            }),
            { 
              status: 400, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }
        
        return new Response(
          JSON.stringify({ 
            error: 'AUTH_USER_CREATION_FAILED', 
            message: 'Failed to create user account',
            details: errorText 
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      const authUser = await authUserResponse.json()
      console.log('✅ Auth user created successfully:', authUser.id)

      // Create primary member record with ALL signup data
      console.log('🔍 DEBUG: homeClub value received:', memberData.homeClub)
      console.log('🔍 DEBUG: homeClub type:', typeof memberData.homeClub)
      
      const memberRecord = {
        user_id: authUser.id,
        first_name: memberData.firstName,
        last_name: memberData.lastName,
        email: memberData.email.toLowerCase(),
        phone: memberData.phone,
        cell_phone: memberData.phone,
        date_of_birth: memberData.dateOfBirth,
        id_passport_number: memberData.idPassportNumber,
        is_passport_holder: memberData.isPassportHolder || false,
        address: memberData.billingAddress,
        city: memberData.billingCity,
        postal_code: memberData.billingPostalCode,
        country: memberData.billingCountry,
        branch: memberData.homeClub,
        emergency_contact_name: memberData.emergencyContactName,
        emergency_contact_phone: memberData.emergencyContactPhone,
        
        
        // Package details
        package_id: memberData.packageId,
        world_champ_upgrade: memberData.worldChampUpgrade,
        chosen_debit_date: memberData.debitDate || null,
        first_billing_date: memberData.firstBillingDate || null,
        auto_renewal_type: memberData.autoRenewal ? 'monthly' : 'current',
        
        // Payment method - MUST be 'debit_order' for this flow
        payment_method: 'debit_order',
        
        // Bank details (for debit orders)
        bank_name: memberData.bankName || null,
        bank_account_number: memberData.bankAccountNumber || null,
        bank_branch: memberData.bankBranch || null,
        bank_account_type: memberData.bankAccountType || null,
        
        // Card details (cardholder name and last 4 digits only for display)
        cardholder_name: memberData.cardholderName || null,
        card_last_four: memberData.cardNumber ? memberData.cardNumber.slice(-4) : null,
        
        // Parental consent (for under-18 members)
        parent_guardian_first_name: memberData.parentGuardianFirstName || null,
        parent_guardian_last_name: memberData.parentGuardianLastName || null,
        parent_guardian_email: memberData.parentGuardianEmail || null,
        parent_guardian_phone: memberData.parentGuardianPhone || null,
        parent_guardian_id_number: memberData.parentGuardianIdNumber || null,
        parent_guardian_relationship: memberData.parentGuardianRelationship || null,
        
        // Additional preferences
        // satisfaction_guarantee_agreed: memberData.satisfactionGuaranteeAgreed || false, // Column doesn't exist
        // how_did_you_hear: memberData.howDidYouHear || null, // Column doesn't exist
        
        // Partner information (for duo packages - storing partner details in primary member record)
        partner_first_name: memberData.partnerFirstName || null,
        partner_last_name: memberData.partnerLastName || null,
        partner_email: memberData.partnerEmail || null,
        partner_phone: memberData.partnerPhone || null,
        partner_date_of_birth: memberData.partnerDateOfBirth || null,
        partner_id_passport_number: memberData.partnerIdPassportNumber || null,
        
        // Status
        status: 'active',
        membership_status: 'active',
        // join_date: new Date().toISOString(), // Column doesn't exist
        
        // Dates
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        
        // Signature - comment out as column doesn't exist
        // signature_data: memberData.signature,
        
        // Location data - comment out as columns don't exist
        // ip_address: memberData.locationData?.ip || null,
        // geo_location: memberData.locationData || null
      }

      // Insert primary member using REST API
      console.log('📝 DETAILED DEBUG: Attempting to insert member record with the following data:')
      console.log('================================')
      console.log(JSON.stringify(memberRecord, null, 2))
      console.log('================================')
      console.log('Total fields in memberRecord:', Object.keys(memberRecord).length)
      console.log('Field names:', Object.keys(memberRecord).join(', '))
      
      const memberResponse = await fetch(
        `${supabaseUrl}/rest/v1/members?select=*`,
        {
          method: 'POST',
          headers: {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(memberRecord)
        }
      )

      if (!memberResponse.ok) {
        const errorText = await memberResponse.text()
        console.error('❌ MEMBER INSERTION FAILED ❌')
        console.error('HTTP Status:', memberResponse.status)
        console.error('Status Text:', memberResponse.statusText)
        console.error('Error Response Body:', errorText)
        console.error('================================')
        
        // Try to parse error as JSON for more details
        let parsedError
        try {
          parsedError = JSON.parse(errorText)
          console.error('Parsed Error Object:', JSON.stringify(parsedError, null, 2))
          
          // Check for specific schema errors
          if (parsedError.message) {
            console.error('Error Message:', parsedError.message)
          }
          if (parsedError.hint) {
            console.error('Error Hint:', parsedError.hint)
          }
          if (parsedError.details) {
            console.error('Error Details:', parsedError.details)
          }
        } catch (e) {
          console.error('Could not parse error as JSON')
        }
        
        return new Response(
          JSON.stringify({ 
            error: 'MEMBER_CREATION_FAILED', 
            message: 'Failed to create member record - Schema mismatch detected',
            http_status: memberResponse.status,
            database_error: errorText,
            attempted_fields: Object.keys(memberRecord),
            field_count: Object.keys(memberRecord).length
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      const memberData_result = await memberResponse.json()
      if (!memberData_result || memberData_result.length === 0) {
        return new Response(
          JSON.stringify({ 
            error: 'MEMBER_CREATION_FAILED', 
            message: 'Failed to create member record' 
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      const newMember = memberData_result[0]

      let partnerMember = null

      // Create partner member if this is a duo package
      if (package_info.type === 'duo' && memberData.partnerFirstName && memberData.partnerEmail && memberData.partnerPassword) {
        console.log('Duo package detected - creating partner Auth user and member record')
        
        // Create Auth user for partner
        const partnerAuthResponse = await fetch(
          `${supabaseUrl}/auth/v1/admin/users`,
          {
            method: 'POST',
            headers: {
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              email: memberData.partnerEmail.toLowerCase(),
              password: memberData.partnerPassword,
              email_confirm: true,
              user_metadata: {
                first_name: memberData.partnerFirstName,
                last_name: memberData.partnerLastName,
                phone: memberData.partnerPhone
              }
            })
          }
        )

        if (partnerAuthResponse.ok) {
          const partnerAuthUser = await partnerAuthResponse.json()
          console.log('✅ Partner Auth user created successfully:', partnerAuthUser.id)
          
          // Create partner member record
          const partnerMemberRecord = {
            first_name: memberData.partnerFirstName,
            last_name: memberData.partnerLastName!,
            email: memberData.partnerEmail!.toLowerCase(),
            phone: memberData.partnerPhone || memberData.phone,
            cell_phone: memberData.partnerPhone || memberData.phone,
            date_of_birth: memberData.partnerDateOfBirth || null,
            id_passport_number: memberData.partnerIdPassportNumber || null,
            address: memberData.billingAddress,
            city: memberData.billingCity,
            postal_code: memberData.billingPostalCode,
            country: memberData.billingCountry,
            branch: memberData.homeClub,
            
            
            // Package details  - linked to primary member
            package_id: memberData.packageId,
            partner_of: newMember.id,
            
            // Status
            status: 'active',
            membership_status: 'active',
            // join_date: new Date().toISOString(), // Column doesn't exist
            
            // Dates
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            
            // Location data - comment out as columns don't exist
            // ip_address: memberData.locationData?.ip || null,
            // geo_location: memberData.locationData || null
          }
          
          // Insert partner member
          const partnerMemberResponse = await fetch(
            `${supabaseUrl}/rest/v1/members?select=*`,
            {
              method: 'POST',
              headers: {
                'apikey': supabaseServiceKey,
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
              },
              body: JSON.stringify(partnerMemberRecord)
            }
          )
          
          if (partnerMemberResponse.ok) {
            const partnerMemberData = await partnerMemberResponse.json()
            partnerMember = partnerMemberData[0]
            console.log('✅ Partner member record created successfully')
            
            // Generate partner member number
            const partnerNumber = `FC${year}${month}${Math.floor(1000 + Math.random() * 9000)}`
            await fetch(
              `${supabaseUrl}/rest/v1/members?id=eq.${partnerMember.id}`,
              {
                method: 'PATCH',
                headers: {
                  'apikey': supabaseServiceKey,
                  'Authorization': `Bearer ${supabaseServiceKey}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ member_id: partnerNumber })
              }
            )
            partnerMember.member_id = partnerNumber
          } else {
            console.error('❌ Partner member creation failed:', await partnerMemberResponse.text())
          }
        } else {
          console.error('❌ Partner Auth user creation failed:', await partnerAuthResponse.text())
        }
      }

      // Generate member number format: FC + year + month + random 4 digits
      const now = new Date()
      const year = now.getFullYear().toString().slice(-2)
      const month = (now.getMonth() + 1).toString().padStart(2, '0')
      const random = Math.floor(1000 + Math.random() * 9000)
      const memberNumber = `FC${year}${month}${random}`

      // Update member with generated member number using REST API
      const updateResponse = await fetch(
        `${supabaseUrl}/rest/v1/members?id=eq.${newMember.id}`,
        {
          method: 'PATCH',
          headers: {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ member_id: memberNumber })
        }
      )

      if (!updateResponse.ok) {
        console.error('Member number update error:', await updateResponse.text())
      }

      // PRIORITY 2: Create benefit allocations for new member
      try {
        console.log('🎁 Creating benefit allocations for new member:', memberNumber)
        
        // Fetch package benefits to create allocations
        const benefitsResponse = await fetch(
          `${supabaseUrl}/rest/v1/package_benefits?package_id=eq.${memberData.packageId}`,
          {
            headers: {
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'apikey': supabaseServiceKey
            }
          }
        )
        
        if (benefitsResponse.ok) {
          const packageBenefits = await benefitsResponse.json()
          console.log(`Found ${packageBenefits.length} package benefits`)
          
          // Initialize benefit allocations with zeros
          const benefitAllocations = {
            one_on_one_remaining: 0,
            two_on_one_remaining: 0,
            group_classes_remaining: 0,
            yoga_class_remaining: 0,
            sparring_remaining: 0,
            run_club_remaining: 0,
            open_gym_remaining: 0
          }
          
          // Map package benefits to allocation counts
          packageBenefits.forEach(benefit => {
            const allocationCount = benefit.allocation_count || 0
            const sessionType = benefit.session_type.toLowerCase()
            
            switch (sessionType) {
              case 'group classes':
                benefitAllocations.group_classes_remaining = allocationCount
                break
              case 'yoga':
                benefitAllocations.yoga_class_remaining = allocationCount
                break
              case 'sparring':
                benefitAllocations.sparring_remaining = allocationCount
                break
              case 'run club':
                benefitAllocations.run_club_remaining = allocationCount
                break
              case 'open gym':
                benefitAllocations.open_gym_remaining = allocationCount
                break
              case '1-on-1':
                benefitAllocations.one_on_one_remaining = allocationCount
                break
              case '2-on-1':
                benefitAllocations.two_on_one_remaining = allocationCount
                break
            }
          })
          
          // Create member benefit allocation record
          const allocationResponse = await fetch(
            `${supabaseUrl}/rest/v1/member_benefit_allocations`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                member_id: newMember.id,
                package_id: memberData.packageId,
                ...benefitAllocations,
                last_reset_date: new Date().toISOString().split('T')[0],
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
            }
          )
          
          if (allocationResponse.ok) {
            console.log('✅ Benefit allocations created successfully for member:', memberNumber)
            console.log('Allocations:', benefitAllocations)
          } else {
            const errorText = await allocationResponse.text()
            console.error('❌ Benefit allocation creation failed:', errorText)
          }
        } else {
          console.error('❌ Failed to fetch package benefits:', await benefitsResponse.text())
        }
        
      } catch (benefitError) {
        console.error('❌ Benefit allocation error:', benefitError)
        // Don't fail member registration if benefit allocation fails
      }

      // PRIORITY 3: Automatically generate invoices for new member
      try {
        console.log('📊 Auto-generating invoices for new member:', memberNumber)
        
        const invoiceResponse = await fetch(`${supabaseUrl}/functions/v1/generate-member-invoices`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ member_id: newMember.id })
        })
        
        if (invoiceResponse.ok) {
          const invoiceResult = await invoiceResponse.json()
          console.log(`✅ Auto-generated ${invoiceResult.data.invoices_created} invoices for member ${memberNumber}`)
        } else {
          const errorText = await invoiceResponse.text()
          console.error('❌ Auto invoice generation failed:', errorText)
          // Don't fail member registration if invoice generation fails
        }
        
      } catch (invoiceError) {
        console.error('❌ Auto invoice generation error:', invoiceError)
        // Don't fail member registration if invoice generation fails
      }

      // Send welcome email automatically
      try {
        const emailPayload = {
          memberData: {
            id: newMember.id,
            member_number: memberNumber,
            first_name: newMember.first_name,
            last_name: newMember.last_name,
            email: newMember.email,
            package_name: package_info.name,
            home_club: newMember.branch
          },
          partnerData: package_info.type === 'duo' && memberData.partnerFirstName ? {
            first_name: memberData.partnerFirstName,
            last_name: memberData.partnerLastName!,
            email: memberData.partnerEmail!
          } : null,
          bypassMode: true
        }
        
        console.log('📧 Triggering welcome email...', emailPayload.memberData.email)
        
        // Call the welcome email function
        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-welcome-email`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(emailPayload)
        })
        
        if (emailResponse.ok) {
          const emailResult = await emailResponse.json()
          console.log('✅ Welcome email sent successfully:', emailResult)
        } else {
          console.error('❌ Welcome email failed:', await emailResponse.text())
        }
        
      } catch (emailError) {
        console.error('❌ Welcome email error:', emailError)
        // Don't fail member registration if email fails
      }

      // Return success response
      const result = {
        success: true,
        message: 'Member registration completed successfully',
        data: {
          member: {
            id: newMember.id,
            member_number: memberNumber,
            first_name: newMember.first_name,
            last_name: newMember.last_name,
            email: newMember.email,
            package_name: package_info.name,
            status: newMember.status
          },
          partner: partnerMember ? {
            id: partnerMember.id,
            member_number: partnerMember.member_id,
            first_name: partnerMember.first_name,
            last_name: partnerMember.last_name,
            email: partnerMember.email
          } : null,
          bypass_mode: true,
          next_steps: [
            'Welcome email will be sent shortly',
            'Partner notification email will be sent (if applicable)',
            'Access your member portal at https://fightclubsa.co.za/member-portal'
          ]
        }
      }

    return new Response(
      JSON.stringify(result),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
    } // End of debit order flow

  } catch (error) {
    console.error('Member registration error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'INTERNAL_SERVER_ERROR', 
        message: 'An unexpected error occurred during registration',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
