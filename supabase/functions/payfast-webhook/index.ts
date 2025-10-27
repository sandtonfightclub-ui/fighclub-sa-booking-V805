// PayFast Webhook Handler (ITN - Instant Transaction Notification)
// Processes real-time payment notifications from PayFast

// MD5 implementation for PayFast signatures
function md5(str: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  
  let hash = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476];
  
  const msgLen = data.length;
  const paddingLen = (56 - (msgLen + 1) % 64 + 64) % 64;
  const padded = new Uint8Array(msgLen + paddingLen + 9);
  padded.set(data);
  padded[msgLen] = 0x80;
  
  const bitLen = msgLen * 8;
  for (let i = 0; i < 8; i++) {
    padded[msgLen + paddingLen + 1 + i] = (bitLen >>> (i * 8)) & 0xFF;
  }
  
  for (let offset = 0; offset < padded.length; offset += 64) {
    hash = processChunk(padded.subarray(offset, offset + 64), hash);
  }
  
  const result: number[] = [];
  for (const h of hash) {
    result.push((h >>> 0) & 0xFF, (h >>> 8) & 0xFF, (h >>> 16) & 0xFF, (h >>> 24) & 0xFF);
  }
  
  return result.map(b => b.toString(16).padStart(2, '0')).join('');
}

function processChunk(chunk: Uint8Array, hash: number[]): number[] {
  const M = new Array(16);
  for (let i = 0; i < 16; i++) {
    M[i] = chunk[i * 4] | (chunk[i * 4 + 1] << 8) | (chunk[i * 4 + 2] << 16) | (chunk[i * 4 + 3] << 24);
  }
  
  let [A, B, C, D] = hash;
  
  const K = [
    0xD76AA478, 0xE8C7B756, 0x242070DB, 0xC1BDCEEE, 0xF57C0FAF, 0x4787C62A, 0xA8304613, 0xFD469501,
    0x698098D8, 0x8B44F7AF, 0xFFFF5BB1, 0x895CD7BE, 0x6B901122, 0xFD987193, 0xA679438E, 0x49B40821,
    0xF61E2562, 0xC040B340, 0x265E5A51, 0xE9B6C7AA, 0xD62F105D, 0x02441453, 0xD8A1E681, 0xE7D3FBC8,
    0x21E1CDE6, 0xC33707D6, 0xF4D50D87, 0x455A14ED, 0xA9E3E905, 0xFCEFA3F8, 0x676F02D9, 0x8D2A4C8A,
    0xFFFA3942, 0x8771F681, 0x6D9D6122, 0xFDE5380C, 0xA4BEEA44, 0x4BDECFA9, 0xF6BB4B60, 0xBEBFBC70,
    0x289B7EC6, 0xEAA127FA, 0xD4EF3085, 0x04881D05, 0xD9D4D039, 0xE6DB99E5, 0x1FA27CF8, 0xC4AC5665,
    0xF4292244, 0x432AFF97, 0xAB9423A7, 0xFC93A039, 0x655B59C3, 0x8F0CCC92, 0xFFEFF47D, 0x85845DD1,
    0x6FA87E4F, 0xFE2CE6E0, 0xA3014314, 0x4E0811A1, 0xF7537E82, 0xBD3AF235, 0x2AD7D2BB, 0xEB86D391
  ];
  
  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  
  for (let i = 0; i < 64; i++) {
    let F, g;
    
    if (i < 16) {
      F = (B & C) | (~B & D);
      g = i;
    } else if (i < 32) {
      F = (D & B) | (~D & C);
      g = (5 * i + 1) % 16;
    } else if (i < 48) {
      F = B ^ C ^ D;
      g = (3 * i + 5) % 16;
    } else {
      F = C ^ (B | ~D);
      g = (7 * i) % 16;
    }
    
    F = (F + A + K[i] + M[g]) >>> 0;
    A = D;
    D = C;
    C = B;
    B = (B + rotateLeft(F, S[i])) >>> 0;
  }
  
  return [
    (hash[0] + A) >>> 0,
    (hash[1] + B) >>> 0,
    (hash[2] + C) >>> 0,
    (hash[3] + D) >>> 0
  ];
}

function rotateLeft(value: number, shift: number): number {
  return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}

function generatePayFastSignature(data: Record<string, string | number>, passphrase: string): string {
  const paramString = Object.keys(data)
    .filter(key => data[key] !== null && data[key] !== undefined && data[key] !== '')
    .sort()
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
    .join('&');

  const signatureString = `${paramString}&passphrase=${encodeURIComponent(passphrase)}`;
  return md5(signatureString);
}

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    // Parse form data from PayFast
    const formData = await req.formData();
    const pfData: Record<string, string> = {};
    
    for (const [key, value] of formData.entries()) {
      pfData[key] = value.toString();
    }

    console.log('PayFast Webhook Received:', pfData);

    // Get credentials
    const PAYFAST_PASSPHRASE = Deno.env.get('PAYFAST_PASSPHRASE');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!PAYFAST_PASSPHRASE || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      throw new Error('Missing environment configuration');
    }

    // Validate signature
    const isValidSignature = validateSignature(pfData, PAYFAST_PASSPHRASE);
    if (!isValidSignature) {
      console.error('Invalid PayFast signature');
      return new Response('Invalid signature', { status: 400 });
    }

    // Extract key data
    const {
      m_payment_id: mPaymentId,
      pf_payment_id: pfPaymentId,
      payment_status: paymentStatus,
      amount_gross: amountGross,
      token: subscriptionToken,
      name_first: nameFirst,
      name_last: nameLast,
      email_address: emailAddress
    } = pfData;

    console.log('\ud83d\udd0d Processing payment:', { mPaymentId, paymentStatus, subscriptionToken });

    // Check if this is a REGISTRATION payment (format: REG-timestamp-random)
    const isRegistration = mPaymentId?.startsWith('REG-');
    
    // Check if this is a PAYMENT METHOD UPDATE (format: UPDATE-member_id-timestamp)
    const isPaymentUpdate = mPaymentId?.startsWith('UPDATE-');
    
    if (isRegistration && paymentStatus === 'COMPLETE') {
      console.log('🆕 New Registration Payment Detected');
      
      // Fetch registration data from payfast_transactions
      const registrationLookup = await fetch(
        `${SUPABASE_URL}/rest/v1/payfast_transactions?payment_id=eq.${mPaymentId}`,
        {
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'apikey': SUPABASE_SERVICE_KEY,
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (!registrationLookup.ok) {
        console.error('❌ Failed to fetch registration data:', await registrationLookup.text());
        return new Response('Registration data not found', { status: 400 });
      }
      
      const registrations = await registrationLookup.json();
      if (!registrations || registrations.length === 0) {
        console.error('❌ No registration found for payment ID:', mPaymentId);
        return new Response('Registration not found', { status: 400 });
      }
      
      const registration = registrations[0];
      const memberData = registration.registration_data;
      
      if (!memberData) {
        console.error('❌ Registration data is empty');
        return new Response('Invalid registration data', { status: 400 });
      }
      
      console.log('📄 Creating member account for:', memberData.email);
      
      // Create Auth user account
      const authUserResponse = await fetch(
        `${SUPABASE_URL}/auth/v1/admin/users`,
        {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_SERVICE_KEY,
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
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
      );
      
      if (!authUserResponse.ok) {
        const errorText = await authUserResponse.text();
        console.error('❌ Auth user creation failed:', errorText);
        
        // Update transaction as failed
        await fetch(
          `${SUPABASE_URL}/rest/v1/payfast_transactions?id=eq.${registration.id}`,
          {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
              'apikey': SUPABASE_SERVICE_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              status: 'failed',
              error_message: `Auth creation failed: ${errorText}`
            })
          }
        );
        
        return new Response('Failed to create user account', { status: 500 });
      }
      
      const authUser = await authUserResponse.json();
      console.log('✅ Auth user created:', authUser.id);
      
      // Get package information
      const packageResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/packages?id=eq.${memberData.packageId}&select=*`,
        {
          headers: {
            'apikey': SUPABASE_SERVICE_KEY,
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      const packageData = await packageResponse.json();
      const package_info = packageData[0];
      
      // Generate member number
      const now = new Date();
      const year = now.getFullYear().toString().slice(-2);
      const month = (now.getMonth() + 1).toString().padStart(2, '0');
      const random = Math.floor(1000 + Math.random() * 9000);
      const memberNumber = `FC${year}${month}${random}`;
      
      // Create member record with PayFast payment method
      const memberRecord = {
        user_id: authUser.id,
        member_id: memberNumber,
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
        auto_renewal_type: memberData.autoRenewal ? 'monthly' : 'current',
        
        // CRITICAL: PayFast payment method and subscription token
        payment_method: 'payfast',
        payfast_subscription_id: subscriptionToken,
        
        // Parental consent
        parent_guardian_first_name: memberData.parentGuardianFirstName || null,
        parent_guardian_last_name: memberData.parentGuardianLastName || null,
        parent_guardian_email: memberData.parentGuardianEmail || null,
        parent_guardian_phone: memberData.parentGuardianPhone || null,
        parent_guardian_id_number: memberData.parentGuardianIdNumber || null,
        parent_guardian_relationship: memberData.parentGuardianRelationship || null,
        
        // Additional preferences
        satisfaction_guarantee_agreed: memberData.satisfactionGuaranteeAgreed || false,
        how_did_you_hear: memberData.howDidYouHear || null,
        
        // Status
        status: 'active',
        membership_status: 'active',
        join_date: new Date().toISOString(),
        
        // Dates
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        
        // Signature
        signature_data: memberData.signature,
        
        // Location data
        ip_address: memberData.locationData?.ip || null,
        geo_location: memberData.locationData || null
      };
      
      // Insert member
      const memberResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/members?select=*`,
        {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_SERVICE_KEY,
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(memberRecord)
        }
      );
      
      if (!memberResponse.ok) {
        const errorText = await memberResponse.text();
        console.error('❌ Member creation failed:', errorText);
        
        // Update transaction as failed
        await fetch(
          `${SUPABASE_URL}/rest/v1/payfast_transactions?id=eq.${registration.id}`,
          {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
              'apikey': SUPABASE_SERVICE_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              status: 'failed',
              error_message: `Member creation failed: ${errorText}`
            })
          }
        );
        
        return new Response('Failed to create member record', { status: 500 });
      }
      
      const memberData_result = await memberResponse.json();
      const newMember = memberData_result[0];
      
      console.log('✅ Member created:', newMember.id, memberNumber);
      
      // Update transaction with member_id and mark as success
      await fetch(
        `${SUPABASE_URL}/rest/v1/payfast_transactions?id=eq.${registration.id}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'apikey': SUPABASE_SERVICE_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            member_id: newMember.id,
            status: 'success',
            payfast_subscription_id: subscriptionToken,
            payfast_response: pfData,
            updated_at: new Date().toISOString()
          })
        }
      );
      
      // Link pre-created invoices to new member
      try {
        // Find invoices by payment reference (created during registration)
        const paymentRef = mPaymentId; // This contains the registration payment reference
        const invoiceResponse = await fetch(
          `${SUPABASE_URL}/rest/v1/invoices?payment_reference=eq.${paymentRef}&member_id=is.null`,
          {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
              'apikey': SUPABASE_SERVICE_KEY,
              'Content-Type': 'application/json',
              'Prefer': 'return=representation'
            },
            body: JSON.stringify({ 
              member_id: newMember.id,
              updated_at: new Date().toISOString()
            })
          }
        );
        
        if (invoiceResponse.ok) {
          const linkedInvoices = await invoiceResponse.json();
          console.log(`✅ Linked ${linkedInvoices.length} invoices to new member ${newMember.id}`);
        } else {
          const errorText = await invoiceResponse.text();
          console.error('❌ Failed to link invoices:', errorText);
        }
      } catch (e) {
        console.error('❌ Invoice linking failed:', e);
      }
      
      // Send welcome email
      try {
        await fetch(`${SUPABASE_URL}/functions/v1/send-welcome-email`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            memberData: {
              id: newMember.id,
              member_number: memberNumber,
              first_name: newMember.first_name,
              last_name: newMember.last_name,
              email: newMember.email,
              package_name: package_info.name,
              home_club: newMember.branch
            },
            bypassMode: true
          })
        });
        console.log('✅ Welcome email sent');
      } catch (e) {
        console.error('❌ Welcome email failed:', e);
      }
      
      console.log('🎉 Registration complete for:', memberNumber);
      return new Response('Registration completed successfully', { status: 200 });
    }

    // PAYMENT METHOD UPDATE FLOW
    if (isPaymentUpdate && paymentStatus === 'COMPLETE') {
      console.log('💳 Payment Method Update Detected');
      
      // Extract member ID from UPDATE format: UPDATE-member_id-timestamp
      const memberId = mPaymentId.split('-')[1];
      
      if (!memberId) {
        console.error('❌ Invalid payment update format');
        return new Response('Invalid payment update format', { status: 400 });
      }
      
      console.log('📄 Updating payment method for member:', memberId);
      
      // Get the member's current data
      const memberResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/members?id=eq.${memberId}&select=*`,
        {
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'apikey': SUPABASE_SERVICE_KEY,
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (!memberResponse.ok) {
        console.error('❌ Failed to fetch member for payment update:', await memberResponse.text());
        return new Response('Member not found', { status: 400 });
      }
      
      const members = await memberResponse.json();
      if (!members || members.length === 0) {
        console.error('❌ Member not found for payment update:', memberId);
        return new Response('Member not found', { status: 400 });
      }
      
      const member = members[0];
      
      // Update member with PayFast payment method and new subscription token
      const updateData = {
        payfast_subscription_id: subscriptionToken,
        payment_method: 'payfast', // Migrate to PayFast
        cardholder_name: `${member.first_name} ${member.last_name}`,
        card_last_four: null, // PayFast handles card storage
        updated_at: new Date().toISOString()
      };
      
      // If member was previously on DOB, clear DOB details
      if (member.payment_method === 'debit_order') {
        updateData.bank_name = null;
        updateData.bank_account_number = null;
        updateData.bank_branch = null;
        updateData.bank_account_type = null;
        updateData.chosen_debit_date = null;
        console.log('📈 Migrating member from DOB to PayFast');
      }
      
      const updateResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/members?id=eq.${memberId}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'apikey': SUPABASE_SERVICE_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(updateData)
        }
      );
      
      if (!updateResponse.ok) {
        const errorText = await updateResponse.text();
        console.error('❌ Failed to update member payment method:', errorText);
        return new Response('Failed to update payment method', { status: 500 });
      }
      
      console.log('✅ Payment method updated successfully for member:', memberId);
      
      // Log the payment method update transaction
      const transactionLog = {
        member_id: memberId,
        invoice_id: null, // No invoice for payment updates
        transaction_type: 'payment_method_update',
        amount: 0.01, // Tokenization amount
        status: 'success',
        payment_id: pfPaymentId,
        payfast_subscription_id: subscriptionToken,
        payfast_response: {
          ...pfData,
          update_type: 'payment_method_change',
          previous_payment_method: member.payment_method
        },
        error_message: null,
        created_at: new Date().toISOString()
      };
      
      await fetch(`${SUPABASE_URL}/rest/v1/payfast_transactions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
          'apikey': SUPABASE_SERVICE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(transactionLog)
      });
      
      return new Response('Payment method update completed successfully', { status: 200 });
    }

    // EXISTING MEMBER PAYMENT FLOW
    // Parse mPaymentId to get member_id and invoice_id
    // Format: member_id:invoice_id
    const [memberId, invoiceId] = (mPaymentId || '').split(':');

    if (!memberId) {
      throw new Error('Invalid m_payment_id format');
    }

    // Log transaction
    const transactionLog = {
      member_id: memberId,
      invoice_id: invoiceId || null,
      transaction_type: subscriptionToken ? 'tokenization' : 'adhoc_payment',
      amount: parseFloat(amountGross),
      status: paymentStatus === 'COMPLETE' ? 'success' : 'failed',
      payment_id: pfPaymentId,
      payfast_subscription_id: subscriptionToken || null,
      payfast_response: pfData,
      created_at: new Date().toISOString()
    };

    // Insert transaction log
    const logResponse = await fetch(`${SUPABASE_URL}/rest/v1/payfast_transactions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'apikey': SUPABASE_SERVICE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(transactionLog)
    });

    if (!logResponse.ok) {
      console.error('Failed to log transaction:', await logResponse.text());
    }

    // Handle successful payment
    if (paymentStatus === 'COMPLETE') {
      // Update member with subscription token if provided
      if (subscriptionToken) {
        const updateMemberResponse = await fetch(
          `${SUPABASE_URL}/rest/v1/members?id=eq.${memberId}`,
          {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
              'apikey': SUPABASE_SERVICE_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              payfast_subscription_id: subscriptionToken,
              updated_at: new Date().toISOString()
            })
          }
        );

        if (!updateMemberResponse.ok) {
          console.error('Failed to update member token:', await updateMemberResponse.text());
        } else {
          console.log(`✅ Subscription token saved for member ${memberId}`);
        }
      }

      // Update invoice status if invoice_id is provided
      if (invoiceId) {
        const updateInvoiceResponse = await fetch(
          `${SUPABASE_URL}/rest/v1/invoices?id=eq.${invoiceId}`,
          {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
              'apikey': SUPABASE_SERVICE_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              status: 'paid',
              payment_date: new Date().toISOString(),
              payfast_payment_id: pfPaymentId
            })
          }
        );

        if (!updateInvoiceResponse.ok) {
          console.error('Failed to update invoice:', await updateInvoiceResponse.text());
        } else {
          console.log(`✅ Invoice ${invoiceId} marked as paid`);
        }
      }
    }

    return new Response('OK', { status: 200 });

  } catch (error) {
    console.error('Webhook processing error:', error);
    return new Response('Error processing webhook', { status: 500 });
  }
});

// Validate PayFast signature
function validateSignature(pfData: Record<string, string>, passphrase: string): boolean {
  const signature = pfData.signature;
  const dataToValidate = { ...pfData };
  delete dataToValidate.signature;

  const calculatedSignature = generatePayFastSignature(dataToValidate, passphrase);
  return calculatedSignature === signature;
}
