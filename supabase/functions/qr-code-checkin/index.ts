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

        const { qr_code_data, branch_id } = await req.json();

        if (!qr_code_data || !branch_id) {
            throw new Error('qr_code_data and branch_id are required');
        }

        // Find member by QR code
        const qrResponse = await fetch(
            `${supabaseUrl}/rest/v1/member_qr_codes?qr_code_data=eq.${encodeURIComponent(qr_code_data)}&select=*`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            }
        );

        const qrCodes = await qrResponse.json();

        if (!qrCodes || qrCodes.length === 0) {
            throw new Error('Invalid QR code');
        }

        const memberId = qrCodes[0].member_id;

        // Get member details
        const memberResponse = await fetch(
            `${supabaseUrl}/rest/v1/members?id=eq.${memberId}&select=*`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            }
        );

        const members = await memberResponse.json();

        if (!members || members.length === 0) {
            throw new Error('Member not found');
        }

        const member = members[0];

        // Validate member status
        if (member.status === 'suspended') {
            throw new Error('Member account is suspended');
        }

        if (member.status !== 'active') {
            throw new Error(`Member account is ${member.status}`);
        }

        // Record check-in
        const checkInData = {
            member_id: memberId,
            branch_id: branch_id,
            check_in_time: new Date().toISOString()
        };

        const checkInResponse = await fetch(
            `${supabaseUrl}/rest/v1/check_ins`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(checkInData)
            }
        );

        const checkIn = await checkInResponse.json();

        return new Response(JSON.stringify({ 
            data: {
                check_in: checkIn[0],
                member: {
                    id: member.id,
                    first_name: member.first_name,
                    last_name: member.last_name,
                    email: member.email,
                    status: member.status
                },
                message: 'Check-in successful'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('QR Check-in Error:', error);
        const errorResponse = {
            error: {
                code: 'CHECKIN_ERROR',
                message: error.message || 'Failed to process check-in'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
