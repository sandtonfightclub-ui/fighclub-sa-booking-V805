Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { invoice_id, new_status } = await req.json();
        
        if (!invoice_id || !new_status) {
            throw new Error('invoice_id and new_status are required');
        }

        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        const updateData = {
            status: new_status,
            updated_at: new Date().toISOString()
        };

        // Add paid_date if marking as paid
        if (new_status === 'paid') {
            updateData.paid_date = new Date().toISOString();
        }

        // Update invoice status
        const updateRes = await fetch(
            `${supabaseUrl}/rest/v1/invoices?id=eq.${invoice_id}`,
            {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(updateData)
            }
        );

        if (!updateRes.ok) {
            const errorText = await updateRes.text();
            console.error('Failed to update invoice:', errorText);
            throw new Error('Failed to update invoice status');
        }

        const updatedInvoice = await updateRes.json();

        return new Response(JSON.stringify({ 
            data: updatedInvoice,
            message: 'Invoice status updated successfully'
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Update Invoice Status Error:', error);
        const errorResponse = {
            error: {
                code: 'INVOICE_UPDATE_ERROR',
                message: error.message || 'Failed to update invoice status'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
