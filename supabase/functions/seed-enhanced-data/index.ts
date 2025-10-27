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

        console.log('Seeding enhanced billing data...');
        
        // First, get existing packages
        const packagesResponse = await fetch(`${supabaseUrl}/rest/v1/membership_packages?select=id,name`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });
        
        if (!packagesResponse.ok) {
            throw new Error('Failed to fetch existing packages');
        }
        
        const packages = await packagesResponse.json();
        
        // Create package terms for each existing package
        const packageTerms = [];
        
        for (const pkg of packages) {
            // Define terms for each package: 1, 6, 12, 24 months
            const basePrice = pkg.name.includes('Basic') ? 299 : 
                            pkg.name.includes('Premium') ? 499 : 
                            pkg.name.includes('VIP') ? 999 : 399;
            
            const terms = [
                { months: 1, price: basePrice, discount: 0 },
                { months: 6, price: basePrice * 6 * 0.95, discount: 5 }, // 5% discount
                { months: 12, price: basePrice * 12 * 0.90, discount: 10 }, // 10% discount
                { months: 24, price: basePrice * 24 * 0.85, discount: 15 } // 15% discount
            ];
            
            for (const term of terms) {
                packageTerms.push({
                    package_id: pkg.id,
                    term_months: term.months,
                    term_price: term.price,
                    is_active: true,
                    created_at: new Date().toISOString()
                });
            }
        }
        
        // Insert package terms in batches
        const batchSize = 10;
        for (let i = 0; i < packageTerms.length; i += batchSize) {
            const batch = packageTerms.slice(i, i + batchSize);
            
            const termResponse = await fetch(`${supabaseUrl}/rest/v1/package_terms`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(batch)
            });
            
            if (!termResponse.ok) {
                const errorText = await termResponse.text();
                console.log(`Batch ${Math.floor(i/batchSize) + 1} error (may already exist):`, errorText);
            } else {
                console.log(`Package terms batch ${Math.floor(i/batchSize) + 1} created successfully`);
            }
        }

        return new Response(JSON.stringify({
            data: {
                message: 'Enhanced billing data seeded successfully',
                packages_updated: packages.length,
                terms_created: packageTerms.length,
                term_options: '1, 6, 12, 24 months with discounts'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Enhanced data seeding error:', error);

        const errorResponse = {
            error: {
                code: 'ENHANCED_SEED_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});