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
        const { invoice_id, payment_method } = await req.json();

        if (!invoice_id) {
            throw new Error('Invoice ID is required');
        }

        if (!payment_method || !['cash', 'payfast', 'debit_order'].includes(payment_method)) {
            throw new Error('Valid payment method is required (cash, payfast, or debit_order)');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Update invoice status to paid
        const updateResponse = await fetch(`${supabaseUrl}/rest/v1/invoices?id=eq.${invoice_id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                status: 'paid',
                paid_date: new Date().toISOString(),
                payment_method: payment_method
            })
        });

        if (!updateResponse.ok) {
            const errorText = await updateResponse.text();
            throw new Error(`Failed to mark invoice as paid: ${errorText}`);
        }

        const invoiceData = await updateResponse.json();

        return new Response(JSON.stringify({ data: invoiceData[0] }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Mark invoice paid error:', error);

        const errorResponse = {
            error: {
                code: 'MARK_PAID_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});