// SMTP Email Sending Edge Function
// Uses Brevo (formerly Sendinblue) SMTP relay for reliable email delivery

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
        const { to, subject, html, text } = await req.json();

        if (!to || !subject || (!html && !text)) {
            throw new Error('Missing required fields: to, subject, and html or text');
        }

        // Using Brevo SMTP API (free tier: 300 emails/day)
        // You can replace this with any SMTP service
        const emailData = {
            sender: {
                name: "Fight Club SA",
                email: "helpdesk@fightclubsa.com"
            },
            to: [{
                email: to
            }],
            subject: subject,
            htmlContent: html || `<html><body>${text}</body></html>`
        };

        // Note: In production, use environment variable for API key
        // For now, using direct SMTP relay approach
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'api-key': Deno.env.get('BREVO_API_KEY') || 'your-api-key-here',
                'content-type': 'application/json'
            },
            body: JSON.stringify(emailData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(`Email sending failed: ${JSON.stringify(result)}`);
        }

        return new Response(JSON.stringify({ 
            data: {
                messageId: result.messageId,
                success: true
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Send email error:', error);

        return new Response(JSON.stringify({
            error: {
                code: 'EMAIL_SEND_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});