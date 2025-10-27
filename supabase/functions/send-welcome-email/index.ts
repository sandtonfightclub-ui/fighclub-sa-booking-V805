interface WelcomeEmailRequest {
  memberData: {
    id: string
    member_number: string
    first_name: string
    last_name: string
    email: string
    package_name: string
    home_club: string
  }
  partnerData?: {
    first_name: string
    last_name: string
    email: string
  }
  bypassMode?: boolean
}

interface EmailTemplate {
  id: string
  template_name: string
  subject: string
  html_content: string
  text_content: string
  variables: string[]
}

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const { memberData, partnerData, bypassMode }: WelcomeEmailRequest = await req.json()

    // Validate required fields
    if (!memberData?.email || !memberData?.first_name) {
      return new Response(
        JSON.stringify({ 
          error: 'VALIDATION_ERROR', 
          message: 'Missing required member data: email, first_name' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Initialize Supabase using REST API
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // Get email templates using REST API
    let templates: EmailTemplate[] | null = null
    try {
      const templateResponse = await fetch(
        `${supabaseUrl}/rest/v1/email_templates?is_active=eq.true&select=*`,
        {
          headers: {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json'
          }
        }
      )
      
      if (templateResponse.ok) {
        templates = await templateResponse.json()
      } else {
        console.error('Template fetch error:', await templateResponse.text())
      }
    } catch (err) {
      console.error('Template fetch exception:', err)
    }

    // Find welcome email template
    const welcomeTemplate = templates?.find(t => t.template_name === 'member_welcome') as EmailTemplate | undefined
    
    // Prepare email content
    let subject: string
    let htmlContent: string
    let textContent: string

    if (welcomeTemplate) {
      // Use template with variable substitution
      const variables = {
        member_first_name: memberData.first_name,
        member_last_name: memberData.last_name,
        member_number: memberData.member_number,
        package_name: memberData.package_name,
        home_club: memberData.home_club,
        member_email: memberData.email,
        login_url: 'https://fightclubsa.co.za/member-portal',
        bypass_mode: bypassMode ? 'YES' : 'NO',
        current_date: new Date().toLocaleDateString('en-ZA')
      }

      subject = welcomeTemplate.subject
      htmlContent = welcomeTemplate.html_content
      textContent = welcomeTemplate.text_content

      // Replace variables in all content
      Object.entries(variables).forEach(([key, value]) => {
        const placeholder = `{{${key}}}`
        subject = subject.replace(new RegExp(placeholder, 'g'), value)
        htmlContent = htmlContent.replace(new RegExp(placeholder, 'g'), value)
        textContent = textContent.replace(new RegExp(placeholder, 'g'), value)
      })
    } else {
      // Default email content
      subject = `Welcome to FightClub SA, ${memberData.first_name}!`
      
      htmlContent = `
        <html>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #dc2626; margin-bottom: 10px;">Welcome to FightClub SA!</h1>
                <p style="color: #666; font-size: 18px;">Your membership is now active</p>
              </div>
              
              <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="color: #1f2937; margin-top: 0;">Membership Details</h2>
                <p><strong>Member Name:</strong> ${memberData.first_name} ${memberData.last_name}</p>
                <p><strong>Member Number:</strong> ${memberData.member_number}</p>
                <p><strong>Package:</strong> ${memberData.package_name}</p>
                <p><strong>Home Club:</strong> ${memberData.home_club}</p>
                <p><strong>Email:</strong> ${memberData.email}</p>
              </div>
              
              ${bypassMode ? `
              <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #3b82f6;">
                <p style="margin: 0; color: #1e40af;"><strong>Testing Mode:</strong> This registration was completed in bypass mode for testing purposes.</p>
              </div>
              ` : ''}
              
              <div style="margin-bottom: 20px;">
                <h3 style="color: #1f2937;">Next Steps:</h3>
                <ul style="color: #4b5563;">
                  <li>Download the FightClub SA app from your app store</li>
                  <li>Log in with your email address: ${memberData.email}</li>
                  <li>Book your first session at ${memberData.home_club}</li>
                  <li>Visit any FightClub SA location with your membership</li>
                </ul>
              </div>
              
              <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                <p style="color: #6b7280; font-size: 14px;">Need help? Contact us at support@fightclubsa.co.za</p>
                <p style="color: #6b7280; font-size: 14px;">© 2025 FightClub SA. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `
      
      textContent = `
Welcome to FightClub SA, ${memberData.first_name}!

Your membership is now active.

Membership Details:
- Member Name: ${memberData.first_name} ${memberData.last_name}
- Member Number: ${memberData.member_number}
- Package: ${memberData.package_name}
- Home Club: ${memberData.home_club}
- Email: ${memberData.email}

${bypassMode ? 'Testing Mode: This registration was completed in bypass mode for testing purposes.\n\n' : ''}
Next Steps:
1. Download the FightClub SA app from your app store
2. Log in with your email address: ${memberData.email}
3. Book your first session at ${memberData.home_club}
4. Visit any FightClub SA location with your membership

Need help? Contact us at support@fightclubsa.co.za

© 2025 FightClub SA. All rights reserved.
      `
    }

    // In a real implementation, you would send the email using a service like SendGrid, Mailgun, etc.
    // For this bypass/testing implementation, we'll simulate email sending
    
    console.log('📧 SIMULATED EMAIL SEND:')
    console.log('To:', memberData.email)
    console.log('Subject:', subject)
    console.log('Content Length:', htmlContent.length, 'characters')
    
    // Log email in database for tracking
    const emailLogEntry = {
      recipient_email: memberData.email,
      recipient_name: `${memberData.first_name} ${memberData.last_name}`,
      email_type: 'member_welcome',
      subject: subject,
      status: 'simulated_sent',
      member_id: memberData.id,
      template_used: welcomeTemplate?.template_name || 'default',
      sent_at: new Date().toISOString(),
      bypass_mode: bypassMode || false
    }

    // Try to log the email, but don't fail if logging fails
    try {
      await fetch(
        `${supabaseUrl}/rest/v1/email_logs`,
        {
          method: 'POST',
          headers: {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify(emailLogEntry)
        }
      )
    } catch (logError) {
      console.warn('Email logging failed:', logError)
    }

    // Send partner notification if partner data is provided
    if (partnerData?.email) {
      const partnerSubject = `You've been added to a FightClub SA duo membership`
      const partnerContent = `
Hi ${partnerData.first_name},

${memberData.first_name} ${memberData.last_name} has added you as their partner for a FightClub SA duo membership.

Membership Details:
- Primary Member: ${memberData.first_name} ${memberData.last_name}
- Member Number: ${memberData.member_number}
- Package: ${memberData.package_name}
- Home Club: ${memberData.home_club}

Next Steps:
1. Download the FightClub SA app
2. Create your account using this email address
3. Your access will be linked to the primary membership

Welcome to the FightClub SA family!

Contact support@fightclubsa.co.za if you have any questions.
      `
      
      console.log('📧 SIMULATED PARTNER EMAIL SEND:')
      console.log('To:', partnerData.email)
      console.log('Subject:', partnerSubject)
      
      // Log partner email
      try {
        await fetch(
          `${supabaseUrl}/rest/v1/email_logs`,
          {
            method: 'POST',
            headers: {
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'Content-Type': 'application/json',
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
              recipient_email: partnerData.email,
              recipient_name: `${partnerData.first_name} ${partnerData.last_name}`,
              email_type: 'partner_notification',
              subject: partnerSubject,
              status: 'simulated_sent',
              member_id: memberData.id,
              template_used: 'default_partner',
              sent_at: new Date().toISOString(),
              bypass_mode: bypassMode || false
            })
          }
        )
      } catch (logError) {
        console.warn('Partner email logging failed:', logError)
      }
    }

    // Return success response
    const result = {
      success: true,
      message: 'Welcome emails sent successfully',
      data: {
        primary_email: {
          recipient: memberData.email,
          subject: subject,
          status: 'simulated_sent',
          template_used: welcomeTemplate?.template_name || 'default'
        },
        partner_email: partnerData ? {
          recipient: partnerData.email,
          subject: `You've been added to a FightClub SA duo membership`,
          status: 'simulated_sent',
          template_used: 'default_partner'
        } : null,
        simulation_mode: true,
        bypass_mode: bypassMode || false
      }
    }

    return new Response(
      JSON.stringify(result),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Welcome email sending error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'EMAIL_SEND_ERROR', 
        message: 'Failed to send welcome emails',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
