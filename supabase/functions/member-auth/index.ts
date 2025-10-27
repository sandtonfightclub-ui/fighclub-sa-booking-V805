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
        const { email, password } = await req.json();
        
        if (!email || !password) {
            throw new Error('Email and password are required');
        }

        // Get environment variables
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
        
        if (!serviceRoleKey || !supabaseUrl || !anonKey) {
            throw new Error('Supabase configuration missing');
        }

        console.log('Member login attempt for:', email);

        // Use Supabase Auth to verify credentials
        const authResponse = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: {
                'apikey': anonKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email.toLowerCase(),
                password: password
            })
        });

        if (!authResponse.ok) {
            const errorData = await authResponse.json();
            console.error('Auth failed:', errorData);
            throw new Error('Invalid email or password');
        }

        const authData = await authResponse.json();
        console.log('✅ Auth successful for:', email);

        // Get member details from members table
        const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?email=eq.${email.toLowerCase()}&select=*`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        if (!memberResponse.ok) {
            throw new Error('Database query failed');
        }

        const members = await memberResponse.json();
        
        if (!members || members.length === 0) {
            throw new Error('Member record not found');
        }

        const member = members[0];

        // Create session token
        const sessionData = {
            user_id: member.id,
            email: member.email,
            role: 'member',
            first_name: member.first_name,
            last_name: member.last_name,
            member_id: member.member_id,
            issued_at: new Date().toISOString(),
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
        };

        console.log('Member login successful for:', email);

        return new Response(JSON.stringify({
            data: {
                message: 'Login successful',
                user: {
                    id: member.id,
                    email: member.email,
                    first_name: member.first_name,
                    last_name: member.last_name,
                    role: 'member',
                    member_id: member.member_id
                },
                session: sessionData
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Member auth error:', error);

        const errorResponse = {
            error: {
                code: 'AUTH_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
