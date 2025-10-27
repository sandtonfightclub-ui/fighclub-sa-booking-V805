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

        // Fetch package change history and communication logs
        const [packageChangesRes, communicationsRes] = await Promise.all([
            fetch(
                `${supabaseUrl}/rest/v1/package_change_history?member_id=eq.${member_id}&select=*&order=change_date.desc`,
                {
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            ),
            fetch(
                `${supabaseUrl}/rest/v1/communication_logs?member_id=eq.${member_id}&select=*&order=timestamp.desc`,
                {
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            )
        ]);

        const packageChanges = packageChangesRes.ok ? await packageChangesRes.json() : [];
        const communications = communicationsRes.ok ? await communicationsRes.json() : [];

        return new Response(JSON.stringify({ 
            data: {
                package_changes: packageChanges,
                communications: communications
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Get Member History Error:', error);
        const errorResponse = {
            error: {
                code: 'HISTORY_FETCH_ERROR',
                message: error.message || 'Failed to fetch member history'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
