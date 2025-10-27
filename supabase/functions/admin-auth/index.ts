const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Allow-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
};

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { email, password } = await req.json();
        
        if (!email || !password) {
            throw new Error('Email and password are required');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
        const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
        
        if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
            throw new Error('Supabase configuration missing');
        }

        console.log('Admin login attempt for:', email);

        // Check if user exists in admin_users table and is active
        const adminUserResponse = await fetch(
            `${supabaseUrl}/rest/v1/admin_users?email=eq.${encodeURIComponent(email)}&is_active=eq.true&select=*`,
            {
                headers: {
                    'apikey': serviceRoleKey,
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                }
            }
        );

        if (!adminUserResponse.ok) {
            console.error('Admin user query failed:', await adminUserResponse.text());
            throw new Error('Invalid email or password');
        }

        const adminUsers = await adminUserResponse.json();
        
        if (!Array.isArray(adminUsers) || adminUsers.length === 0) {
            console.error('Admin user not found');
            throw new Error('Invalid email or password');
        }

        const adminUser = adminUsers[0];

        // Check if this admin has a linked Supabase Auth user
        if (!adminUser.auth_user_id) {
            console.log('Admin user not migrated to Supabase Auth, will try staff login');
            throw new Error('STAFF_LOGIN_REQUIRED');
        }

        // Verify password with Supabase Auth
        const authResponse = await fetch(
            `${supabaseUrl}/auth/v1/token?grant_type=password`,
            {
                method: 'POST',
                headers: {
                    'apikey': supabaseAnonKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );

        if (!authResponse.ok) {
            const authError = await authResponse.json();
            console.error('Sign in error:', authError);
            throw new Error('Invalid email or password');
        }

        const authData = await authResponse.json();

        if (!authData.access_token) {
            console.error('No access token received');
            throw new Error('Invalid email or password');
        }

        // Sign out immediately - we only needed to verify the password
        await fetch(
            `${supabaseUrl}/auth/v1/logout`,
            {
                method: 'POST',
                headers: {
                    'apikey': supabaseAnonKey,
                    'Authorization': `Bearer ${authData.access_token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        // Update last login using service role key
        await fetch(
            `${supabaseUrl}/rest/v1/admin_users?id=eq.${adminUser.id}`,
            {
                method: 'PATCH',
                headers: {
                    'apikey': serviceRoleKey,
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify({ last_login: new Date().toISOString() })
            }
        );

        console.log('Admin credentials verified for:', email);

        // Return success - frontend will handle the actual sign in
        return new Response(JSON.stringify({
            data: {
                message: 'Admin credentials verified',
                user: {
                    id: adminUser.id,
                    email: adminUser.email,
                    first_name: adminUser.first_name,
                    last_name: adminUser.last_name,
                    role: adminUser.role,
                    location_id: adminUser.location_id
                },
                verified: true
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Admin auth error:', error);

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
