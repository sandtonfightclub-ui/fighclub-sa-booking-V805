Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Allow-Methods': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { member_id, regenerate } = await req.json();

        if (!member_id) {
            throw new Error('Member ID is required');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Fetch member details with package
        const memberResponse = await fetch(
            `${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=*,packages(*)`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        if (!memberResponse.ok) {
            throw new Error('Failed to fetch member');
        }

        const members = await memberResponse.json();
        if (!members || members.length === 0) {
            throw new Error('Member not found');
        }

        const member = members[0];
        const packageInfo = member.packages;

        if (!packageInfo) {
            throw new Error('Package information not found for member');
        }

        // If regenerate flag is set, delete existing invoices
        if (regenerate) {
            await fetch(
                `${supabaseUrl}/rest/v1/invoices?member_id=eq.${member_id}`,
                {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                }
            );
        } else {
            // Check for existing invoices
            const existingResponse = await fetch(
                `${supabaseUrl}/rest/v1/invoices?member_id=eq.${member_id}&select=id`,
                {
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                }
            );

            if (existingResponse.ok) {
                const existing = await existingResponse.json();
                if (existing.length > 0) {
                    return new Response(JSON.stringify({
                        data: {
                            invoices_created: 0,
                            message: 'Invoices already exist. Use regenerate=true to recreate.'
                        }
                    }), {
                        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                    });
                }
            }
        }

        // Calculate invoice amount: package price + WC upgrade
        let invoiceAmount = parseFloat(packageInfo.price || 0);
        const wcUpgradeAmount = 30; // WC upgrade is R30/month
        
        if (member.world_champ_upgrade === true) {
            invoiceAmount += wcUpgradeAmount;
        }

        const invoicesToCreate = [];
        const packageType = packageInfo.type?.toLowerCase() || '';
        const durationMonths = packageInfo.duration_months || 1;
        const isUpfront = packageInfo.is_upfront === true;
        
        // CRITICAL FIX: Map member payment method to invoice payment method type
        // Database constraint only allows: 'payfast', 'dobilling', 'manual'
        let memberPaymentMethod;
        if (member.payment_method === 'card') {
            memberPaymentMethod = 'payfast';
        } else if (member.payment_method === 'debit_order') {
            memberPaymentMethod = 'dobilling';
        } else {
            memberPaymentMethod = member.payment_method || 'payfast';
        }
        
        // CRITICAL FIX: Use first_billing_date from member record instead of calculating
        // This ensures invoices are created on the correct date chosen during signup
        let firstInvoiceDate;
        if (member.first_billing_date) {
            firstInvoiceDate = new Date(member.first_billing_date);
        } else {
            // Fallback: calculate from join_date and chosen_debit_date (for legacy members)
            const joinDate = new Date(member.join_date || new Date());
            const chosenDebitDate = member.chosen_debit_date || 1;
            firstInvoiceDate = new Date(joinDate);
            firstInvoiceDate.setDate(chosenDebitDate);
            if (firstInvoiceDate <= joinDate) {
                firstInvoiceDate.setMonth(firstInvoiceDate.getMonth() + 1);
            }
        }
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Generate invoice number helper
        const generateInvoiceNumber = () => {
            return `INV-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;
        };

        // Business Logic for Invoice Generation
        if (isUpfront) {
            // Upfront packages: One invoice for the entire period
            const totalAmount = invoiceAmount * durationMonths;
            const dueDate = new Date(firstInvoiceDate);

            const dueDateNormalized = new Date(dueDate);
            dueDateNormalized.setHours(0, 0, 0, 0);
            const status = today > dueDateNormalized ? 'overdue' : 'pending';

            invoicesToCreate.push({
                member_id: member_id,
                package_id: member.package_id,
                invoice_number: generateInvoiceNumber(),
                amount: totalAmount,
                status: status,
                payment_method_type: memberPaymentMethod,
                invoice_date: new Date().toISOString().split('T')[0],
                due_date: dueDate.toISOString().split('T')[0],
                description: `${packageInfo.name} - ${durationMonths} Months Upfront Payment${member.world_champ_upgrade ? ' (incl. WC Upgrade)' : ''}`,
                billing_period_start: new Date().toISOString().split('T')[0],
                billing_period_end: dueDate.toISOString().split('T')[0],
                created_at: new Date().toISOString()
            });
        } else if (packageType === 'contract' || durationMonths > 1) {
            // Contract packages: Create ALL invoices upfront with correct dates
            for (let i = 0; i < durationMonths; i++) {
                const dueDate = new Date(firstInvoiceDate);
                dueDate.setMonth(dueDate.getMonth() + i);

                const dueDateNormalized = new Date(dueDate);
                dueDateNormalized.setHours(0, 0, 0, 0);
                const status = today > dueDateNormalized ? 'overdue' : 'pending';

                invoicesToCreate.push({
                    member_id: member_id,
                    package_id: member.package_id,
                    invoice_number: generateInvoiceNumber(),
                    amount: invoiceAmount,
                    status: status,
                    payment_method_type: memberPaymentMethod,
                    invoice_date: new Date().toISOString().split('T')[0],
                    due_date: dueDate.toISOString().split('T')[0],
                    description: `${packageInfo.name} - Month ${i + 1} of ${durationMonths}${member.world_champ_upgrade ? ' (incl. WC Upgrade R30)' : ''}`,
                    billing_period_start: dueDate.toISOString().split('T')[0],
                    billing_period_end: new Date(dueDate.getFullYear(), dueDate.getMonth() + 1, 0).toISOString().split('T')[0],
                    created_at: new Date().toISOString()
                });
            }
        } else {
            // Month-to-month: Create first invoice only
            const dueDate = new Date(firstInvoiceDate);

            const dueDateNormalized = new Date(dueDate);
            dueDateNormalized.setHours(0, 0, 0, 0);
            const status = today > dueDateNormalized ? 'overdue' : 'pending';

            invoicesToCreate.push({
                member_id: member_id,
                package_id: member.package_id,
                invoice_number: generateInvoiceNumber(),
                amount: invoiceAmount,
                status: status,
                payment_method_type: memberPaymentMethod,
                invoice_date: new Date().toISOString().split('T')[0],
                due_date: dueDate.toISOString().split('T')[0],
                description: `${packageInfo.name} - Monthly Fee${member.world_champ_upgrade ? ' (incl. WC Upgrade R30)' : ''}`,
                billing_period_start: dueDate.toISOString().split('T')[0],
                billing_period_end: new Date(dueDate.getFullYear(), dueDate.getMonth() + 1, 0).toISOString().split('T')[0],
                created_at: new Date().toISOString()
            });
        }

        if (invoicesToCreate.length === 0) {
            return new Response(JSON.stringify({
                data: {
                    invoices_created: 0,
                    message: 'No invoices to create'
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Insert invoices in batch
        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/invoices`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(invoicesToCreate)
        });

        if (!insertResponse.ok) {
            const errorText = await insertResponse.text();
            throw new Error(`Failed to create invoices: ${errorText}`);
        }

        const createdInvoices = await insertResponse.json();

        return new Response(JSON.stringify({
            data: {
                invoices_created: createdInvoices.length,
                total_amount: invoiceAmount,
                package_name: packageInfo.name,
                duration_months: durationMonths,
                invoices: createdInvoices
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Generate invoices error:', error);

        const errorResponse = {
            error: {
                code: 'GENERATE_INVOICES_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
