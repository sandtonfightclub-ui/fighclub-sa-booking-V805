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
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        const { member_id, session_id, session_type } = await req.json();

        if (!member_id || !session_id) {
            throw new Error('member_id and session_id are required');
        }

        // Get member's active package
        const memberResp = await fetch(
            `${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=*`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey
                }
            }
        );
        const members = await memberResp.json();
        if (!members || members.length === 0) {
            throw new Error('Member not found');
        }
        const member = members[0];

        if (!member.current_package_id) {
            throw new Error('Member has no active package');
        }

        // Get package benefits
        const benefitsResp = await fetch(
            `${supabaseUrl}/rest/v1/package_benefits?package_id=eq.${member.current_package_id}`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey
                }
            }
        );
        const benefits = await benefitsResp.json();
        if (!benefits || benefits.length === 0) {
            throw new Error('No package benefits found');
        }
        const benefit = benefits[0];

        // Get current month's usage
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();

        const usageResp = await fetch(
            `${supabaseUrl}/rest/v1/bookings?member_id=eq.${member_id}&created_at=gte.${monthStart}&created_at=lte.${monthEnd}&select=*`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey
                }
            }
        );
        const bookings = await usageResp.json();
        const currentUsage = Array.isArray(bookings) ? bookings.length : 0;

        // Check limits based on session type
        let allowed = false;
        let limit = 0;
        let message = '';

        if (session_type === 'group_boxfit' || session_type === 'group_class') {
            // Check unlimited or group_classes limit
            if (benefit.group_classes === 999) {
                allowed = true;
                message = 'Unlimited group classes';
            } else {
                limit = benefit.group_classes || 0;
                allowed = currentUsage < limit;
                message = allowed ? `${currentUsage + 1}/${limit} group classes used` : `Limit exceeded: ${limit} group classes per month`;
            }
        } else if (session_type === 'group_yoga') {
            limit = benefit.yoga_class || 0;
            allowed = currentUsage < limit;
            message = allowed ? `${currentUsage + 1}/${limit} yoga sessions used` : `Limit exceeded: ${limit} yoga sessions per month`;
        } else if (session_type === 'group_sparring') {
            limit = benefit.sparring || 0;
            allowed = currentUsage < limit;
            message = allowed ? `${currentUsage + 1}/${limit} sparring sessions used` : `Limit exceeded: ${limit} sparring sessions per month`;
        } else if (session_type === 'group_run_club') {
            limit = benefit.run_club || 0;
            allowed = currentUsage < limit;
            message = allowed ? `${currentUsage + 1}/${limit} run club sessions used` : `Limit exceeded: ${limit} run club sessions per month`;
        } else if (session_type === 'private_session') {
            limit = benefit.one_on_one_sessions || 0;
            allowed = currentUsage < limit;
            message = allowed ? `${currentUsage + 1}/${limit} PT sessions used` : `Limit exceeded: ${limit} PT sessions per month`;
        } else if (session_type === 'open_gym') {
            if (benefit.open_gym === 999) {
                allowed = true;
                message = 'Unlimited open gym access';
            } else {
                limit = benefit.open_gym || 0;
                allowed = currentUsage < limit;
                message = allowed ? `${currentUsage + 1}/${limit} open gym sessions used` : `Limit exceeded: ${limit} open gym sessions per month`;
            }
        }

        return new Response(JSON.stringify({ 
            data: {
                allowed,
                message,
                current_usage: currentUsage,
                limit: limit === 999 ? 'unlimited' : limit,
                session_type
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Booking Validation Error:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'VALIDATION_ERROR',
                message: error.message
            }
        }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
