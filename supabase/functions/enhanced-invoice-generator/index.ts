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
        // Extract parameters from request body
        const requestData = await req.json();
        const { memberId, packageId, firstBillingDate, contractMonths, memberData } = requestData;

        if (!memberId || !packageId || !firstBillingDate) {
            throw new Error('Missing required parameters: memberId, packageId, firstBillingDate');
        }

        // Get environment variables
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Get package details
        const packageResponse = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${packageId}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!packageResponse.ok) {
            throw new Error('Failed to fetch package details');
        }

        const packages = await packageResponse.json();
        if (packages.length === 0) {
            throw new Error('Package not found');
        }

        const packageData = packages[0];
        const basePrice = parseFloat(packageData.price);
        const packageName = packageData.name;
        const durationMonths = contractMonths || packageData.duration_months;
        const billingFrequency = packageData.billing_frequency;
        
        // Calculate World Champ Upgrade fee
        const worldChampFee = memberData?.worldChampUpgrade ? 30 : 0;
        const totalMonthlyPrice = basePrice + worldChampFee;

        const invoices = [];
        const firstBilling = new Date(firstBillingDate);
        
        // Invoice generation logic based on package type and business rules
        if (billingFrequency === 'upfront') {
            // Upfront packages: Create single invoice for full amount
            const totalAmount = totalMonthlyPrice * durationMonths;
            
            const invoice = {
                member_id: memberId,
                package_id: packageId,
                amount: totalAmount,
                due_date: firstBillingDate,
                invoice_type: 'upfront',
                status: 'pending',
                world_champ_upgrade_charge: worldChampFee * durationMonths,
                invoice_number: `FC-${memberData?.memberFcNumber || memberId}-UPFRONT-${Date.now()}`,
                billing_period_start: firstBillingDate,
                billing_period_end: new Date(firstBilling.getFullYear(), firstBilling.getMonth() + durationMonths, 0).toISOString().split('T')[0]
            };
            
            invoices.push(invoice);
            
            // Set up renewal invoices for next term (after upfront period)
            const renewalStart = new Date(firstBilling);
            renewalStart.setMonth(renewalStart.getMonth() + durationMonths);
            
            // Generate next term invoices (renew for same duration)
            for (let month = 0; month < durationMonths; month++) {
                const invoiceDate = new Date(renewalStart);
                invoiceDate.setMonth(renewalStart.getMonth() + month);
                
                const invoice = {
                    member_id: memberId,
                    package_id: packageId,
                    amount: totalMonthlyPrice,
                    due_date: invoiceDate.toISOString().split('T')[0],
                    invoice_type: 'membership',
                    status: 'pending',
                    world_champ_upgrade_charge: worldChampFee,
                    invoice_number: `FC-${memberData?.memberFcNumber || memberId}-${invoiceDate.getFullYear()}${String(invoiceDate.getMonth() + 1).padStart(2, '0')}`,
                    billing_period_start: invoiceDate.toISOString().split('T')[0],
                    billing_period_end: new Date(invoiceDate.getFullYear(), invoiceDate.getMonth() + 1, 0).toISOString().split('T')[0]
                };
                
                invoices.push(invoice);
            }
            
        } else if (durationMonths === 1 || billingFrequency === 'monthly') {
            // Month-to-month: Create first invoice only, subsequent ones created by cron job
            const invoice = {
                member_id: memberId,
                package_id: packageId,
                amount: totalMonthlyPrice,
                due_date: firstBillingDate,
                invoice_type: 'membership',
                status: 'pending',
                world_champ_upgrade_charge: worldChampFee,
                invoice_number: `FC-${memberData?.memberFcNumber || memberId}-${firstBilling.getFullYear()}${String(firstBilling.getMonth() + 1).padStart(2, '0')}`,
                billing_period_start: firstBillingDate,
                billing_period_end: new Date(firstBilling.getFullYear(), firstBilling.getMonth() + 1, 0).toISOString().split('T')[0]
            };
            
            invoices.push(invoice);
            
        } else {
            // Fixed-term packages (6, 12, 24 months): Create ALL future invoices at signup
            for (let month = 0; month < durationMonths; month++) {
                const invoiceDate = new Date(firstBilling);
                invoiceDate.setMonth(firstBilling.getMonth() + month);
                
                // For subsequent months, use the chosen debit date
                if (month > 0 && memberData?.debitDate) {
                    invoiceDate.setDate(memberData.debitDate);
                }
                
                const invoice = {
                    member_id: memberId,
                    package_id: packageId,
                    amount: totalMonthlyPrice,
                    due_date: invoiceDate.toISOString().split('T')[0],
                    invoice_type: 'membership',
                    status: 'pending',
                    world_champ_upgrade_charge: worldChampFee,
                    invoice_number: `FC-${memberData?.memberFcNumber || memberId}-${invoiceDate.getFullYear()}${String(invoiceDate.getMonth() + 1).padStart(2, '0')}`,
                    billing_period_start: invoiceDate.toISOString().split('T')[0],
                    billing_period_end: new Date(invoiceDate.getFullYear(), invoiceDate.getMonth() + 1, 0).toISOString().split('T')[0]
                };
                
                invoices.push(invoice);
            }
            
            // For contract terms, after completion create month-to-month renewal placeholder
            // This will be handled by the auto-renewal processor
        }

        // Insert all invoices into the database
        if (invoices.length > 0) {
            const insertResponse = await fetch(`${supabaseUrl}/rest/v1/invoices`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(invoices)
            });

            if (!insertResponse.ok) {
                const errorText = await insertResponse.text();
                throw new Error(`Failed to create invoices: ${errorText}`);
            }

            const createdInvoices = await insertResponse.json();
            
            // Update member with contract details
            const contractEndDate = new Date(firstBilling);
            contractEndDate.setMonth(contractEndDate.getMonth() + durationMonths);
            
            const memberUpdateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${memberId}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    membership_status: 'active',
                    contract_start_date: firstBillingDate,
                    contract_end_date: contractEndDate.toISOString().split('T')[0],
                    first_billing_date: firstBillingDate
                })
            });

            if (!memberUpdateResponse.ok) {
                console.error('Failed to update member contract details');
            }

            // Return success response
            return new Response(JSON.stringify({ 
                data: {
                    success: true,
                    invoicesCreated: createdInvoices.length,
                    totalAmount: invoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0),
                    contractPeriod: `${firstBillingDate} to ${contractEndDate.toISOString().split('T')[0]}`,
                    billingType: billingFrequency,
                    invoices: createdInvoices
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        } else {
            throw new Error('No invoices were generated');
        }

    } catch (error) {
        console.error('Enhanced invoice generation error:', error);

        const errorResponse = {
            error: {
                code: 'INVOICE_GENERATION_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});