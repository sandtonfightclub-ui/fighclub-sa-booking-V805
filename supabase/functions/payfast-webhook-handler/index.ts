// Inline MD5 hash function using Web Crypto API
async function md5(message: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(message)
  const hashBuffer = await crypto.subtle.digest('MD5', data).catch(() => {
    // MD5 not available in Web Crypto, use SHA-256 instead (PayFast also accepts SHA-256)
    return crypto.subtle.digest('SHA-256', data)
  })
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// Helper function for Supabase queries
async function supabaseQuery(url: string, method: string, body?: any, serviceKey?: string) {
  const headers: any = {
    'apikey': serviceKey,
    'Authorization': `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  }
  
  const options: any = { method, headers }
  if (body) options.body = JSON.stringify(body)
  
  const response = await fetch(url, options)
  const data = await response.json()
  
  if (!response.ok) {
    return { data: null, error: data }
  }
  
  return { data, error: null }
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // PayFast LIVE credentials
    const merchantId = '12682339'
    const merchantKey = 'alns2xkb12sis'
    const passphrase = 'FightClubSA7880'

    const formData = await req.formData()
    const webhookData: Record<string, string> = {}
    
    // Extract form data
    for (const [key, value] of formData.entries()) {
      webhookData[key] = value.toString()
    }

    console.log('PayFast webhook received:', webhookData)

    // Verify signature
    const signature = webhookData.signature
    delete webhookData.signature
    
    const calculatedSignature = await generatePayFastSignature(webhookData, passphrase)
    
    if (signature !== calculatedSignature) {
      console.error('Invalid PayFast signature')
      return new Response('Invalid signature', { status: 400 })
    }

    // Verify merchant credentials
    if (webhookData.merchant_id !== merchantId) {
      console.error('Invalid merchant ID')
      return new Response('Invalid merchant', { status: 400 })
    }

    // Extract payment information
    const paymentId = webhookData.m_payment_id
    const paymentStatus = webhookData.payment_status
    const amount = parseFloat(webhookData.amount_gross)
    const token = webhookData.token || null

    // Extract invoice ID from payment ID (format: inv_{invoice_id}_{timestamp})
    const invoiceId = paymentId.split('_')[1]

    if (paymentStatus === 'COMPLETE') {
      // Update invoice as paid
      const { error: updateError } = await supabaseQuery(
        `${supabaseUrl}/rest/v1/invoices?id=eq.${invoiceId}`,
        'PATCH',
        {
          status: 'paid',
          payment_date: new Date().toISOString(),
          payfast_token: token,
          payfast_payment_id: webhookData.pf_payment_id,
          updated_at: new Date().toISOString()
        },
        supabaseServiceKey
      )

      if (updateError) {
        console.error('Failed to update invoice:', updateError)
        return new Response('Database update failed', { status: 500 })
      }

      // Store token for future payments if provided
      if (token) {
        // Get member info from invoice
        const invoiceRes = await fetch(
          `${supabaseUrl}/rest/v1/invoices?select=member_id&id=eq.${invoiceId}`,
          {
            headers: {
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`
            }
          }
        )
        const invoices = await invoiceRes.json()
        
        if (invoices && invoices.length > 0) {
          const invoice = invoices[0]
          // Update member with PayFast token for future payments
          await supabaseQuery(
            `${supabaseUrl}/rest/v1/members?id=eq.${invoice.member_id}`,
            'PATCH',
            {
              payfast_token: token,
              updated_at: new Date().toISOString()
            },
            supabaseServiceKey
          )
        }
      }

      console.log(`Payment completed for invoice ${invoiceId}`)
    } else {
      // Handle failed payment - Note: increment is manual since RPC not available
      const { error: updateError } = await supabaseQuery(
        `${supabaseUrl}/rest/v1/invoices?id=eq.${invoiceId}`,
        'PATCH',
        {
          status: 'payment_failed',
          updated_at: new Date().toISOString()
        },
        supabaseServiceKey
      )

      if (updateError) {
        console.error('Failed to update failed payment:', updateError)
      }

      console.log(`Payment failed for invoice ${invoiceId}: ${paymentStatus}`)
    }

    return new Response('OK', { status: 200 })

  } catch (error) {
    console.error('PayFast webhook error:', error)
    return new Response('Internal error', { status: 500 })
  }
})

async function generatePayFastSignature(data: Record<string, string>, passphrase: string): Promise<string> {
  // Sort parameters
  const sortedParams = Object.keys(data)
    .filter(key => data[key] !== '' && data[key] !== null && data[key] !== undefined)
    .sort()
    .map(key => `${key}=${encodeURIComponent(data[key])}`)
    .join('&')

  // Add passphrase if provided
  const stringToHash = passphrase ? `${sortedParams}&passphrase=${encodeURIComponent(passphrase)}` : sortedParams

  // Generate MD5 hash
  return await md5(stringToHash)
}