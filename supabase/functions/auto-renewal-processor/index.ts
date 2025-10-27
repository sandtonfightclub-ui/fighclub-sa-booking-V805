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

        console.log('Processing auto-renewals...');
        
        const today = new Date().toISOString().split('T')[0];
        
        // Find members whose memberships are expiring today
        const membersResponse = await fetch(`${supabaseUrl}/rest/v1/members?expiry_date=lte.${today}&status=eq.active`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });
        
        if (!membersResponse.ok) {
            throw new Error('Failed to fetch expiring members');
        }
        
        const expiringMembers = await membersResponse.json();
        const processedRenewals = [];
        
        for (const member of expiringMembers) {
            if (!member.membership_package_id) continue;
            
            // Get the package details
            const packageResponse = await fetch(`${supabaseUrl}/rest/v1/membership_packages?id=eq.${member.membership_package_id}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            });
            
            if (!packageResponse.ok) continue;
            
            const packages = await packageResponse.json();
            if (packages.length === 0) continue;
            
            const memberPackage = packages[0];
            
            // Calculate new expiry date based on billing frequency
            const currentExpiry = new Date(member.expiry_date);
            const newExpiry = new Date(currentExpiry);
            
            switch (memberPackage.billing_frequency) {
                case 'monthly':
                    newExpiry.setMonth(newExpiry.getMonth() + 1);
                    break;
                case '6_month_upfront':
                    newExpiry.setMonth(newExpiry.getMonth() + 6);
                    break;
                case '12_month_upfront':
                    newExpiry.setFullYear(newExpiry.getFullYear() + 1);
                    break;
                default:
                    newExpiry.setMonth(newExpiry.getMonth() + 1);
            }
            
            // Update member expiry date
            const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member.id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    expiry_date: newExpiry.toISOString().split('T')[0],
                    updated_at: new Date().toISOString()
                })
            });
            
            if (updateResponse.ok) {
                // Generate invoice for the renewal
                const invoiceNumber = `INV-${Date.now()}-${member.id.substring(0, 8)}`;
                const amount = memberPackage.billing_frequency === 'monthly' ? memberPackage.price :
                             memberPackage.billing_frequency === '6_month_upfront' ? memberPackage.price * 6 :
                             memberPackage.price * 12;
                
                const invoiceResponse = await fetch(`${supabaseUrl}/rest/v1/invoices`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        member_id: member.id,
                        package_id: member.membership_package_id,
                        invoice_number: invoiceNumber,
                        amount: amount,
                        currency: 'ZAR',
                        status: 'pending',
                        issue_date: today,
                        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
                        notes: `Auto-renewal for ${memberPackage.billing_frequency} billing`,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    })
                });
                
                if (invoiceResponse.ok) {
                    processedRenewals.push({
                        member_id: member.id,
                        member_name: `${member.first_name} ${member.last_name}`,
                        package_name: memberPackage.name,
                        billing_frequency: memberPackage.billing_frequency,
                        amount: amount,
                        new_expiry: newExpiry.toISOString().split('T')[0]
                    });
                }
            }
        }
        
        return new Response(JSON.stringify({
            data: {
                message: `Processed ${processedRenewals.length} auto-renewals`,
                renewals_processed: processedRenewals.length,
                total_expiring_members: expiringMembers.length,
                processed_date: today,
                renewals: processedRenewals
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Auto-renewal processing error:', error);

        const errorResponse = {
            error: {
                code: 'AUTO_RENEWAL_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});