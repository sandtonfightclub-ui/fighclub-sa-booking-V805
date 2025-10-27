-- Migration: create_email_system_tables
-- Created at: 1760090982

-- Create email_logs table
CREATE TABLE IF NOT EXISTS email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email VARCHAR(255) NOT NULL,
  recipient_name VARCHAR(255),
  email_type VARCHAR(100) NOT NULL,
  subject TEXT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  member_id UUID REFERENCES members(id),
  template_used VARCHAR(100),
  sent_at TIMESTAMP DEFAULT NOW(),
  error_message TEXT,
  bypass_mode BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_email_logs_member_id ON email_logs(member_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_status ON email_logs(status);
CREATE INDEX IF NOT EXISTS idx_email_logs_email_type ON email_logs(email_type);

-- Insert default email templates
INSERT INTO email_templates (template_name, subject, html_content, text_content, variables, is_active, created_at) VALUES
(
  'member_welcome',
  'Welcome to FightClub SA, {{member_first_name}}!',
  '<html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #dc2626; margin-bottom: 10px;">Welcome to FightClub SA!</h1>
          <p style="color: #666; font-size: 18px;">Your membership is now active</p>
        </div>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #1f2937; margin-top: 0;">Membership Details</h2>
          <p><strong>Member Name:</strong> {{member_first_name}} {{member_last_name}}</p>
          <p><strong>Member Number:</strong> {{member_number}}</p>
          <p><strong>Package:</strong> {{package_name}}</p>
          <p><strong>Home Club:</strong> {{home_club}}</p>
          <p><strong>Email:</strong> {{member_email}}</p>
        </div>
        
        <div style="margin-bottom: 20px;">
          <h3 style="color: #1f2937;">Next Steps:</h3>
          <ul style="color: #4b5563;">
            <li>Download the FightClub SA app from your app store</li>
            <li>Log in with your email address: {{member_email}}</li>
            <li>Book your first session at {{home_club}}</li>
            <li>Visit any FightClub SA location with your membership</li>
          </ul>
        </div>
        
        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 14px;">Need help? Contact us at support@fightclubsa.co.za</p>
          <p style="color: #6b7280; font-size: 14px;">© 2025 FightClub SA. All rights reserved.</p>
        </div>
      </div>
    </body>
  </html>',
  'Welcome to FightClub SA, {{member_first_name}}!

Your membership is now active.

Membership Details:
- Member Name: {{member_first_name}} {{member_last_name}}
- Member Number: {{member_number}}
- Package: {{package_name}}
- Home Club: {{home_club}}
- Email: {{member_email}}

Next Steps:
1. Download the FightClub SA app from your app store
2. Log in with your email address: {{member_email}}
3. Book your first session at {{home_club}}
4. Visit any FightClub SA location with your membership

Need help? Contact us at support@fightclubsa.co.za

© 2025 FightClub SA. All rights reserved.',
  ARRAY['member_first_name', 'member_last_name', 'member_number', 'package_name', 'home_club', 'member_email', 'login_url', 'current_date'],
  TRUE,
  NOW()
);

-- Insert partner notification template
INSERT INTO email_templates (template_name, subject, html_content, text_content, variables, is_active, created_at) VALUES
(
  'partner_notification',
  'You''ve been added to a FightClub SA duo membership',
  '<html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #dc2626; margin-bottom: 10px;">Welcome to FightClub SA!</h1>
          <p style="color: #666; font-size: 18px;">You''ve been added as a partner member</p>
        </div>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #1f2937; margin-top: 0;">Membership Details</h2>
          <p>{{member_first_name}} {{member_last_name}} has added you as their partner for a FightClub SA duo membership.</p>
          <p><strong>Primary Member:</strong> {{member_first_name}} {{member_last_name}}</p>
          <p><strong>Member Number:</strong> {{member_number}}</p>
          <p><strong>Package:</strong> {{package_name}}</p>
          <p><strong>Home Club:</strong> {{home_club}}</p>
        </div>
        
        <div style="margin-bottom: 20px;">
          <h3 style="color: #1f2937;">Next Steps:</h3>
          <ul style="color: #4b5563;">
            <li>Download the FightClub SA app</li>
            <li>Create your account using this email address</li>
            <li>Your access will be linked to the primary membership</li>
            <li>Start training at any FightClub SA location</li>
          </ul>
        </div>
        
        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 14px;">Contact support@fightclubsa.co.za if you have any questions.</p>
          <p style="color: #6b7280; font-size: 14px;">© 2025 FightClub SA. All rights reserved.</p>
        </div>
      </div>
    </body>
  </html>',
  'You''ve been added to a FightClub SA duo membership

{{member_first_name}} {{member_last_name}} has added you as their partner for a FightClub SA duo membership.

Membership Details:
- Primary Member: {{member_first_name}} {{member_last_name}}
- Member Number: {{member_number}}
- Package: {{package_name}}
- Home Club: {{home_club}}

Next Steps:
1. Download the FightClub SA app
2. Create your account using this email address
3. Your access will be linked to the primary membership
4. Start training at any FightClub SA location

Contact support@fightclubsa.co.za if you have any questions.

© 2025 FightClub SA. All rights reserved.',
  ARRAY['member_first_name', 'member_last_name', 'member_number', 'package_name', 'home_club'],
  TRUE,
  NOW()
);;