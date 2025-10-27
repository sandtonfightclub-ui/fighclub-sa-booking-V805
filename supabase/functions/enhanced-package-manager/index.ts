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

        const { action, package_data, package_id, include_inactive } = await req.json();

        console.log('Enhanced package manager action:', action);

        switch (action) {
            case 'create_package': {
                if (!package_data) {
                    throw new Error('package_data is required for creating package');
                }

                // Validate package data
                const { name, description, price, package_length_months, billing_frequency, features, is_active } = package_data;
                
                if (!name || !price || !package_length_months || !billing_frequency) {
                    throw new Error('name, price, package_length_months, and billing_frequency are required');
                }

                if (package_length_months < 1 || package_length_months > 24) {
                    throw new Error('package_length_months must be between 1 and 24');
                }

                if (!['monthly', '6_month_upfront', '12_month_upfront'].includes(billing_frequency)) {
                    throw new Error('Invalid billing_frequency');
                }

                // Calculate duration_months based on billing frequency for compatibility
                let duration_months = package_length_months;
                switch (billing_frequency) {
                    case '6_month_upfront':
                        duration_months = 6;
                        break;
                    case '12_month_upfront':
                        duration_months = 12;
                        break;
                }

                const packageToCreate = {
                    name,
                    description: description || '',
                    price,
                    duration_months,
                    package_length_months,
                    billing_frequency,
                    features: features || [],
                    is_active: is_active !== undefined ? is_active : true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };

                const response = await fetch(`${supabaseUrl}/rest/v1/packages`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(packageToCreate)
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`Failed to create package: ${errorText}`);
                }

                const newPackage = await response.json();
                
                return new Response(JSON.stringify({
                    data: {
                        package: newPackage[0],
                        message: 'Package created successfully'
                    }
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            case 'get_packages': {
                let query = `${supabaseUrl}/rest/v1/packages?select=*&order=created_at.desc`;
                
                if (!include_inactive) {
                    query += '&is_active=eq.true';
                }

                const response = await fetch(query, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                });

                if (!response.ok) {
                    throw new Error('Failed to fetch packages');
                }

                const packages = await response.json();
                
                // Enhance packages with calculated pricing information
                const enhancedPackages = packages.map(pkg => {
                    let pricePerBilling;
                    let billingCycles;
                    
                    switch (pkg.billing_frequency) {
                        case 'monthly':
                            pricePerBilling = pkg.price;
                            billingCycles = pkg.package_length_months || pkg.duration_months;
                            break;
                        case '6_month_upfront':
                            pricePerBilling = pkg.price * 6;
                            billingCycles = Math.ceil((pkg.package_length_months || pkg.duration_months) / 6);
                            break;
                        case '12_month_upfront':
                            pricePerBilling = pkg.price * 12;
                            billingCycles = Math.ceil((pkg.package_length_months || pkg.duration_months) / 12);
                            break;
                        default:
                            pricePerBilling = pkg.price;
                            billingCycles = 1;
                    }
                    
                    return {
                        ...pkg,
                        price_per_billing: pricePerBilling,
                        total_billing_cycles: billingCycles,
                        total_package_value: pricePerBilling * billingCycles
                    };
                });

                return new Response(JSON.stringify({
                    data: enhancedPackages
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            case 'update_package': {
                if (!package_id || !package_data) {
                    throw new Error('package_id and package_data are required for updating package');
                }

                const updateData = {
                    ...package_data,
                    updated_at: new Date().toISOString()
                };

                const response = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${package_id}`, {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(updateData)
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`Failed to update package: ${errorText}`);
                }

                const updatedPackage = await response.json();
                
                return new Response(JSON.stringify({
                    data: {
                        package: updatedPackage[0],
                        message: 'Package updated successfully'
                    }
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            case 'delete_package': {
                if (!package_id) {
                    throw new Error('package_id is required for deleting package');
                }

                // Soft delete by setting is_active to false
                const response = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${package_id}`, {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        is_active: false,
                        updated_at: new Date().toISOString()
                    })
                });

                if (!response.ok) {
                    throw new Error('Failed to deactivate package');
                }

                return new Response(JSON.stringify({
                    data: {
                        message: 'Package deactivated successfully',
                        package_id
                    }
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            default:
                throw new Error(`Unknown action: ${action}`);
        }

    } catch (error) {
        console.error('Enhanced package manager error:', error);

        const errorResponse = {
            error: {
                code: 'PACKAGE_MANAGER_FAILED',
                message: error.message,
                timestamp: new Date().toISOString()
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});