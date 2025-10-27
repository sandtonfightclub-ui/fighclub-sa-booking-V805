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
        const { member_id, amount, description, due_date, invoice_type, payment_method, mark_as_paid, expected_payment_date, enable_payfast_tokenization } = await req.json();
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        if (!member_id || !amount || !description) {
            throw new Error('Missing required fields: member_id, amount, description');
        }

        // Verify member exists
        const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=id,first_name,last_name,email,membership_package_id`, {
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json'
            }
        });

        if (!memberResponse.ok) {
            throw new Error('Failed to verify member');
        }

        const members = await memberResponse.json();
        if (members.length === 0) {
            throw new Error('Member not found');
        }

        const member = members[0];

        // Get member's current package or use a default for ad-hoc invoices
        let package_id = null;
        if (member.membership_package_id) {
            package_id = member.membership_package_id;
        } else {
            // Get any package ID for ad-hoc invoices (required by schema)
            const packageResponse = await fetch(`${supabaseUrl}/rest/v1/membership_packages?select=id&limit=1`, {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey,
                    'Content-Type': 'application/json'
                }
            });
            const packages = await packageResponse.json();
            package_id = packages.length > 0 ? packages[0].id : null;
        }

        if (!package_id) {
            throw new Error('No package found for invoice creation');
        }

        // Generate invoice number
        const timestamp = Date.now();
        const invoiceNumber = `ADH-${timestamp}`;

        // Determine invoice status and payment details
        const paymentMethodValue = payment_method || 'cash';
        const invoiceStatus = (paymentMethodValue === 'cash' && mark_as_paid) ? 'paid' : 'pending';
        const paymentDate = (paymentMethodValue === 'cash' && mark_as_paid) ? new Date().toISOString().split('T')[0] : null;
        const expectedPaymentDate = (paymentMethodValue === 'cash' && !mark_as_paid && expected_payment_date) ? expected_payment_date : null;

        // Create ad-hoc invoice
        const invoiceData = {
            member_id: member_id,
            package_id: package_id,
            invoice_number: invoiceNumber,
            amount: parseFloat(amount),
            notes: description,
            due_date: due_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Default to 30 days from now
            issue_date: new Date().toISOString().split('T')[0],
            status: invoiceStatus,
            payment_date: paymentDate,
            payment_method: paymentMethodValue,
            expected_payment_date: expectedPaymentDate,
            payment_notification_sent: false,
            overdue_notification_count: 0,
            currency: 'ZAR',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        const createInvoiceResponse = await fetch(`${supabaseUrl}/rest/v1/invoices`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(invoiceData)
        });

        if (!createInvoiceResponse.ok) {
            const errorData = await createInvoiceResponse.json();
            throw new Error(`Failed to create invoice: ${errorData.message || createInvoiceResponse.statusText}`);
        }

        const createdInvoice = await createInvoiceResponse.json();
        const invoice = Array.isArray(createdInvoice) ? createdInvoice[0] : createdInvoice;

        // Handle PayFast tokenization if requested
        let payfast_payment_url = null;
        if (paymentMethodValue === 'payfast' && enable_payfast_tokenization) {
            try {
                const tokenizationResponse = await fetch(`${supabaseUrl}/functions/v1/payfast-tokenization`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        member_id: member_id,
                        invoice_id: invoice.id,
                        amount: parseFloat(amount),
                        item_name: `Fight Club SA - ${description}`,
                        item_description: description,
                        return_url: `${Deno.env.get('FRONTEND_URL') || 'https://kc20lbgtnn5k.space.minimax.io'}/invoice-management?payment=success`,
                        cancel_url: `${Deno.env.get('FRONTEND_URL') || 'https://kc20lbgtnn5k.space.minimax.io'}/invoice-management?payment=cancelled`,
                        notify_url: `${supabaseUrl}/functions/v1/payfast-webhook-handler`,
                        name_first: member.first_name,
                        name_last: member.last_name,
                        email_address: member.email
                    })
                });

                if (tokenizationResponse.ok) {
                    const tokenResult = await tokenizationResponse.json();
                    payfast_payment_url = tokenResult.payment_url;
                }
            } catch (payfastError) {
                console.error('PayFast tokenization failed:', payfastError);
                // Continue without failing the invoice creation
            }
        }

        // Log the ad-hoc invoice creation in package change history
        const paymentInfo = invoiceStatus === 'paid' ? ' | Paid Immediately' : 
                           (expectedPaymentDate ? ` | Expected: ${expectedPaymentDate}` : '');
        const changeLog = {
            member_id: member_id,
            reason: `Ad-hoc invoice created: ${description}`,
            notes: `Action: ad_hoc_invoice | Amount: R${amount} | Due: ${invoiceData.due_date} | Method: ${paymentMethodValue}${paymentInfo}`,
            change_date: new Date().toISOString(),
            changed_by: 'system'
        };

        await fetch(`${supabaseUrl}/rest/v1/package_change_history`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(changeLog)
        });

        return new Response(JSON.stringify({
            data: {
                success: true,
                message: 'Ad-hoc invoice created successfully',
                invoice: {
                    id: invoice.id,
                    member_name: `${member.first_name} ${member.last_name}`,
                    member_email: member.email,
                    amount: invoice.amount,
                    description: invoice.notes,
                    due_date: invoice.due_date,
                    status: invoice.status,
                    payment_method: invoice.payment_method,
                    payfast_payment_url: payfast_payment_url,
                    created_at: invoice.created_at
                }
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Ad-hoc Invoice Creation Error:', error);
        const errorResponse = {
            error: {
                code: 'INVOICE_CREATION_ERROR',
                message: error.message || 'Failed to create ad-hoc invoice'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});