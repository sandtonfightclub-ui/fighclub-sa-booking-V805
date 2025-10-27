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
        const { admin_user_id, temporary_password } = await req.json();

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

        // Check if already migrated
        if (adminUser.auth_user_id) {
            return new Response(JSON.stringify({
                data: {
                    success: false,
                    message: 'User already migrated',
                    auth_user_id: adminUser.auth_user_id
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Generate temporary password if not provided
        const password = temporary_password || `FightClub${Math.random().toString(36).substring(2, 10)}!`;

        console.log(`Migrating admin user: ${adminUser.email}`);

        // Create Supabase Auth user using Admin API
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
                email_confirm: true, // Auto-confirm email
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
            console.error('Failed to create auth user:', errorText);
            throw new Error(`Failed to create auth user: ${errorText}`);
        }

        const authUserData = await createUserResponse.json();
        const authUserId = authUserData.id;

        console.log(`Created auth user: ${authUserId}`);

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
            console.error('Failed to update admin_users:', errorText);
            
            // Try to delete the auth user we just created
            await fetch(`${supabaseUrl}/auth/v1/admin/users/${authUserId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            });
            
            throw new Error(`Failed to link admin_user to auth_user: ${errorText}`);
        }

        const updatedAdmin = await updateResponse.json();

        console.log(`Successfully migrated admin user: ${adminUser.email}`);

        return new Response(JSON.stringify({
            data: {
                success: true,
                admin_user_id: admin_user_id,
                auth_user_id: authUserId,
                email: adminUser.email,
                temporary_password: password,
                message: 'Admin user successfully migrated to Supabase Auth'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Migration error:', error);

        return new Response(JSON.stringify({
            error: {
                code: 'MIGRATION_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
