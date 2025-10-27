// Cron job to check for overdue payments and process automatic retries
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    console.log('Starting daily payment monitoring...')

    // Call the enhanced payment notification system to check overdue payments
    const response = await fetch(`${supabaseUrl}/functions/v1/enhanced-payment-notification-system`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'check_overdue'
      })
    })

    const result = await response.json()
    
    if (response.ok) {
      console.log('Daily payment monitoring completed successfully:', result)
      
      return new Response(JSON.stringify({
        success: true,
        message: 'Daily payment monitoring completed',
        data: result
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    } else {
      throw new Error(`Payment monitoring failed: ${JSON.stringify(result)}`)
    }

  } catch (error) {
    console.error('Daily payment monitoring error:', error)
    return new Response(JSON.stringify({
      error: {
        code: 'PAYMENT_MONITORING_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})