Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { admin_user_id, create_if_missing = false, temporary_password } = await req.json();

        if (!admin_user_id) {
            throw new Error('admin_user_id is required');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Fetch admin user details
        const adminResponse = await fetch(`${supabaseUrl}/rest/v1/admin_users?id=eq.${admin_user_id}&select=*`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!adminResponse.ok) {
            throw new Error('Failed to fetch admin user');
        }

        const adminUsers = await adminResponse.json();
        if (!adminUsers || adminUsers.length === 0) {
            throw new Error('Admin user not found');
        }

        const adminUser = adminUsers[0];

        // Check if already linked
        if (adminUser.auth_user_id) {
            return new Response(JSON.stringify({
                data: {
                    success: false,
                    message: 'User already linked to auth',
                    auth_user_id: adminUser.auth_user_id
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        console.log(`Processing admin user: ${adminUser.email}`);

        // Try to find existing auth user by email
        const listUsersResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        if (!listUsersResponse.ok) {
            throw new Error('Failed to list auth users');
        }

        const authUsersData = await listUsersResponse.json();
        const existingAuthUser = authUsersData.users?.find((u: any) => u.email === adminUser.email);

        let authUserId: string;
        let wasCreated = false;
        let password: string | null = null;

        if (existingAuthUser) {
            // Auth user exists, just link it
            authUserId = existingAuthUser.id;
            console.log(`Found existing auth user: ${authUserId}`);

            // Update the auth user's metadata to include admin info
            const updateMetadataResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users/${authUserId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    user_metadata: {
                        role: adminUser.role,
                        first_name: adminUser.first_name,
                        last_name: adminUser.last_name,
                        is_support_agent: adminUser.is_support_agent || false,
                        location_id: adminUser.location_id || null,
                        admin_user_id: adminUser.id
                    }
                })
            });

            if (!updateMetadataResponse.ok) {
                console.error('Warning: Failed to update auth user metadata');
            }

        } else if (create_if_missing) {
            // Create new auth user
            password = temporary_password || `FightClub${Math.random().toString(36).substring(2, 10)}!`;

            const createUserResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: adminUser.email,
                    password: password,
                    email_confirm: true,
                    user_metadata: {
                        role: adminUser.role,
                        first_name: adminUser.first_name,
                        last_name: adminUser.last_name,
                        is_support_agent: adminUser.is_support_agent || false,
                        location_id: adminUser.location_id || null,
                        admin_user_id: adminUser.id,
                        force_password_reset: true
                    }
                })
            });

            if (!createUserResponse.ok) {
                const errorText = await createUserResponse.text();
                throw new Error(`Failed to create auth user: ${errorText}`);
            }

            const authUserData = await createUserResponse.json();
            authUserId = authUserData.id;
            wasCreated = true;
            console.log(`Created new auth user: ${authUserId}`);
        } else {
            throw new Error('Auth user not found and create_if_missing is false');
        }

        // Update admin_users table with auth_user_id
        const updateResponse = await fetch(`${supabaseUrl}/rest/v1/admin_users?id=eq.${admin_user_id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                auth_user_id: authUserId,
                updated_at: new Date().toISOString()
            })
        });

        if (!updateResponse.ok) {
            const errorText = await updateResponse.text();
            throw new Error(`Failed to link admin_user to auth_user: ${errorText}`);
        }

        console.log(`Successfully linked admin user: ${adminUser.email}`);

        const result: any = {
            success: true,
            admin_user_id: admin_user_id,
            auth_user_id: authUserId,
            email: adminUser.email,
            action: wasCreated ? 'created' : 'linked',
            message: wasCreated ? 
                'New auth user created and linked' : 
                'Existing auth user linked to admin account'
        };

        if (password) {
            result.temporary_password = password;
        }

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Link/migration error:', error);

        return new Response(JSON.stringify({
            error: {
                code: 'LINK_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
