// Cancel Membership - PayFast Integration
// Handles both PayFast and Debit Order members

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { member_id, cancellation_date } = await req.json();

    if (!member_id || !cancellation_date) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Fetch member to check payment method
    const memberResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/members?id=eq.${member_id}&select=*`,
      {
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
          'apikey': SUPABASE_SERVICE_KEY,
        }
      }
    );

    const members = await memberResponse.json();
    if (!members || members.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Member not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const member = members[0];
    console.log(`❌ Cancelling membership for ${member.email} (Payment Method: ${member.payment_method})`);

    // PAYFAST MEMBERS: Call PayFast API to cancel subscription
    if (member.payment_method === 'payfast' && member.payfast_subscription_id) {
      // PayFast API URL (LIVE MODE - Production)
      const PAYFAST_API_URL = 'https://api.payfast.co.za';

      const payfastResponse = await fetch(
        `${PAYFAST_API_URL}/subscriptions/${member.payfast_subscription_id}/cancel`,
        {
          method: 'PUT',
          headers: {
            'merchant-id': Deno.env.get('PAYFAST_MERCHANT_ID'),
            'version': 'v1',
            'timestamp': new Date().toISOString(),
          }
        }
      );

      if (!payfastResponse.ok) {
        const errorText = await payfastResponse.text();
        console.error('❌ PayFast cancellation failed:', errorText);
        return new Response(
          JSON.stringify({ 
            error: 'PAYFAST_CANCEL_FAILED',
            message: 'Failed to cancel PayFast subscription',
            details: errorText
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('✅ PayFast subscription cancelled successfully');
    }

    // Update local database for all members
    const updateResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/members?id=eq.${member_id}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
          'apikey': SUPABASE_SERVICE_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cancellation_date,
          membership_status: 'cancelled',
          updated_at: new Date().toISOString()
        })
      }
    );

    if (!updateResponse.ok) {
      console.error('❌ Database update failed:', await updateResponse.text());
      return new Response(
        JSON.stringify({ error: 'Failed to update member status' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ Membership cancelled successfully');

    return new Response(
      JSON.stringify({ 
        success: true,
        message: member.payment_method === 'payfast' 
          ? 'Membership cancelled and PayFast subscription terminated'
          : 'Membership cancelled (Debit order - manual processing required)'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error cancelling membership:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
