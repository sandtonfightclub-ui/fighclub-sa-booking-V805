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
        const { action, member_id, data } = await req.json();
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        let result;

        switch (action) {
            case 'freeze_membership':
                result = await freezeMembership(member_id, data, supabaseUrl, supabaseServiceKey);
                break;
            case 'cancel_membership':
                result = await cancelMembership(member_id, data, supabaseUrl, supabaseServiceKey);
                break;
            case 'change_package':
                result = await changePackage(member_id, data, supabaseUrl, supabaseServiceKey);
                break;
            case 'reactivate_membership':
                result = await reactivateMembership(member_id, data, supabaseUrl, supabaseServiceKey);
                break;
            case 'update_member_profile':
                result = await updateMemberProfile(member_id, data, supabaseUrl, supabaseServiceKey);
                break;
            default:
                throw new Error(`Unknown action: ${action}`);
        }

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Enhanced Member Manager Error:', error);
        const errorResponse = {
            error: {
                code: 'MEMBER_MANAGEMENT_ERROR',
                message: error.message || 'Failed to process member management action'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

async function freezeMembership(member_id: string, data: any, supabaseUrl: string, serviceKey: string) {
    const { freeze_until_date, reason } = data;
    
    // Update member status to frozen
    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            membership_status: 'frozen',
            freeze_end_date: freeze_until_date,
            updated_at: new Date().toISOString()
        })
    });

    if (!updateResponse.ok) {
        throw new Error('Failed to freeze membership');
    }

    // Log the package change history
    await logPackageChange(member_id, 'freeze', reason || 'Membership frozen', supabaseUrl, serviceKey);

    return { success: true, message: 'Membership frozen successfully' };
}

async function cancelMembership(member_id: string, data: any, supabaseUrl: string, serviceKey: string) {
    const { cancellation_date, reason, refund_amount } = data;
    
    // Update member status to cancelled
    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            membership_status: 'cancelled',
            cancellation_date: cancellation_date || new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
    });

    if (!updateResponse.ok) {
        throw new Error('Failed to cancel membership');
    }

    // Cancel all pending invoices for this member
    await fetch(`${supabaseUrl}/rest/v1/invoices?member_id=eq.${member_id}&status=eq.pending`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            status: 'cancelled',
            updated_at: new Date().toISOString()
        })
    });

    // Log the cancellation
    await logPackageChange(member_id, 'cancel', `${reason || 'Membership cancelled'}${refund_amount ? ` - Refund: R${refund_amount}` : ''}`, supabaseUrl, serviceKey);

    return { success: true, message: 'Membership cancelled successfully' };
}

async function changePackage(member_id: string, data: any, supabaseUrl: string, serviceKey: string) {
    const { new_package_id, effective_date, reason } = data;
    
    // Get current member details
    const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=*`, {
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        }
    });

    const members = await memberResponse.json();
    if (members.length === 0) {
        throw new Error('Member not found');
    }

    const member = members[0];
    const old_package_id = member.membership_package_id;

    // Get new package details
    const packageResponse = await fetch(`${supabaseUrl}/rest/v1/membership_packages?id=eq.${new_package_id}&select=*`, {
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        }
    });

    const packages = await packageResponse.json();
    if (packages.length === 0) {
        throw new Error('New package not found');
    }

    const newPackage = packages[0];

    // Update member's package
    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            membership_package_id: new_package_id,
            updated_at: new Date().toISOString()
        })
    });

    if (!updateResponse.ok) {
        throw new Error('Failed to update member package');
    }

    // Log the package change
    await logPackageChange(member_id, 'package_change', `${reason || 'Package changed'} - From package ${old_package_id} to ${new_package_id}`, supabaseUrl, serviceKey);

    // Generate new invoices for the new package if needed
    // This would call the pre-generate-invoices function
    const invoiceResponse = await fetch(`${supabaseUrl}/functions/v1/pre-generate-invoices`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            member_id: member_id,
            package_id: new_package_id,
            start_date: effective_date || new Date().toISOString()
        })
    });

    return { 
        success: true, 
        message: 'Package changed successfully',
        new_package: newPackage ? newPackage.name : 'Unknown Package',
        effective_date: effective_date || new Date().toISOString()
    };
}

async function reactivateMembership(member_id: string, data: any, supabaseUrl: string, serviceKey: string) {
    const { reactivation_date, reason } = data;
    
    // Update member status to active
    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            membership_status: 'active',
            freeze_end_date: null,
            updated_at: new Date().toISOString()
        })
    });

    if (!updateResponse.ok) {
        throw new Error('Failed to reactivate membership');
    }

    // Log the reactivation
    await logPackageChange(member_id, 'reactivate', reason || 'Membership reactivated', supabaseUrl, serviceKey);

    return { success: true, message: 'Membership reactivated successfully' };
}

async function updateMemberProfile(member_id: string, data: any, supabaseUrl: string, serviceKey: string) {
    // Update member profile with provided data
    const updateData = {
        ...data,
        updated_at: new Date().toISOString()
    };

    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
    });

    if (!updateResponse.ok) {
        throw new Error('Failed to update member profile');
    }

    return { success: true, message: 'Member profile updated successfully' };
}

async function logPackageChange(member_id: string, action: string, details: string, supabaseUrl: string, serviceKey: string) {
    const changeLog = {
        member_id: member_id,
        reason: details,
        notes: `Action: ${action}`,
        change_date: new Date().toISOString(),
        changed_by: 'system' // Could be updated to include admin user info
    };

    await fetch(`${supabaseUrl}/rest/v1/package_change_history`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(changeLog)
    });
}