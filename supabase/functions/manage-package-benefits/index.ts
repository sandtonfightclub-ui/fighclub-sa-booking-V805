Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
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

        const { action, package_id, benefits } = await req.json();

        if (action === 'update_benefits') {
            if (!package_id || !benefits) {
                throw new Error('package_id and benefits are required');
            }

            // Get existing benefits for this package
            const existingResponse = await fetch(
                `${supabaseUrl}/rest/v1/package_benefits?package_id=eq.${package_id}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const existingBenefits = await existingResponse.json();

            // Update or create benefits for each session type
            for (const [sessionType, count] of Object.entries(benefits)) {
                const existingBenefit = existingBenefits.find(
                    (b: any) => b.session_type === sessionType
                );

                if (existingBenefit) {
                    // Update existing benefit
                    await fetch(
                        `${supabaseUrl}/rest/v1/package_benefits?id=eq.${existingBenefit.id}`,
                        {
                            method: 'PATCH',
                            headers: {
                                'Authorization': `Bearer ${supabaseServiceKey}`,
                                'apikey': supabaseServiceKey,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ allocation_count: count })
                        }
                    );
                } else {
                    // Create new benefit
                    await fetch(`${supabaseUrl}/rest/v1/package_benefits`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${supabaseServiceKey}`,
                            'apikey': supabaseServiceKey,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            package_id: package_id,
                            session_type: sessionType,
                            allocation_count: count,
                            description: `${count} ${sessionType} sessions per month`
                        })
                    });
                }
            }

            return new Response(JSON.stringify({ 
                data: { message: 'Benefits updated successfully' } 
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        throw new Error(`Unknown action: ${action}`);

    } catch (error) {
        console.error('Manage Package Benefits Error:', error);
        const errorResponse = {
            error: {
                code: 'BENEFITS_MANAGEMENT_ERROR',
                message: error.message || 'Failed to manage package benefits'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
