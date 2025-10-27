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
        const { action, member_id, member_data } = await req.json();
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        
        // WordPress configuration - using provided credentials
        const wpSiteUrl = 'https://www.fightclubsa.co.za';
        const wpUsername = 'rdb@fightclubsa.com';
        const wpAppPassword = 'cMCx WQLY 60fk ySqp 5m8X iO0j';

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        let result;

        switch (action) {
            case 'create_wp_user':
                result = await createWordPressUser(member_id, member_data, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'update_wp_user':
                result = await updateWordPressUser(member_id, member_data, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'delete_wp_user':
                result = await deleteWordPressUser(member_id, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'sync_member_status':
                result = await syncMemberStatus(member_id, supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            case 'bulk_sync_members':
                result = await bulkSyncMembers(supabaseUrl, supabaseServiceKey, wpSiteUrl, wpUsername, wpAppPassword);
                break;
            default:
                throw new Error(`Unknown action: ${action}`);
        }

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('WordPress Integration Error:', error);
        const errorResponse = {
            error: {
                code: 'WORDPRESS_INTEGRATION_ERROR',
                message: error.message || 'Failed to process WordPress integration action'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

async function createWordPressUser(member_id: string, member_data: any, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    // Get member details from Supabase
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

    // Generate a random password for the WordPress user
    const generatePassword = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';
        for (let i = 0; i < 12; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
    };

    // Create WordPress user
    const wpUser = {
        username: member.email.split('@')[0] + '_' + member.id.substring(0, 8), // Ensure unique username
        email: member.email,
        password: generatePassword(),
        first_name: member.first_name || '',
        last_name: member.last_name || '',
        roles: ['subscriber'], // Default role, can be customized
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

    // Update member record with WordPress user ID
    await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            wordpress_user_id: createdUser.id,
            updated_at: new Date().toISOString()
        })
    });

    return {
        success: true,
        message: 'WordPress user created successfully',
        wordpress_user_id: createdUser.id,
        wordpress_username: createdUser.username
    };
}

async function updateWordPressUser(member_id: string, member_data: any, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    // Get member details including WordPress user ID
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
    if (!member.wordpress_user_id) {
        throw new Error('Member does not have an associated WordPress user');
    }

    // Update WordPress user
    const wpUpdateData = {
        email: member.email,
        first_name: member.first_name || '',
        last_name: member.last_name || '',
        meta: {
            fight_club_member_id: member.id,
            fight_club_branch: member.branch || '',
            fight_club_status: member.membership_status || 'active',
            fight_club_member_number: member.member_id || ''
        }
    };

    const wpResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users/${member.wordpress_user_id}`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(wpUpdateData)
    });

    if (!wpResponse.ok) {
        const errorData = await wpResponse.json();
        throw new Error(`WordPress user update failed: ${errorData.message || wpResponse.statusText}`);
    }

    return {
        success: true,
        message: 'WordPress user updated successfully'
    };
}

async function deleteWordPressUser(member_id: string, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    // Get member details including WordPress user ID
    const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=wordpress_user_id`, {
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
    if (!member.wordpress_user_id) {
        throw new Error('Member does not have an associated WordPress user');
    }

    // Delete WordPress user
    const wpResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users/${member.wordpress_user_id}?force=true`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
            'Content-Type': 'application/json'
        }
    });

    if (!wpResponse.ok) {
        const errorData = await wpResponse.json();
        throw new Error(`WordPress user deletion failed: ${errorData.message || wpResponse.statusText}`);
    }

    // Clear WordPress user ID from member record
    await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            wordpress_user_id: null,
            updated_at: new Date().toISOString()
        })
    });

    return {
        success: true,
        message: 'WordPress user deleted successfully'
    };
}

async function syncMemberStatus(member_id: string, supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    // Get member details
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
    if (!member.wordpress_user_id) {
        // Create WordPress user if doesn't exist
        return await createWordPressUser(member_id, member, supabaseUrl, serviceKey, wpSiteUrl, wpUsername, wpAppPassword);
    }

    // Update WordPress user role based on membership status
    let role = 'subscriber';
    if (member.membership_status === 'active') {
        role = 'subscriber'; // Active members get subscriber role
    } else if (member.membership_status === 'frozen' || member.membership_status === 'cancelled') {
        role = 'pending'; // Inactive members get pending role
    }

    const wpUpdateData = {
        roles: [role],
        meta: {
            fight_club_member_id: member.id,
            fight_club_branch: member.branch || '',
            fight_club_status: member.membership_status || 'active',
            fight_club_member_number: member.member_id || ''
        }
    };

    const wpResponse = await fetch(`${wpSiteUrl}/wp-json/wp/v2/users/${member.wordpress_user_id}`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${btoa(wpUsername + ':' + wpAppPassword)}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(wpUpdateData)
    });

    if (!wpResponse.ok) {
        const errorData = await wpResponse.json();
        throw new Error(`WordPress user sync failed: ${errorData.message || wpResponse.statusText}`);
    }

    return {
        success: true,
        message: 'Member status synced with WordPress successfully',
        role: role
    };
}

async function bulkSyncMembers(supabaseUrl: string, serviceKey: string, wpSiteUrl: string, wpUsername: string, wpAppPassword: string) {
    // Get all active members
    const membersResponse = await fetch(`${supabaseUrl}/rest/v1/members?select=*`, {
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
            const result = await syncMemberStatus(member.id, supabaseUrl, serviceKey, wpSiteUrl, wpUsername, wpAppPassword);
            syncResults.push({
                member_id: member.id,
                name: `${member.first_name} ${member.last_name}`,
                status: 'success',
                result: result
            });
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