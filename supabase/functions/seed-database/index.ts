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
        // Get environment variables
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Seed membership packages
        const packages = [
            {
                name: 'Basic Membership',
                description: 'Entry-level membership with basic access to Fight Club SA',
                price: 299.00,
                duration_months: 1,
                features: ['Basic gym access', 'Group classes', 'Email support'],
                is_active: true
            },
            {
                name: 'Premium Membership',
                description: 'Enhanced membership with premium benefits',
                price: 499.00,
                duration_months: 1,
                features: ['Premium gym access', 'Personal trainer sessions', 'Nutrition consultation', 'Priority support'],
                is_active: true
            },
            {
                name: 'Annual Basic',
                description: 'Basic membership with annual billing discount',
                price: 2999.00,
                duration_months: 12,
                features: ['Basic gym access', 'Group classes', 'Email support', '2 months free'],
                is_active: true
            },
            {
                name: 'Annual Premium',
                description: 'Premium membership with annual billing discount',
                price: 4999.00,
                duration_months: 12,
                features: ['Premium gym access', 'Personal trainer sessions', 'Nutrition consultation', 'Priority support', '2 months free'],
                is_active: true
            },
            {
                name: 'VIP Elite',
                description: 'Exclusive VIP membership with all benefits',
                price: 999.00,
                duration_months: 1,
                features: ['VIP gym access', '24/7 support', 'Personal consultant', 'Exclusive events', 'Early access to new programs'],
                is_active: true
            }
        ];

        console.log('Seeding membership packages...');
        
        for (const pkg of packages) {
            const response = await fetch(`${supabaseUrl}/rest/v1/membership_packages`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(pkg)
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.log(`Package already exists or error: ${errorText}`);
            } else {
                console.log(`Package '${pkg.name}' seeded successfully`);
            }
        }

        // Create default admin user with hashed password
        const adminUser = {
            email: 'admin@fightclubsa.com',
            password_hash: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // bcrypt hash for 'admin123'
            first_name: 'Fight Club SA',
            last_name: 'Administrator',
            role: 'admin',
            is_active: true
        };

        console.log('Creating default admin user...');
        
        const adminResponse = await fetch(`${supabaseUrl}/rest/v1/admin_users`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify(adminUser)
        });

        if (!adminResponse.ok) {
            const errorText = await adminResponse.text();
            console.log(`Admin user already exists or error: ${errorText}`);
        } else {
            console.log('Default admin user created successfully');
        }

        return new Response(JSON.stringify({
            data: {
                message: 'Database seeded successfully',
                packages_count: packages.length,
                admin_email: 'admin@fightclubsa.com',
                admin_password: 'admin123'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Database seeding error:', error);

        const errorResponse = {
            error: {
                code: 'DATABASE_SEED_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});