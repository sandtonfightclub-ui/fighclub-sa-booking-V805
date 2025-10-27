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
        const { action, invoice_id, new_payment_date } = await req.json();
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        const today = new Date().toISOString().split('T')[0];

        switch (action) {
            case 'check_overdue':
                return await checkOverdueInvoices(supabaseUrl, supabaseServiceKey, today);
                
            case 'mark_as_paid':
                if (!invoice_id) throw new Error('invoice_id is required for mark_as_paid action');
                return await markInvoiceAsPaid(supabaseUrl, supabaseServiceKey, invoice_id);
                
            case 'update_payment_date':
                if (!invoice_id || !new_payment_date) {
                    throw new Error('invoice_id and new_payment_date are required for update_payment_date action');
                }
                return await updatePaymentDate(supabaseUrl, supabaseServiceKey, invoice_id, new_payment_date);
                
            default:
                throw new Error('Invalid action specified');
        }

    } catch (error) {
        console.error('Payment Notification System Error:', error);
        const errorResponse = {
            error: {
                code: 'PAYMENT_NOTIFICATION_ERROR',
                message: error.message || 'Failed to process payment notification action'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

async function markInvoiceAsPaid(supabaseUrl: string, serviceKey: string, invoiceId: string) {
    const updateData = {
        status: 'paid',
        payment_date: new Date().toISOString().split('T')[0],
        updated_at: new Date().toISOString()
    };

    const response = await fetch(`${supabaseUrl}/rest/v1/invoices?id=eq.${invoiceId}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
    });

    if (!response.ok) throw new Error('Failed to mark invoice as paid');

    return new Response(JSON.stringify({
        data: {
            success: true,
            message: 'Invoice marked as paid successfully'
        }
    }), {
        headers: { 'Content-Type': 'application/json' }
    });
}

async function updatePaymentDate(supabaseUrl: string, serviceKey: string, invoiceId: string, newPaymentDate: string) {
    const updateData = {
        expected_payment_date: newPaymentDate,
        payment_notification_sent: false,
        overdue_notification_count: 0,
        updated_at: new Date().toISOString()
    };

    const response = await fetch(`${supabaseUrl}/rest/v1/invoices?id=eq.${invoiceId}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
    });

    if (!response.ok) throw new Error('Failed to update payment date');

    return new Response(JSON.stringify({
        data: {
            success: true,
            message: 'Payment date updated successfully'
        }
    }), {
        headers: { 'Content-Type': 'application/json' }
    });
}

async function checkOverdueInvoices(supabaseUrl: string, serviceKey: string, today: string) {
    const overdueQuery = `status=eq.pending&payment_method=eq.cash&or=(expected_payment_date.lt.${today},due_date.lt.${today})&payment_notification_sent=eq.false`;
    
    const response = await fetch(`${supabaseUrl}/rest/v1/invoices?${overdueQuery}&select=*`, {
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) throw new Error('Failed to fetch overdue invoices');
    
    const overdueInvoices = await response.json();
    const notifications = [];

    for (const invoice of overdueInvoices) {
        const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${invoice.member_id}&select=first_name,last_name,email`, {
            headers: {
                'Authorization': `Bearer ${serviceKey}`,
                'apikey': serviceKey,
                'Content-Type': 'application/json'
            }
        });
        
        const members = await memberResponse.json();
        if (members.length > 0) {
            const member = members[0];
            const daysOverdue = Math.floor((new Date(today).getTime() - new Date(invoice.expected_payment_date || invoice.due_date).getTime()) / (1000 * 60 * 60 * 24));
            
            notifications.push({
                invoice_id: invoice.id,
                member_name: `${member.first_name} ${member.last_name}`,
                member_email: member.email,
                amount: invoice.amount,
                days_overdue: daysOverdue
            });

            await fetch(`${supabaseUrl}/rest/v1/invoices?id=eq.${invoice.id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${serviceKey}`,
                    'apikey': serviceKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    payment_notification_sent: true,
                    overdue_notification_count: (invoice.overdue_notification_count || 0) + 1,
                    last_notification_date: new Date().toISOString()
                })
            });
        }
    }

    return new Response(JSON.stringify({
        data: {
            success: true,
            overdue_count: notifications.length,
            notifications: notifications
        }
    }), {
        headers: { 'Content-Type': 'application/json' }
    });
}
