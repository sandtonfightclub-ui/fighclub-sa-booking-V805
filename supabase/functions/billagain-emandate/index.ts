// BillAgain eMandate Integration for FightClub SA
// Complete framework ready for API credentials

interface eMandateRequest {
  memberEmail: string;
  memberName: string;
  memberId: string;
  packageName: string;
  monthlyAmount: number;
  debitDate: number; // 1 or 25
  firstPaymentDate: string; // ISO date format
  bankAccountNumber: string;
  bankBranch: string;
  bankAccountType: 'checking' | 'savings';
  memberDetails: {
    firstName: string;
    lastName: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
  };
}

interface eMandateResponse {
  success: boolean;
  mandateId?: string;
  redirectUrl?: string;
  error?: string;
}

// Calculate first payment date based on join date and selected debit date
function calculateFirstPaymentDate(joinDate: Date, debitDate: number): string {
  const currentDay = joinDate.getDate();
  
  if (currentDay < 20) {
    // Join before 20th: Current month free, first payment next month on chosen date
    if (debitDate === 25) {
      return new Date(joinDate.getFullYear(), joinDate.getMonth() + 1, 25).toISOString().split('T')[0];
    } else {
      return new Date(joinDate.getFullYear(), joinDate.getMonth() + 1, 1).toISOString().split('T')[0];
    }
  } else {
    // Join on/after 20th: Current and next month free, first payment month after next
    if (debitDate === 25) {
      return new Date(joinDate.getFullYear(), joinDate.getMonth() + 2, 25).toISOString().split('T')[0];
    } else {
      return new Date(joinDate.getFullYear(), joinDate.getMonth() + 2, 1).toISOString().split('T')[0];
    }
  }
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
    const requestData: eMandateRequest = await req.json();
    
    // Validate required fields
    if (!requestData.memberEmail || !requestData.memberName || !requestData.monthlyAmount) {
      throw new Error('Missing required fields: memberEmail, memberName, or monthlyAmount');
    }

    if (![1, 25].includes(requestData.debitDate)) {
      throw new Error('Invalid debit date. Must be 1 or 25.');
    }

    // Get BillAgain API credentials from environment
    const apiKey = Deno.env.get('BILLAGAIN_API_KEY');
    const baseUrl = Deno.env.get('BILLAGAIN_BASE_URL') || 'https://api.billagain.com';
    const clientId = Deno.env.get('BILLAGAIN_CLIENT_ID');

    if (!apiKey || !clientId) {
      // Return graceful error when credentials are not yet configured
      console.log('BillAgain credentials not configured, returning friendly error')
      return new Response(JSON.stringify({
        data: null,
        error: {
          code: 'CREDENTIALS_NOT_CONFIGURED',
          message: 'Debit order payments are currently being set up. Please use card payment or contact support.',
          details: 'This payment method is currently being configured.'
        }
      }), {
        status: 200, // Return 200 with error payload for easier frontend handling
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Prepare eMandate payload according to BillAgain API specification
    const eMandatePayload = {
      client_id: clientId,
      collection_method: 'bank_account',
      debit_ActionDay: requestData.debitDate,
      debit_StartDate: requestData.firstPaymentDate,
      debit_Amount: requestData.monthlyAmount,
      debit_Frequency: 'monthly',
      member_Details: {
        email: requestData.memberEmail,
        name: requestData.memberName,
        phone: requestData.memberDetails.phone,
        address: {
          street: requestData.memberDetails.address,
          city: requestData.memberDetails.city,
          postal_code: requestData.memberDetails.postalCode
        }
      },
      mandate_Description: `FightClub SA Monthly Membership - ${requestData.packageName}`,
      reference_Number: requestData.memberId,
      return_Url: `${Deno.env.get('SUPABASE_URL')}/billagain/success`,
      cancel_Url: `${Deno.env.get('SUPABASE_URL')}/billagain/cancel`,
      notify_Url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/billagain-webhook`
    };

    console.log('Creating BillAgain eMandate:', eMandatePayload);

    // Call BillAgain API to create eMandate
    const response = await fetch(`${baseUrl}/v1/emandate/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-Client-ID': clientId
      },
      body: JSON.stringify(eMandatePayload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('BillAgain API error:', errorText);
      throw new Error(`BillAgain API error: ${response.status} ${errorText}`);
    }

    const eMandateData = await response.json();
    
    // Return successful response with mandate details
    const result: eMandateResponse = {
      success: true,
      mandateId: eMandateData.mandate_id,
      redirectUrl: eMandateData.redirect_url
    };

    return new Response(JSON.stringify({ data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('BillAgain eMandate creation error:', error);
    
    const errorResponse = {
      error: {
        code: 'EMANDATE_CREATION_FAILED',
        message: error.message || 'Failed to create eMandate',
        details: 'Please try again or contact support if the problem persists.'
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Export helper function for use in other edge functions
export { calculateFirstPaymentDate };