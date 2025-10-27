// PayFast Ad-hoc Charge Edge Function
// Charges a stored card/subscription for a specific invoice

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
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { invoiceId } = await req.json();

    if (!invoiceId) {
      throw new Error('Invoice ID is required');
    }

    // Get credentials
    const PAYFAST_MERCHANT_ID = Deno.env.get('PAYFAST_MERCHANT_ID');
    const PAYFAST_MERCHANT_KEY = Deno.env.get('PAYFAST_MERCHANT_KEY');
    const PAYFAST_PASSPHRASE = Deno.env.get('PAYFAST_PASSPHRASE');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!PAYFAST_MERCHANT_ID || !PAYFAST_MERCHANT_KEY || !PAYFAST_PASSPHRASE || !SUPABASE_SERVICE_KEY) {
      throw new Error('Missing PayFast or Supabase configuration');
    }

    // Fetch invoice details
    const invoiceResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/invoices?id=eq.${invoiceId}`,
      {
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
          'apikey': SUPABASE_SERVICE_KEY
        }
      }
    );

    if (!invoiceResponse.ok) {
      throw new Error('Failed to fetch invoice');
    }

    const invoices = await invoiceResponse.json();
    if (!invoices || invoices.length === 0) {
      throw new Error('Invoice not found');
    }

    const invoice = invoices[0];

    // Fetch member details
    const memberResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/members?id=eq.${invoice.member_id}`,
      {
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
          'apikey': SUPABASE_SERVICE_KEY
        }
      }
    );

    if (!memberResponse.ok) {
      throw new Error('Failed to fetch member');
    }

    const members = await memberResponse.json();
    if (!members || members.length === 0) {
      throw new Error('Member not found');
    }

    const member = members[0];

    // Check if member has a subscription token
    if (!member.payfast_subscription_id) {
      throw new Error('Member does not have a stored card/subscription');
    }

    // Build adhoc payment data
    const adhocData: Record<string, string | number> = {
      merchant_id: PAYFAST_MERCHANT_ID,
      version: 'v1',
      timestamp: new Date().toISOString(),
      amount: parseFloat(invoice.amount).toFixed(2),
      item_name: `Invoice ${invoice.invoice_number}`,
      item_description: `Payment for invoice ${invoice.invoice_number}`,
      m_payment_id: `${member.id}:${invoice.id}`
    };

    // Generate signature for adhoc payment
    const signature = generatePayFastSignature(adhocData, PAYFAST_PASSPHRASE);

    // Call PayFast adhoc API
    const payfastApiUrl = `https://api.payfast.co.za/subscriptions/${member.payfast_subscription_id}/adhoc`;
    
    const payfastResponse = await fetch(payfastApiUrl, {
      method: 'POST',
      headers: {
        'merchant-id': PAYFAST_MERCHANT_ID,
        'version': 'v1',
        'timestamp': adhocData.timestamp.toString(),
        'signature': signature,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(adhocData)
    });

    const payfastResult = await payfastResponse.json();

    // Log transaction
    const transactionLog = {
      member_id: member.id,
      invoice_id: invoice.id,
      transaction_type: 'adhoc_payment',
      amount: parseFloat(invoice.amount),
      status: payfastResponse.ok ? 'success' : 'failed',
      payfast_subscription_id: member.payfast_subscription_id,
      payfast_response: payfastResult,
      error_message: payfastResponse.ok ? null : payfastResult.message || 'API call failed',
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

    if (!payfastResponse.ok) {
      throw new Error(payfastResult.message || 'PayFast adhoc charge failed');
    }

    // Update invoice with payment attempt
    await fetch(
      `${SUPABASE_URL}/rest/v1/invoices?id=eq.${invoiceId}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
          'apikey': SUPABASE_SERVICE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          payment_attempts: (invoice.payment_attempts || 0) + 1,
          status: 'processing'
        })
      }
    );

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Adhoc payment initiated successfully',
        data: payfastResult
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Adhoc charge error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to process adhoc charge'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});


