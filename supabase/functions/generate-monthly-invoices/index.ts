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

        // Calculate date 14 days from now for invoice generation
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + 14);
        const targetDateStr = targetDate.toISOString().split('T')[0];

        // Find members whose contracts have expired and are on auto-renewal
        const membersResponse = await fetch(`${supabaseUrl}/rest/v1/members?status=eq.active&contract_end_date=lt.${new Date().toISOString().split('T')[0]}&auto_renewal=eq.true`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!membersResponse.ok) {
            throw new Error('Failed to fetch eligible members');
        }

        const members = await membersResponse.json();
        
        if (members.length === 0) {
            return new Response(JSON.stringify({ 
                data: {
                    message: 'No members eligible for upcoming invoices',
                    processedMembers: 0
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        const newInvoices = [];
        const processedMembers = [];

        for (const member of members) {
            // Check if an invoice already exists for the target month
            const existingInvoicesResponse = await fetch(`${supabaseUrl}/rest/v1/invoices?member_id=eq.${member.id}&billing_period_start=eq.${targetDateStr}`, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                }
            });

            if (!existingInvoicesResponse.ok) {
                console.error(`Failed to check existing invoices for member ${member.id}`);
                continue;
            }

            const existingInvoices = await existingInvoicesResponse.json();
            
            if (existingInvoices.length > 0) {
                // Invoice already exists for this period
                continue;
            }

            // Get the member's package details
            const packageResponse = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${member.package_id}`, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                }
            });

            if (!packageResponse.ok) {
                console.error(`Failed to fetch package for member ${member.id}`);
                continue;
            }

            const packages = await packageResponse.json();
            if (packages.length === 0) {
                console.error(`Package not found for member ${member.id}`);
                continue;
            }

            const packageData = packages[0];
            const monthlyPrice = parseFloat(packageData.monthly_price);
            const packageName = packageData.name;

            // Calculate billing period end (last day of the month)
            const billingPeriodEnd = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);
            
            // Due date is 7 days after invoice date
            const dueDate = new Date(targetDate);
            dueDate.setDate(dueDate.getDate() + 7);

            const invoice = {
                member_id: member.id,
                package_id: member.package_id,
                amount: monthlyPrice,
                invoice_date: new Date().toISOString().split('T')[0], // Today's date
                due_date: dueDate.toISOString().split('T')[0],
                status: 'pending',
                description: `${packageName} - Month-to-Month`,
                invoice_number: `FC-${member.id}-${targetDate.getFullYear()}${String(targetDate.getMonth() + 1).padStart(2, '0')}`,
                billing_period_start: targetDateStr,
                billing_period_end: billingPeriodEnd.toISOString().split('T')[0]
            };

            newInvoices.push(invoice);
            processedMembers.push({
                memberId: member.id,
                firstName: member.first_name,
                lastName: member.last_name,
                packageName: packageName,
                amount: monthlyPrice
            });
        }

        let createdInvoices = [];
        
        if (newInvoices.length > 0) {
            // Insert all new invoices
            const insertResponse = await fetch(`${supabaseUrl}/rest/v1/invoices`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(newInvoices)
            });

            if (!insertResponse.ok) {
                const errorText = await insertResponse.text();
                throw new Error(`Failed to create month-to-month invoices: ${errorText}`);
            }

            createdInvoices = await insertResponse.json();
        }

        // Return success response
        return new Response(JSON.stringify({ 
            data: {
                success: true,
                message: `Generated ${createdInvoices.length} month-to-month invoices`,
                processedMembers: processedMembers.length,
                targetBillingDate: targetDateStr,
                processedMemberDetails: processedMembers,
                totalAmount: newInvoices.reduce((sum, invoice) => sum + invoice.amount, 0)
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Month-to-month invoice generation error:', error);

        const errorResponse = {
            error: {
                code: 'MONTHLY_INVOICE_GENERATION_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});