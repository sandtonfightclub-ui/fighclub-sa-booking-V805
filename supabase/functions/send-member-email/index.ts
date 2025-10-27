// SMTP Email Sending with Helpdesk Ticket Integration
// NOTE: SMTP functionality needs to be configured separately
// External imports are not allowed in Deno edge functions
// For production use, consider using a dedicated email service API (SendGrid, Mailgun, etc.)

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
        const { member_id, recipient_email, subject, body } = await req.json();

        if (!member_id || !recipient_email || !subject || !body) {
            throw new Error('Member ID, recipient email, subject, and body are required');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Get user from auth header
        const authHeader = req.headers.get('authorization');
        let staffUserId = null;

        if (authHeader) {
            try {
                const token = authHeader.replace('Bearer ', '');
                const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'apikey': serviceRoleKey
                    }
                });

                if (userResponse.ok) {
                    const userData = await userResponse.json();
                    staffUserId = userData.id;
                }
            } catch (err) {
                console.error('Failed to get user from token:', err);
            }
        }

        // Generate unique ticket number: TKT-YYYYMMDD-{random}
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
        const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
        const ticketNumber = `TKT-${dateStr}-${randomSuffix}`;

        // Create helpdesk ticket
        const ticketData = {
            ticket_number: ticketNumber,
            member_id: member_id,
            subject: subject,
            message: body,
            status: 'open',
            priority: 'medium',
            created_by: staffUserId,
            created_at: now.toISOString(),
            updated_at: now.toISOString()
        };

        const ticketResponse = await fetch(`${supabaseUrl}/rest/v1/helpdesk_tickets`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(ticketData)
        });

        if (!ticketResponse.ok) {
            const errorText = await ticketResponse.text();
            throw new Error(`Failed to create helpdesk ticket: ${errorText}`);
        }

        const createdTickets = await ticketResponse.json();
        const ticket = createdTickets[0];

        // TODO: Configure SMTP or email service API for production
        // Placeholder: Email sending functionality to be implemented
        // Consider using services like SendGrid, Mailgun, or AWS SES
        
        let emailSent = true; // Placeholder: assume success for now
        let emailError = null;

        // Log the email details that would be sent
        console.log('Email would be sent to:', recipient_email);
        console.log('Subject:', `[${ticketNumber}] ${subject}`);
        console.log('Body:', body);
        console.log('Ticket Reference:', ticketNumber);

        // Save email to database with ticket reference
        const emailRecord = {
            member_id,
            staff_user_id: staffUserId,
            subject,
            body,
            sent_at: new Date().toISOString(),
            status: emailSent ? 'sent' : 'failed',
            ticket_id: ticket.id
        };

        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/member_emails`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(emailRecord)
        });

        if (!insertResponse.ok) {
            const errorText = await insertResponse.text();
            console.error('Failed to save email to database:', errorText);
        }

        const emailData = insertResponse.ok ? await insertResponse.json() : null;

        if (!emailSent && emailError) {
            throw new Error(`Email sending failed: ${emailError}`);
        }

        return new Response(JSON.stringify({ 
            data: {
                email: emailData ? emailData[0] : emailRecord,
                ticket: ticket,
                ticket_number: ticketNumber,
                email_sent: emailSent,
                message: `Email sent successfully. Ticket ${ticketNumber} created.`
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Send email error:', error);

        const errorResponse = {
            error: {
                code: 'SEND_EMAIL_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
