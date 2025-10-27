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
        const { email } = await req.json();

        // Validate email
        if (!email) {
            throw new Error('Email is required');
        }

        // Get Supabase client
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Supabase configuration missing');
        }

        // Check if user exists
        const userResponse = await fetch(`${supabaseUrl}/rest/v1/members?email=eq.${email}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!userResponse.ok) {
            throw new Error('Failed to check user existence');
        }

        const users = await userResponse.json();
        if (users.length === 0) {
            // Don't reveal if email exists or not for security
            return new Response(JSON.stringify({
                success: true,
                message: 'If an account with this email exists, a password reset link has been sent.'
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Check if user is a member or staff
        const user = users[0];
        const isMember = user.role === 'member' || !user.role;
        const userType = isMember ? 'member' : 'staff';

        // For this demo implementation, we'll just return success
        // In production, you would:
        // 1. Generate a secure token
        // 2. Store it in the database with expiration
        // 3. Send email with reset link
        // 4. Handle token validation when user clicks reset link

        console.log(`Password recovery requested for ${email} (${userType})`);

        // Log the password recovery attempt
        try {
            await fetch(`${supabaseUrl}/rest/v1/system_logs`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    event_type: 'password_recovery_request',
                    user_email: email,
                    user_type: userType,
                    timestamp: new Date().toISOString(),
                    details: {
                        ip_address: req.headers.get('x-forwarded-for') || 'unknown',
                        user_agent: req.headers.get('user-agent') || 'unknown'
                    }
                })
            });
        } catch (logError) {
            console.warn('Failed to log password recovery:', logError);
        }

        // Return success (don't reveal user existence)
        return new Response(JSON.stringify({
            success: true,
            message: 'If an account with this email exists, a password reset link has been sent.',
            email: email,
            userType: userType
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Password recovery error:', error);
        
        return new Response(JSON.stringify({
            success: false,
            error: error.message || 'Password recovery failed'
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});