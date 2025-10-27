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

        console.log('Fetching member details for ID:', member_id);

        // Fetch member details using service role key to bypass RLS
        const memberResponse = await fetch(
            `${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=*`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (!memberResponse.ok) {
            const errorText = await memberResponse.text();
            console.error('Failed to fetch member:', errorText);
            throw new Error('Failed to fetch member from database');
        }

        const members = await memberResponse.json();
        
        if (!members || members.length === 0) {
            throw new Error('Member not found');
        }

        const member = members[0];

        // Fetch associated package details if available
        let packageDetails = null;
        if (member.package_id) {
            const packageResponse = await fetch(
                `${supabaseUrl}/rest/v1/packages?id=eq.${member.package_id}&select=*`,
                {
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (packageResponse.ok) {
                const packages = await packageResponse.json();
                if (packages && packages.length > 0) {
                    packageDetails = packages[0];
                }
            }
        }

        // Fetch recent invoices for the member
        const invoicesResponse = await fetch(
            `${supabaseUrl}/rest/v1/invoices?member_id=eq.${member_id}&select=*&order=created_at.desc&limit=10`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            }
        );

        let invoices = [];
        if (invoicesResponse.ok) {
            invoices = await invoicesResponse.json();
        }

        const result = {
            ...member,
            packages: packageDetails, // Frontend expects 'packages' not 'package'
            recent_invoices: invoices
        };

        console.log('Successfully fetched member details');

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Get Member Details Error:', error);
        const errorResponse = {
            error: {
                code: 'MEMBER_FETCH_ERROR',
                message: error.message || 'Failed to fetch member details'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
