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

        const today = new Date();
        const lookAheadDays = 14; // Generate invoices 14 days before due date
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + lookAheadDays);
        
        console.log(`Running monthly invoice cron for target date: ${targetDate.toISOString().split('T')[0]}`);

        // Find members who need invoices generated
        // 1. Month-to-month members without upcoming invoices
        // 2. Contract members whose contracts have ended and need month-to-month renewal
        const membersQuery = `
            membership_status=eq.active&(
                and(
                    contract_end_date.lte.${today.toISOString().split('T')[0]},
                    auto_renewal_type.eq.monthly
                ),
                and(
                    membership_package_id.in.(select(id).from(packages).where(duration_months.eq.1)),
                    or(
                        first_billing_date.is.null,
                        first_billing_date.lte.${targetDate.toISOString().split('T')[0]}
                    )
                )
            )
        `;

        const membersResponse = await fetch(`${supabaseUrl}/rest/v1/members?${membersQuery}&select=*,packages(*)`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!membersResponse.ok) {
            throw new Error('Failed to fetch members for invoice generation');
        }

        const members = await membersResponse.json();
        console.log(`Found ${members.length} members needing invoice generation`);

        let generatedCount = 0;
        const generatedInvoices = [];

        for (const member of members) {
            try {
                // Check if member already has an invoice for the target month
                const targetMonth = targetDate.toISOString().substring(0, 7); // YYYY-MM format
                
                const existingInvoicesResponse = await fetch(`${supabaseUrl}/rest/v1/invoices?member_id=eq.${member.id}&due_date.gte.${targetMonth}-01&due_date.lte.${targetMonth}-31`, {
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json'
                    }
                });

                if (existingInvoicesResponse.ok) {
                    const existingInvoices = await existingInvoicesResponse.json();
                    if (existingInvoices.length > 0) {
                        console.log(`Member ${member.member_id || member.id} already has invoice for ${targetMonth}`);
                        continue;
                    }
                }

                // Calculate next billing date based on member's chosen debit date
                let nextBillingDate = new Date(targetDate);
                
                if (member.chosen_debit_date) {
                    nextBillingDate.setDate(member.chosen_debit_date);
                    
                    // If the chosen date has passed this month, move to next month
                    if (nextBillingDate <= today) {
                        nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
                        nextBillingDate.setDate(member.chosen_debit_date);
                    }
                } else {
                    // Default to 1st of next month
                    nextBillingDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);
                }

                // Get package details
                const packageData = member.packages || await getPackageDetails(member.membership_package_id || member.package_id, serviceRoleKey, supabaseUrl);
                
                if (!packageData) {
                    console.error(`No package found for member ${member.member_id || member.id}`);
                    continue;
                }

                // Calculate invoice amount
                const basePrice = parseFloat(packageData.price || packageData.monthly_price || 0);
                const worldChampFee = member.world_champ_upgrade || member.wc_upgrade_active ? 30 : 0;
                const totalAmount = basePrice + worldChampFee;

                // Create invoice
                const invoice = {
                    member_id: member.id,
                    package_id: member.membership_package_id || member.package_id,
                    amount: totalAmount,
                    due_date: nextBillingDate.toISOString().split('T')[0],
                    invoice_type: 'membership',
                    status: 'pending',
                    world_champ_upgrade_charge: worldChampFee,
                    invoice_number: `FC-${member.member_id || member.id}-${nextBillingDate.getFullYear()}${String(nextBillingDate.getMonth() + 1).padStart(2, '0')}`,
                    billing_period_start: nextBillingDate.toISOString().split('T')[0],
                    billing_period_end: new Date(nextBillingDate.getFullYear(), nextBillingDate.getMonth() + 1, 0).toISOString().split('T')[0]
                };

                // Insert invoice
                const insertResponse = await fetch(`${supabaseUrl}/rest/v1/invoices`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(invoice)
                });

                if (insertResponse.ok) {
                    const createdInvoice = await insertResponse.json();
                    generatedInvoices.push(createdInvoice[0]);
                    generatedCount++;
                    console.log(`Generated invoice for member ${member.member_id || member.id}: ${invoice.invoice_number}`);
                    
                    // Update member's last billing date
                    await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member.id}`, {
                        method: 'PATCH',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            last_billing_date: nextBillingDate.toISOString().split('T')[0]
                        })
                    });
                } else {
                    const errorText = await insertResponse.text();
                    console.error(`Failed to create invoice for member ${member.member_id || member.id}: ${errorText}`);
                }

            } catch (memberError) {
                console.error(`Error processing member ${member.member_id || member.id}:`, memberError);
                continue;
            }
        }

        // Return success response
        return new Response(JSON.stringify({ 
            data: {
                success: true,
                invoicesGenerated: generatedCount,
                totalMembers: members.length,
                targetDate: targetDate.toISOString().split('T')[0],
                generatedInvoices: generatedInvoices.map(inv => ({
                    id: inv.id,
                    member_id: inv.member_id,
                    amount: inv.amount,
                    due_date: inv.due_date,
                    invoice_number: inv.invoice_number
                }))
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Monthly invoice cron error:', error);

        const errorResponse = {
            error: {
                code: 'MONTHLY_INVOICE_CRON_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Helper function to get package details
async function getPackageDetails(packageId: string, serviceRoleKey: string, supabaseUrl: string) {
    try {
        const response = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${packageId}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const packages = await response.json();
            return packages[0] || null;
        }
    } catch (error) {
        console.error('Error fetching package details:', error);
    }
    
    return null;
}