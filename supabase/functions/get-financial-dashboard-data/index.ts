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
        const { date_range = '30' } = await req.json();
        
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        // Fetch all data concurrently using service role key
        const [membersRes, packagesRes, invoicesRes] = await Promise.all([
            fetch(`${supabaseUrl}/rest/v1/members?select=*`, {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            }),
            fetch(`${supabaseUrl}/rest/v1/membership_packages?select=*`, {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            }),
            fetch(`${supabaseUrl}/rest/v1/invoices?select=*`, {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            })
        ]);

        if (!membersRes.ok || !packagesRes.ok || !invoicesRes.ok) {
            throw new Error('Failed to fetch dashboard data');
        }

        const members = await membersRes.json();
        const packages = await packagesRes.json();
        const invoices = await invoicesRes.json();

        return new Response(JSON.stringify({ 
            data: {
                members,
                packages,
                invoices
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Financial Dashboard Error:', error);
        const errorResponse = {
            error: {
                code: 'DASHBOARD_FETCH_ERROR',
                message: error.message || 'Failed to fetch dashboard data'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
