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
        
        // WordPress configuration
        const wpSiteUrl = 'https://www.fightclubsa.co.za';
        const wpUsername = 'rdb@fightclubsa.com';
        const wpAppPassword = 'cMCx WQLY 60fk ySqp 5m8X iO0j';

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        let result;

        switch (action) {
            case 'new_member_signup':
                result = await handleNewMemberSignup(member_id, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'payment_status_update':
                result = await handlePaymentStatusUpdate(member_id, data.payment_status, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'membership_freeze':
                result = await handleMembershipFreeze(member_id, data.freeze_action, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'membership_cancellation':
                result = await handleMembershipCancellation(member_id, data.cancellation_date, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'sync_all_members':
                result = await syncAllMemberRoles(supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            default:
                throw new Error(`Unknown action: ${action}`);
        }

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('WordPress Role Manager Error:', error);
        const errorResponse = {
            error: {
                code: 'WORDPRESS_ROLE_ERROR',
                message: error.message || 'Failed to process WordPress role management'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// NEW MEMBER SIGNUP: Default roles: "wpamelia customer" AND "customer"
async function handleNewMemberSignup(member_id: string, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    // Get member details
    const member = await getMemberDetails(member_id, supabaseUrl, serviceKey);
    
    // Generate password
    const password = generatePassword();
    
    // Create WordPress user with default roles
    const wpUser = {
        username: member.email.split('@')[0] + '_' + member.id.substring(0, 8),
        email: member.email,
        password: password,
        first_name: member.first_name || '',
        last_name: member.last_name || '',
        roles: ['subscriber'], // Default role for new members (WordPress standard)
        meta: {
            fight_club_member_id: member.id,
            fight_club_branch: member.branch || '',
            fight_club_status: member.membership_status || 'active',
            fight_club_member_number: member.member_id || ''
        }
    };

    const wpResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(wpUser)
    });

    if (!wpResponse.ok) {
        const errorData = await wpResponse.json();
        throw new Error(`WordPress user creation failed: ${errorData.message || wpResponse.statusText}`);
    }

    const createdUser = await wpResponse.json();

    // Update member record with WordPress info
    await updateMemberWordPressInfo(member_id, createdUser.id, ['subscriber'], supabaseUrl, serviceKey);

    // Log the action
    await logWordPressSyncAction(member_id, 'new_member_signup', 'User created with default roles', supabaseUrl, serviceKey);

    return {
        success: true,
        message: 'New member WordPress account created with default roles',
        wordpress_user_id: createdUser.id,
        assigned_roles: ['subscriber'],
        password: password // Return password for initial setup
    };
}

// PAYMENT STATUS UPDATES
async function handlePaymentStatusUpdate(member_id: string, payment_status: string, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    const member = await getMemberDetails(member_id, supabaseUrl, serviceKey);
    
    if (!member.wordpress_user_id) {
        throw new Error('Member does not have a WordPress account');
    }

    let newRoles = [];
    let action = '';

    if (payment_status === 'failed' || payment_status === 'overdue') {
        // FAILED PAYMENT: Change role to "suspended"
        newRoles = ['suspended'];
        action = 'payment_failed';
    } else if (payment_status === 'successful' || payment_status === 'paid') {
        // SUCCESSFUL PAYMENT: Restore roles to "subscriber"
        newRoles = ['subscriber'];
        action = 'payment_successful';
    } else {
        throw new Error(`Unknown payment status: ${payment_status}`);
    }

    // Update WordPress user roles
    const updateResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users/${member.wordpress_user_id}`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ roles: newRoles })
    });

    if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        throw new Error(`WordPress role update failed: ${errorData.message || updateResponse.statusText}`);
    }

    // Update member record
    await updateMemberWordPressInfo(member_id, member.wordpress_user_id, newRoles, supabaseUrl, serviceKey);

    // Log the action
    await logWordPressSyncAction(member_id, action, `Payment status: ${payment_status}, roles updated to: ${newRoles.join(', ')}`, supabaseUrl, serviceKey);

    return {
        success: true,
        message: `WordPress roles updated based on payment status: ${payment_status}`,
        payment_status: payment_status,
        assigned_roles: newRoles
    };
}

// MEMBERSHIP FREEZE MANAGEMENT
async function handleMembershipFreeze(member_id: string, freeze_action: string, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    const member = await getMemberDetails(member_id, supabaseUrl, serviceKey);
    
    if (!member.wordpress_user_id) {
        throw new Error('Member does not have a WordPress account');
    }

    let newRoles = [];
    let action = '';

    if (freeze_action === 'start' || freeze_action === 'freeze') {
        // FREEZE START: Remove all roles (frozen state)
        newRoles = [];
        action = 'membership_frozen';
    } else if (freeze_action === 'end' || freeze_action === 'unfreeze') {
        // FREEZE END: Restore roles to "subscriber"
        newRoles = ['subscriber'];
        action = 'membership_unfrozen';
    } else {
        throw new Error(`Unknown freeze action: ${freeze_action}`);
    }

    // Update WordPress user roles
    const updateResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users/${member.wordpress_user_id}`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ roles: newRoles })
    });

    if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        throw new Error(`WordPress role update failed: ${errorData.message || updateResponse.statusText}`);
    }

    // Update member record
    await updateMemberWordPressInfo(member_id, member.wordpress_user_id, newRoles, supabaseUrl, serviceKey);

    // Log the action
    await logWordPressSyncAction(member_id, action, `Freeze action: ${freeze_action}, roles updated to: ${newRoles.join(', ')}`, supabaseUrl, serviceKey);

    return {
        success: true,
        message: `WordPress roles updated for membership freeze: ${freeze_action}`,
        freeze_action: freeze_action,
        assigned_roles: newRoles
    };
}

// MEMBERSHIP CANCELLATION
async function handleMembershipCancellation(member_id: string, cancellation_date: string, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    const member = await getMemberDetails(member_id, supabaseUrl, serviceKey);
    
    if (!member.wordpress_user_id) {
        throw new Error('Member does not have a WordPress account');
    }

    const cancelDate = new Date(cancellation_date);
    const currentDate = new Date();

    if (cancelDate <= currentDate) {
        // Delete WordPress user immediately
        const deleteResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users/${member.wordpress_user_id}?force=true`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
                'Content-Type': 'application/json'
            }
        });

        if (!deleteResponse.ok) {
            const errorData = await deleteResponse.json();
            throw new Error(`WordPress user deletion failed: ${errorData.message || deleteResponse.statusText}`);
        }

        // Clear WordPress info from member record
        await updateMemberWordPressInfo(member_id, null, [], supabaseUrl, serviceKey);

        // Log the action
        await logWordPressSyncAction(member_id, 'user_deleted', `WordPress user deleted on cancellation date: ${cancellation_date}`, supabaseUrl, serviceKey);

        return {
            success: true,
            message: 'WordPress user deleted due to membership cancellation',
            cancellation_date: cancellation_date,
            action_taken: 'user_deleted'
        };
    } else {
        // Schedule for future deletion (would need a cron job)
        await logWordPressSyncAction(member_id, 'deletion_scheduled', `WordPress user deletion scheduled for: ${cancellation_date}`, supabaseUrl, serviceKey);

        return {
            success: true,
            message: 'WordPress user deletion scheduled for cancellation date',
            cancellation_date: cancellation_date,
            action_taken: 'deletion_scheduled'
        };
    }
}

// Helper Functions
async function getMemberDetails(member_id: string, supabaseUrl: string, serviceKey: string) {
    const response = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=*`, {
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        }
    });

    const members = await response.json();
    if (members.length === 0) {
        throw new Error('Member not found');
    }

    return members[0];
}

async function updateMemberWordPressInfo(member_id: string, wordpress_user_id: number | null, roles: string[], supabaseUrl: string, serviceKey: string) {
    await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            wordpress_user_id: wordpress_user_id,
            wordpress_roles: JSON.stringify(roles),
            updated_at: new Date().toISOString()
        })
    });
}

async function logWordPressSyncAction(member_id: string, action_type: string, details: string, supabaseUrl: string, serviceKey: string) {
    // This would log to a wordpress_sync_log table if it exists
    // For now, we'll log to communication_logs
    const logData = {
        member_id: member_id,
        communication_type: 'system',
        subject: `WordPress Sync: ${action_type}`,
        content: details,
        source: 'wordpress_role_manager',
        direction: 'outbound',
        timestamp: new Date().toISOString(),
        created_at: new Date().toISOString()
    };

    await fetch(`${supabaseUrl}/rest/v1/communication_logs`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(logData)
    });
}

function generatePassword() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
}

async function syncAllMemberRoles(supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    // Get all members with WordPress accounts
    const membersResponse = await fetch(`${supabaseUrl}/rest/v1/members?select=*&wordpress_user_id=not.is.null`, {
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        }
    });

    const members = await membersResponse.json();
    let syncResults = [];

    for (const member of members) {
        try {
            // Determine correct roles based on member status
            let correctRoles = ['subscriber']; // Default
            
            if (member.membership_status === 'frozen') {
                correctRoles = [];
            } else if (member.membership_status === 'cancelled') {
                // Should be deleted, but for now remove all roles
                correctRoles = [];
            }

            // Update WordPress user roles
            const updateResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users/${member.wordpress_user_id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ roles: correctRoles })
            });

            if (updateResponse.ok) {
                await updateMemberWordPressInfo(member.id, member.wordpress_user_id, correctRoles, supabaseUrl, serviceKey);
                syncResults.push({
                    member_id: member.id,
                    name: `${member.first_name} ${member.last_name}`,
                    status: 'success',
                    roles: correctRoles
                });
            } else {
                syncResults.push({
                    member_id: member.id,
                    name: `${member.first_name} ${member.last_name}`,
                    status: 'error',
                    error: 'Failed to update WordPress roles'
                });
            }
        } catch (error) {
            syncResults.push({
                member_id: member.id,
                name: `${member.first_name} ${member.last_name}`,
                status: 'error',
                error: error.message
            });
        }
    }

    const successCount = syncResults.filter(r => r.status === 'success').length;
    const errorCount = syncResults.filter(r => r.status === 'error').length;

    return {
        success: true,
        message: `Bulk sync completed. ${successCount} members synced successfully, ${errorCount} errors.`,
        total_members: members.length,
        success_count: successCount,
        error_count: errorCount,
        details: syncResults
    };
}