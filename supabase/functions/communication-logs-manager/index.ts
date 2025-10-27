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
            case 'log_communication':
                result = await logCommunication(member_id, data, supabaseUrl, supabaseServiceKey);
                break;
            case 'get_member_communications':
                result = await getMemberCommunications(member_id, supabaseUrl, supabaseServiceKey);
                break;
            case 'update_communication':
                result = await updateCommunication(data.log_id, data.updates, supabaseUrl, supabaseServiceKey);
                break;
            case 'delete_communication':
                result = await deleteCommunication(data.log_id, supabaseUrl, supabaseServiceKey);
                break;
            default:
                throw new Error(`Unknown action: ${action}`);
        }

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Communication Logs Error:', error);
        const errorResponse = {
            error: {
                code: 'COMMUNICATION_LOGS_ERROR',
                message: error.message || 'Failed to process communication logs action'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

async function logCommunication(member_id: string, data: any, supabaseUrl: string, serviceKey: string) {
    const { communication_type, subject, message, staff_member, direction = 'outbound' } = data;
    
    const communicationLog = {
        member_id: member_id,
        communication_type: communication_type, // email, phone, in_person, system
        subject: subject,
        content: message,
        source: staff_member || 'system',
        direction: direction, // inbound, outbound
        timestamp: new Date().toISOString(),
        created_at: new Date().toISOString()
    };

    const response = await fetch(`${supabaseUrl}/rest/v1/communication_logs`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
        },
        body: JSON.stringify(communicationLog)
    });

    if (!response.ok) {
        throw new Error('Failed to log communication');
    }

    const createdLog = await response.json();
    const log = Array.isArray(createdLog) ? createdLog[0] : createdLog;

    return {
        success: true,
        message: 'Communication logged successfully',
        log_id: log.id,
        created_at: log.created_at
    };
}

async function getMemberCommunications(member_id: string, supabaseUrl: string, serviceKey: string) {
    const response = await fetch(`${supabaseUrl}/rest/v1/communication_logs?member_id=eq.${member_id}&order=timestamp.desc`, {
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch member communications');
    }

    const communications = await response.json();

    return {
        success: true,
        communications: communications,
        total_count: communications.length
    };
}

async function updateCommunication(log_id: string, updates: any, supabaseUrl: string, serviceKey: string) {
    const updateData = {
        ...updates
    };

    const response = await fetch(`${supabaseUrl}/rest/v1/communication_logs?id=eq.${log_id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
    });

    if (!response.ok) {
        throw new Error('Failed to update communication log');
    }

    return {
        success: true,
        message: 'Communication log updated successfully'
    };
}

async function deleteCommunication(log_id: string, supabaseUrl: string, serviceKey: string) {
    const response = await fetch(`${supabaseUrl}/rest/v1/communication_logs?id=eq.${log_id}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) {
        throw new Error('Failed to delete communication log');
    }

    return {
        success: true,
        message: 'Communication log deleted successfully'
    };
}