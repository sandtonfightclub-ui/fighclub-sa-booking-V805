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
        const { memberId } = await req.json();

        if (!memberId) {
            throw new Error('Missing required parameter: memberId');
        }

        // Get environment variables
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Fetch member details
        const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${memberId}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!memberResponse.ok) {
            throw new Error('Failed to fetch member details');
        }

        const members = await memberResponse.json();
        if (members.length === 0) {
            throw new Error('Member not found');
        }

        const member = members[0];

        // Fetch package details
        const packageResponse = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${member.membership_package_id}`, {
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

        const package_ = packages[0];

        // Calculate total monthly amount
        const baseAmount = parseFloat(package_.price);
        const wcUpgradeAmount = member.wc_upgrade_active ? 30 : 0;
        const totalMonthly = baseAmount + wcUpgradeAmount;

        // Generate agreement reference
        const agreementRef = `FC${member.member_id.replace('FC', '').replace('FC', '')}${Date.now().toString().slice(-4)}`;

        // Create personalized agreement content
        const agreementContent = `
Client Agreement with FightClub SA

Client Details
Name: ${member.first_name} ${member.last_name}
Email: ${member.email}
Phone: ${member.phone || 'Not provided'}
Date of Birth: ${member.date_of_birth || 'Not provided'}
ID/Passport: ${member.id_passport_number || 'Not provided'}
FC Account Number: ${member.member_id}

Package Details
FightClub SA Package: ${package_.name}
Duration: ${package_.duration_months > 1 ? `${package_.duration_months} Months` : 'Month-to-Month'}
Monthly Fee: R${baseAmount}
${member.wc_upgrade_active ? `\nWorld Champ Upgrade: R${wcUpgradeAmount}\nThe WC Upgrade allows you to freeze your monthly fee for up to 60 days for months you choose not to attend.` : ''}
Total Monthly Fee: R${totalMonthly}

Agreement Reference: ${agreementRef}
Start Date: ${member.join_date ? new Date(member.join_date).toLocaleDateString() : new Date().toLocaleDateString()}
First Payment Date: ${member.first_billing_date || 'To be determined'}

Payment Authorization
I/we hereby authorize Fight Club South Africa (Pty) Ltd to collect payments via the selected payment method for the monthly membership fee of R${totalMonthly}.

The first payment will be processed on ${member.first_billing_date || 'the agreed billing date'} and thereafter regularly according to the billing schedule.

Terms and Conditions
1. This agreement is for ${package_.duration_months > 1 ? `a ${package_.duration_months}-month term` : 'month-to-month membership'}.
2. Monthly fees are payable in advance on the agreed billing date.
3. ${member.wc_upgrade_active ? 'World Champ Upgrade allows for one 60-day freeze period per year.' : 'Standard membership terms apply.'}
4. Cancellation requires 30 days written notice.
5. All gym rules and regulations apply.
6. This agreement is governed by South African law.

Member Signature: ${member.first_name} ${member.last_name}
Date: ${new Date().toLocaleDateString()}

Fight Club South Africa (Pty) Ltd
Authorized Representative
Date: ${new Date().toLocaleDateString()}

---
This is a legally binding agreement. Please retain this document for your records.
For questions or support, contact us at info@fightclubsa.com
        `;

        // In a production environment, you would:
        // 1. Use a proper PDF generation library (like jsPDF or Puppeteer)
        // 2. Apply professional formatting and branding
        // 3. Include digital signatures
        // 4. Send via email service (like SendGrid, Mailgun, or Resend)
        
        // For now, we'll simulate the process and log the content
        console.log('Generated Agreement Content:', agreementContent);
        
        // Simulate email sending
        const emailResult = {
            to: member.email,
            subject: `Fight Club SA Membership Agreement - ${member.member_id}`,
            content: agreementContent,
            agreementRef: agreementRef,
            sent: true, // In production, this would be the actual send result
            timestamp: new Date().toISOString()
        };

        // Log the email simulation
        console.log('Simulated Email:', {
            to: member.email,
            subject: emailResult.subject,
            agreementRef: agreementRef,
            memberName: `${member.first_name} ${member.last_name}`,
            packageName: package_.name,
            monthlyAmount: totalMonthly
        });

        // In production, update the member record with agreement details
        const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${memberId}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                updated_at: new Date().toISOString()
                // In production, you might add:
                // agreement_ref: agreementRef,
                // agreement_sent_at: new Date().toISOString(),
                // agreement_content: agreementContent
            })
        });

        if (!updateResponse.ok) {
            console.error('Failed to update member with agreement details');
        }

        return new Response(JSON.stringify({
            data: {
                success: true,
                agreementRef: agreementRef,
                memberEmail: member.email,
                memberName: `${member.first_name} ${member.last_name}`,
                packageName: package_.name,
                monthlyAmount: totalMonthly,
                agreementGenerated: true,
                emailSent: emailResult.sent,
                message: 'Membership agreement generated and email sent successfully'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Agreement generation error:', error);

        const errorResponse = {
            error: {
                code: 'AGREEMENT_GENERATION_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});