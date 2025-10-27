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

        const { username, branch_id, password } = await req.json();

        if (!username || !branch_id || !password) {
            throw new Error('username, branch_id, and password are required');
        }

        const email = `${username.toLowerCase().replace(/\s+/g, '')}@fightclub.local`;

        // Create auth user using Admin API
        const authResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'Content-Type': 'application/json',
                'apikey': supabaseServiceKey,
            },
            body: JSON.stringify({
                email: email,
                password: password,
                email_confirm: true,
                user_metadata: { 
                    role: 'branch_admin',
                    username: username,
                    branch_id: branch_id
                }
            })
        });

        if (!authResponse.ok) {
            const errorText = await authResponse.text();
            throw new Error(`Failed to create auth user: ${errorText}`);
        }

        const authUser = await authResponse.json();

        // Create admin_users record
        const adminUserResponse = await fetch(
            `${supabaseUrl}/rest/v1/admin_users`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify({
                    auth_user_id: authUser.id,
                    email: email,
                    password_hash: '',
                    first_name: username,
                    last_name: 'Admin',
                    role: 'branch_admin',
                    location_id: branch_id,
                    is_active: true
                })
            }
        );

        if (!adminUserResponse.ok) {
            const errorText = await adminUserResponse.text();
            throw new Error(`Failed to create admin_users record: ${errorText}`);
        }

        const adminUser = await adminUserResponse.json();

        return new Response(JSON.stringify({ 
            data: {
                auth_user: {
                    id: authUser.id,
                    email: authUser.email
                },
                admin_user: adminUser[0]
            },
            message: 'Branch admin created successfully'
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Create Branch Admin Error:', error);
        const errorResponse = {
            error: {
                code: 'BRANCH_ADMIN_CREATION_ERROR',
                message: error.message || 'Failed to create branch admin'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
