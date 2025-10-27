// Freeze/Pause Membership - PayFast Integration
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
    const { member_id, freeze_start_date, freeze_end_date } = await req.json();

    if (!member_id || !freeze_start_date || !freeze_end_date) {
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
    console.log(`🔄 Freezing membership for ${member.email} (Payment Method: ${member.payment_method})`);

    // PAYFAST MEMBERS: Call PayFast API to pause subscription
    if (member.payment_method === 'payfast' && member.payfast_subscription_id) {
      // PayFast API URL (LIVE MODE - Production)
      const PAYFAST_API_URL = 'https://api.payfast.co.za';

      const payfastResponse = await fetch(
        `${PAYFAST_API_URL}/subscriptions/${member.payfast_subscription_id}/pause`,
        {
          method: 'PUT',
          headers: {
            'merchant-id': Deno.env.get('PAYFAST_MERCHANT_ID'),
            'version': 'v1',
            'timestamp': new Date().toISOString(),
          },
          body: JSON.stringify({
            cycles: calculateFreezeMonths(freeze_start_date, freeze_end_date)
          })
        }
      );

      if (!payfastResponse.ok) {
        const errorText = await payfastResponse.text();
        console.error('❌ PayFast pause failed:', errorText);
        return new Response(
          JSON.stringify({ 
            error: 'PAYFAST_PAUSE_FAILED',
            message: 'Failed to pause PayFast subscription',
            details: errorText
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('✅ PayFast subscription paused successfully');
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
          freeze_start_date,
          freeze_end_date,
          membership_status: 'frozen',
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

    console.log('✅ Membership frozen successfully');

    return new Response(
      JSON.stringify({ 
        success: true,
        message: member.payment_method === 'payfast' 
          ? 'Membership frozen and PayFast subscription paused'
          : 'Membership frozen (Debit order - manual processing required)'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error freezing membership:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function calculateFreezeMonths(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.ceil(diffDays / 30); // Convert days to months
}
