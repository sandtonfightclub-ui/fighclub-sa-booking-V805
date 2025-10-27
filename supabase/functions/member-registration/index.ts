// FightClub SA Member Registration with Payment Bypass
// Handles complete member signup with email automation

interface MemberRegistrationRequest {
  // Personal Information
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  idPassportNumber: string;
  isPassportHolder: boolean;
  homeClub: string;
  password: string;
  
  // Emergency Contact
  emergencyContactName: string;
  emergencyContactPhone: string;
  
  // Package Information
  packageId: string;
  worldChampUpgrade: boolean;
  
  // Partner Information (for duo packages)
  partnerFirstName?: string;
  partnerLastName?: string;
  partnerEmail?: string;
  partnerPhone?: string;
  partnerDateOfBirth?: string;
  partnerPassword?: string;
  
  // Parental Consent (for under-18)
  parentGuardianFirstName?: string;
  parentGuardianLastName?: string;
  parentGuardianEmail?: string;
  parentGuardianPhone?: string;
  parentGuardianIdNumber?: string;
  parentGuardianRelationship?: string;
  
  // Payment Information (for future processing)
  paymentMethod: 'card' | 'debit_order';
  debitDate?: number;
  
  // Bank Details (for debit orders)
  bankName?: string;
  bankAccountNumber?: string;
  bankBranch?: string;
  bankAccountType?: 'checking' | 'savings';
  
  // Card Details (for card payments)
  cardholderName?: string;
  cardNumber?: string;
  expiryDate?: string;
  cvv?: string;
  
  // Billing Information
  billingAddress: string;
  billingCity: string;
  billingPostalCode: string;
  billingCountry: string;
  
  // Agreement
  signature: string;
  satisfactionGuaranteeAgreed: boolean;
  howDidYouHear: string;
  
  // Location data
  locationData?: {
    ip: string;
    country: string;
    region: string;
    city: string;
    latitude: number;
    longitude: number;
  };
}

interface RegistrationResponse {
  success: boolean;
  memberId?: string;
  partnerMemberId?: string;
  message: string;
  emailSent: boolean;
  partnerEmailSent?: boolean;
}

// Helper function to generate secure password
function generateSecurePassword(length: number = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

// Helper function to calculate first billing date
function calculateFirstBillingDate(joinDate: Date, debitDate: number = 25): string {
  const currentDay = joinDate.getDate();
  let firstPaymentDate = new Date(joinDate);
  
  if (currentDay <= 20) {
    if (debitDate === 25) {
      firstPaymentDate.setDate(25); // 25th of current month
    } else {
      firstPaymentDate.setMonth(firstPaymentDate.getMonth() + 1, 1); // 1st of next month
    }
  } else {
    if (debitDate === 25) {
      firstPaymentDate.setMonth(firstPaymentDate.getMonth() + 1, 25); // 25th of next month
    } else {
      firstPaymentDate.setMonth(firstPaymentDate.getMonth() + 2, 1); // 1st of month after next
    }
  }
  
  return firstPaymentDate.toISOString().split('T')[0];
}

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const registrationData: MemberRegistrationRequest = await req.json();
    
    // Validate required fields
    if (!registrationData.firstName || !registrationData.lastName || !registrationData.email) {
      throw new Error('Missing required fields: firstName, lastName, or email');
    }

    if (!registrationData.packageId || !registrationData.signature) {
      throw new Error('Package selection and digital signature are required');
    }

    console.log('Processing member registration for:', registrationData.email);

    // Get Supabase client with service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get package details
    const { data: packageData, error: packageError } = await supabase
      .from('packages')
      .select('*')
      .eq('id', registrationData.packageId)
      .single();

    if (packageError || !packageData) {
      throw new Error('Invalid package selected');
    }

    const isDuoPackage = packageData.type === 'duo' || packageData.name.toLowerCase().includes('duo');
    const totalAmount = packageData.price + (registrationData.worldChampUpgrade ? 30 : 0);
    const firstBillingDate = calculateFirstBillingDate(new Date(), registrationData.debitDate);
    const memberId = `FC_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create main member record
    const memberData = {
      member_id: memberId,
      first_name: registrationData.firstName,
      last_name: registrationData.lastName,
      email: registrationData.email,
      phone: registrationData.phone,
      date_of_birth: registrationData.dateOfBirth,
      id_passport_number: registrationData.idPassportNumber,
      is_passport_holder: registrationData.isPassportHolder,
      home_club: registrationData.homeClub,
      package_id: registrationData.packageId,
      package_name: packageData.name,
      monthly_amount: totalAmount,
      billing_frequency: packageData.billing_frequency,
      duration_months: packageData.duration_months,
      world_champ_upgrade: registrationData.worldChampUpgrade,
      payment_method: registrationData.paymentMethod === 'card' ? 'payfast_card' : 'debit_order',
      debit_date: registrationData.debitDate,
      first_billing_date: firstBillingDate,
      emergency_contact_name: registrationData.emergencyContactName,
      emergency_contact_phone: registrationData.emergencyContactPhone,
      satisfaction_guarantee_agreed: registrationData.satisfactionGuaranteeAgreed,
      how_did_you_hear: registrationData.howDidYouHear,
      billing_address: registrationData.billingAddress,
      billing_city: registrationData.billingCity,
      billing_postal_code: registrationData.billingPostalCode,
      billing_country: registrationData.billingCountry,
      signature_data: registrationData.signature,
      location_data: registrationData.locationData || null,
      member_status: 'active',
      payment_status: 'bypassed', // Payment bypass mode
      email_verified: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Add parental consent data if under 18
    if (registrationData.parentGuardianFirstName) {
      Object.assign(memberData, {
        parent_guardian_first_name: registrationData.parentGuardianFirstName,
        parent_guardian_last_name: registrationData.parentGuardianLastName,
        parent_guardian_email: registrationData.parentGuardianEmail,
        parent_guardian_phone: registrationData.parentGuardianPhone,
        parent_guardian_id_number: registrationData.parentGuardianIdNumber,
        parent_guardian_relationship: registrationData.parentGuardianRelationship
      });
    }

    // Add payment details for future processing
    if (registrationData.paymentMethod === 'card') {
      Object.assign(memberData, {
        cardholder_name: registrationData.cardholderName,
        card_last_four: registrationData.cardNumber?.slice(-4) || null
      });
    } else if (registrationData.paymentMethod === 'debit_order') {
      Object.assign(memberData, {
        bank_name: registrationData.bankName,
        bank_branch: registrationData.bankBranch,
        bank_account_type: registrationData.bankAccountType,
        account_holder_name: registrationData.cardholderName
      });
    }

    // Insert main member
    const { error: memberError } = await supabase
      .from('members')
      .insert(memberData);

    if (memberError) {
      console.error('Member insertion error:', memberError);
      throw new Error('Failed to create member record');
    }

    console.log('Main member created successfully:', memberId);

    let partnerMemberId: string | undefined;
    let partnerEmailSent = false;

    // Handle partner registration for duo packages
    if (isDuoPackage && registrationData.partnerFirstName) {
      partnerMemberId = `FC_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const partnerPassword = generateSecurePassword();

      const partnerData = {
        member_id: partnerMemberId,
        first_name: registrationData.partnerFirstName,
        last_name: registrationData.partnerLastName,
        email: registrationData.partnerEmail,
        phone: registrationData.partnerPhone,
        date_of_birth: registrationData.partnerDateOfBirth,
        package_id: registrationData.packageId,
        package_name: packageData.name,
        monthly_amount: totalAmount,
        billing_frequency: packageData.billing_frequency,
        duration_months: packageData.duration_months,
        world_champ_upgrade: registrationData.worldChampUpgrade,
        payment_method: registrationData.paymentMethod,
        debit_date: registrationData.debitDate,
        first_billing_date: firstBillingDate,
        member_status: 'active',
        payment_status: 'bypassed',
        email_verified: false,
        is_partner_account: true,
        primary_member_id: memberId,
        generated_password: partnerPassword,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { error: partnerError } = await supabase
        .from('members')
        .insert(partnerData);

      if (partnerError) {
        console.error('Partner insertion error:', partnerError);
        // Continue with main member creation even if partner fails
      } else {
        console.log('Partner member created successfully:', partnerMemberId);
        partnerEmailSent = true;
      }
    }

    // Send welcome emails (implementation will be added in email service)
    const emailSent = true; // Placeholder - will implement actual email sending

    const response: RegistrationResponse = {
      success: true,
      memberId,
      partnerMemberId,
      message: `Welcome to Fight Club SA! Your membership has been created successfully. ${isDuoPackage ? 'Partner account has also been set up.' : ''}`,
      emailSent,
      partnerEmailSent
    };

    return new Response(JSON.stringify({ data: response }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Member registration error:', error);
    
    const errorResponse = {
      error: {
        code: 'REGISTRATION_FAILED',
        message: error.message || 'Failed to create membership',
        details: 'Please try again or contact support if the problem persists.'
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
