// BillAgain Webhook Handler for FightClub SA
// Processes eMandate status updates and payment notifications

interface WebhookPayload {
  event_type: 'mandate_approved' | 'mandate_declined' | 'payment_success' | 'payment_failed';
  mandate_id: string;
  member_reference: string;
  amount?: number;
  status: string;
  transaction_id?: string;
  failure_reason?: string;
  timestamp: string;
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
    const webhookData: WebhookPayload = await req.json();
    
    console.log('BillAgain webhook received:', webhookData);

    // Verify webhook signature (when credentials are available)
    const apiKey = Deno.env.get('BILLAGAIN_API_KEY');
    if (!apiKey) {
      console.log('BillAgain webhook received but API key not configured');
      return new Response('OK', { status: 200 });
    }

    // Get signature from headers
    const signature = req.headers.get('X-BillAgain-Signature');
    if (!signature) {
      throw new Error('Missing webhook signature');
    }

    // Verify signature (implementation depends on BillAgain's signing method)
    // This is a placeholder for actual signature verification
    const isValidSignature = true; // TODO: Implement actual signature verification
    
    if (!isValidSignature) {
      throw new Error('Invalid webhook signature');
    }

    // Process different event types
    switch (webhookData.event_type) {
      case 'mandate_approved':
        await handleMandateApproved(webhookData);
        break;
      case 'mandate_declined':
        await handleMandateDeclined(webhookData);
        break;
      case 'payment_success':
        await handlePaymentSuccess(webhookData);
        break;
      case 'payment_failed':
        await handlePaymentFailed(webhookData);
        break;
      default:
        console.log('Unknown webhook event type:', webhookData.event_type);
    }

    return new Response('OK', { 
      status: 200,
      headers: corsHeaders
    });

  } catch (error) {
    console.error('BillAgain webhook processing error:', error);
    
    return new Response('Error processing webhook', {
      status: 500,
      headers: corsHeaders
    });
  }
});

async function handleMandateApproved(data: WebhookPayload) {
  console.log('Processing mandate approval:', data.mandate_id);
  
  // TODO: Update member status in database
  // TODO: Send confirmation email
  // TODO: Activate membership
}

async function handleMandateDeclined(data: WebhookPayload) {
  console.log('Processing mandate decline:', data.mandate_id);
  
  // TODO: Update member status in database
  // TODO: Send notification to member
  // TODO: Trigger alternative payment flow
}

async function handlePaymentSuccess(data: WebhookPayload) {
  console.log('Processing successful payment:', data.transaction_id);
  
  // TODO: Update payment records
  // TODO: Extend membership period
  // TODO: Send payment confirmation
}

async function handlePaymentFailed(data: WebhookPayload) {
  console.log('Processing failed payment:', data.transaction_id);
  
  // TODO: Update payment records
  // TODO: Send payment failure notification
  // TODO: Trigger retry logic
}