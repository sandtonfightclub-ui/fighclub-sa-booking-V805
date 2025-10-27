Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { member_id } = await req.json();
        
        if (!member_id) {
            throw new Error('member_id is required');
        }

        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        // Fetch invoices for the member
        const invoicesRes = await fetch(
            `${supabaseUrl}/rest/v1/invoices?member_id=eq.${member_id}&select=*&order=created_at.desc`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (!invoicesRes.ok) {
            throw new Error('Failed to fetch member invoices');
        }

        const invoices = await invoicesRes.json();

        return new Response(JSON.stringify({ data: invoices }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Get Member Invoices Error:', error);
        const errorResponse = {
            error: {
                code: 'INVOICES_FETCH_ERROR',
                message: error.message || 'Failed to fetch member invoices'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
