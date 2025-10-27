-- Migration: create_members_and_email_templates
-- Created at: 1760090009

-- Create members table with comprehensive fields
CREATE TABLE IF NOT EXISTS members (
  id SERIAL PRIMARY KEY,
  member_id VARCHAR(50) UNIQUE NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  date_of_birth DATE,
  id_passport_number VARCHAR(50),
  is_passport_holder BOOLEAN DEFAULT FALSE,
  home_club VARCHAR(100),
  
  -- Package Information
  package_id VARCHAR(50) REFERENCES packages(id),
  package_name VARCHAR(200),
  monthly_amount DECIMAL(10,2),
  billing_frequency VARCHAR(20),
  duration_months INTEGER,
  world_champ_upgrade BOOLEAN DEFAULT FALSE,
  
  -- Payment Information
  payment_method VARCHAR(20), -- 'card' or 'debit_order'
  payment_status VARCHAR(20) DEFAULT 'bypassed', -- 'pending', 'active', 'failed', 'bypassed'
  debit_date INTEGER,
  first_billing_date DATE,
  
  -- Bank Details
  bank_name VARCHAR(100),
  bank_branch VARCHAR(10),
  bank_account_type VARCHAR(20),
  account_holder_name VARCHAR(200),
  
  -- Card Details (last 4 only for security)
  cardholder_name VARCHAR(200),
  card_last_four VARCHAR(4),
  
  -- Contact Information
  emergency_contact_name VARCHAR(200),
  emergency_contact_phone VARCHAR(20),
  
  -- Parental Consent (for under 18)
  parent_guardian_first_name VARCHAR(100),
  parent_guardian_last_name VARCHAR(100),
  parent_guardian_email VARCHAR(255),
  parent_guardian_phone VARCHAR(20),
  parent_guardian_id_number VARCHAR(50),
  parent_guardian_relationship VARCHAR(50),
  
  -- Agreement and Preferences
  satisfaction_guarantee_agreed BOOLEAN DEFAULT FALSE,
  how_did_you_hear VARCHAR(100),
  signature_data TEXT,
  
  -- Billing Address
  billing_address TEXT,
  billing_city VARCHAR(100),
  billing_postal_code VARCHAR(20),
  billing_country VARCHAR(100) DEFAULT 'South Africa',
  
  -- Status and Tracking
  member_status VARCHAR(20) DEFAULT 'active', -- 'active', 'suspended', 'cancelled'
  email_verified BOOLEAN DEFAULT FALSE,
  
  -- Partner/Duo Information
  is_partner_account BOOLEAN DEFAULT FALSE,
  primary_member_id VARCHAR(50),
  generated_password VARCHAR(100), -- For partner accounts
  
  -- Location and Metadata
  location_data JSONB,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create email templates table
CREATE TABLE IF NOT EXISTS email_templates (
  id SERIAL PRIMARY KEY,
  template_name VARCHAR(100) UNIQUE NOT NULL,
  template_type VARCHAR(50) NOT NULL, -- 'member_welcome', 'partner_welcome', 'general'
  subject VARCHAR(255) NOT NULL,
  html_content TEXT NOT NULL,
  text_content TEXT,
  variables JSONB, -- Available variables for the template
  is_active BOOLEAN DEFAULT TRUE,
  created_by VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create email logs table
CREATE TABLE IF NOT EXISTS email_logs (
  id SERIAL PRIMARY KEY,
  member_id VARCHAR(50) REFERENCES members(member_id),
  template_id INTEGER REFERENCES email_templates(id),
  recipient_email VARCHAR(255) NOT NULL,
  subject VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'bounced'
  error_message TEXT,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_members_email ON members(email);
CREATE INDEX IF NOT EXISTS idx_members_member_id ON members(member_id);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(member_status);
CREATE INDEX IF NOT EXISTS idx_members_payment_status ON members(payment_status);
CREATE INDEX IF NOT EXISTS idx_email_logs_member_id ON email_logs(member_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_status ON email_logs(status);

-- Insert default email templates
INSERT INTO email_templates (template_name, template_type, subject, html_content, text_content, variables) VALUES
(
  'member_welcome',
  'member_welcome',
  'Welcome to Fight Club SA - {{memberName}}!',
  '<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Fight Club SA</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #000000; color: #ffffff; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #dc2626; padding: 30px; text-align: center; }
        .logo { font-size: 28px; font-weight: bold; color: #ffffff; }
        .content { background-color: #1f1f1f; padding: 40px 30px; }
        .highlight { color: #dc2626; font-weight: bold; }
        .package-info { background-color: #2d2d2d; padding: 20px; margin: 20px 0; border-left: 4px solid #dc2626; }
        .footer { background-color: #0f0f0f; padding: 30px; text-align: center; font-size: 14px; color: #999999; }
        .button { background-color: #dc2626; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">FIGHT CLUB SA</div>
            <div style="font-size: 16px; margin-top: 10px;">WELCOME TO THE CLUB</div>
        </div>
        
        <div class="content">
            <h1>Welcome {{memberName}}!</h1>
            <p>Congratulations on joining Fight Club SA! Your membership has been successfully created and you are now part of our elite fighting community.</p>
            
            <div class="package-info">
                <h3 class="highlight">Your Membership Details:</h3>
                <p><strong>Package:</strong> {{packageName}}</p>
                <p><strong>Monthly Amount:</strong> R{{monthlyAmount}}</p>
                <p><strong>Home Club:</strong> {{homeClub}}</p>
                <p><strong>Member ID:</strong> {{memberId}}</p>
                {{#firstBillingDate}}<p><strong>First Billing Date:</strong> {{firstBillingDate}}</p>{{/firstBillingDate}}
            </div>
            
            <h3>What happens next?</h3>
            <ul>
                <li>Visit your selected home club to complete your orientation</li>
                <li>Download the Fight Club SA app to book sessions</li>
                <li>Attend your first class within 7 days to activate your membership</li>
                <li>Take advantage of our 7-day satisfaction guarantee</li>
            </ul>
            
            <div style="text-align: center; margin: 30px 0;">
                <a href="https://fightclubsa.co.za/member-portal" class="button">Access Member Portal</a>
            </div>
            
            <p><strong class="highlight">Remember:</strong> The first rule of Fight Club SA is... there are no limits to what you can achieve!</p>
        </div>
        
        <div class="footer">
            <p>Fight Club SA | Building Champions Since Day One</p>
            <p>For support, visit our website or contact your home club directly.</p>
        </div>
    </div>
</body>
</html>',
  'Welcome {{memberName}}!

Congratulations on joining Fight Club SA! Your membership has been successfully created.

Your Membership Details:
- Package: {{packageName}}
- Monthly Amount: R{{monthlyAmount}}
- Home Club: {{homeClub}}
- Member ID: {{memberId}}
{{#firstBillingDate}}- First Billing Date: {{firstBillingDate}}{{/firstBillingDate}}

What happens next?
1. Visit your selected home club to complete your orientation
2. Download the Fight Club SA app to book sessions
3. Attend your first class within 7 days to activate your membership
4. Take advantage of our 7-day satisfaction guarantee

Access your member portal: https://fightclubsa.co.za/member-portal

Remember: The first rule of Fight Club SA is... there are no limits to what you can achieve!

Fight Club SA | Building Champions Since Day One',
  '{"memberName": "Member first and last name", "packageName": "Selected package name", "monthlyAmount": "Monthly fee amount", "homeClub": "Selected home club", "memberId": "Unique member ID", "firstBillingDate": "First billing date (optional)"}'::jsonb
),
(
  'partner_welcome',
  'partner_welcome',
  'Your Fight Club SA Partner Account - {{partnerName}}',
  '<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fight Club SA Partner Account</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #000000; color: #ffffff; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #dc2626; padding: 30px; text-align: center; }
        .logo { font-size: 28px; font-weight: bold; color: #ffffff; }
        .content { background-color: #1f1f1f; padding: 40px 30px; }
        .highlight { color: #dc2626; font-weight: bold; }
        .credentials { background-color: #2d2d2d; padding: 20px; margin: 20px 0; border-left: 4px solid #dc2626; border-radius: 4px; }
        .footer { background-color: #0f0f0f; padding: 30px; text-align: center; font-size: 14px; color: #999999; }
        .button { background-color: #dc2626; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 10px 0; }
        .warning { background-color: #b45309; padding: 15px; margin: 20px 0; border-radius: 4px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">FIGHT CLUB SA</div>
            <div style="font-size: 16px; margin-top: 10px;">PARTNER ACCOUNT CREATED</div>
        </div>
        
        <div class="content">
            <h1>Welcome {{partnerName}}!</h1>
            <p>Your partner account for Fight Club SA has been created by {{primaryMemberName}}. You are now part of our elite fighting community!</p>
            
            <div class="credentials">
                <h3 class="highlight">Your Login Credentials:</h3>
                <p><strong>Email:</strong> {{partnerEmail}}</p>
                <p><strong>Temporary Password:</strong> <code style="background-color: #000; padding: 2px 6px; border-radius: 3px;">{{temporaryPassword}}</code></p>
                <p><strong>Member ID:</strong> {{partnerMemberId}}</p>
            </div>
            
            <div class="warning">
                <strong>Important:</strong> Please change your password immediately after your first login for security.
            </div>
            
            <div class="package-info" style="background-color: #2d2d2d; padding: 20px; margin: 20px 0; border-left: 4px solid #dc2626;">
                <h3 class="highlight">Shared Membership Details:</h3>
                <p><strong>Package:</strong> {{packageName}}</p>
                <p><strong>Primary Member:</strong> {{primaryMemberName}}</p>
                <p><strong>Home Club:</strong> {{homeClub}}</p>
            </div>
            
            <h3>Getting Started:</h3>
            <ul>
                <li>Log in to your member portal using the credentials above</li>
                <li>Change your temporary password immediately</li>
                <li>Visit your home club for orientation</li>
                <li>Download the Fight Club SA app to book sessions</li>
                <li>Coordinate with {{primaryMemberName}} for shared session bookings</li>
            </ul>
            
            <div style="text-align: center; margin: 30px 0;">
                <a href="https://fightclubsa.co.za/member-portal" class="button">Login to Member Portal</a>
            </div>
        </div>
        
        <div class="footer">
            <p>Fight Club SA | Building Champions Since Day One</p>
            <p>For support, contact {{primaryMemberName}} or visit our website.</p>
        </div>
    </div>
</body>
</html>',
  'Welcome {{partnerName}}!

Your partner account for Fight Club SA has been created by {{primaryMemberName}}.

Your Login Credentials:
- Email: {{partnerEmail}}
- Temporary Password: {{temporaryPassword}}
- Member ID: {{partnerMemberId}}

IMPORTANT: Please change your password immediately after your first login.

Shared Membership Details:
- Package: {{packageName}}
- Primary Member: {{primaryMemberName}}
- Home Club: {{homeClub}}

Getting Started:
1. Log in to your member portal using the credentials above
2. Change your temporary password immediately
3. Visit your home club for orientation
4. Download the Fight Club SA app to book sessions
5. Coordinate with {{primaryMemberName}} for shared session bookings

Login to Member Portal: https://fightclubsa.co.za/member-portal

Fight Club SA | Building Champions Since Day One',
  '{"partnerName": "Partner first and last name", "partnerEmail": "Partner email address", "temporaryPassword": "Generated temporary password", "partnerMemberId": "Partner member ID", "packageName": "Selected package name", "primaryMemberName": "Primary member name", "homeClub": "Selected home club"}'::jsonb
);

-- Add RLS policies for email templates (admin only)
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;

-- Policies will be added separately for admin access;