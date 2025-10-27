Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, PUT, DELETE, OPTIONS',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        const { action, schedule_data, trainer_id, off_date, reason, holiday_date } = await req.json();

        if (action === 'create_schedule') {
            // Create a new class schedule
            const createResponse = await fetch(
                `${supabaseUrl}/rest/v1/gym_sessions`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(schedule_data)
                }
            );

            const created = await createResponse.json();

            return new Response(JSON.stringify({ 
                data: created[0],
                message: 'Schedule created successfully'
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        if (action === 'add_trainer_off_day') {
            // Add trainer off-day
            if (!trainer_id || !off_date) {
                throw new Error('trainer_id and off_date are required');
            }

            const offDayResponse = await fetch(
                `${supabaseUrl}/rest/v1/trainer_off_days`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        trainer_id,
                        off_date,
                        reason: reason || 'Off day'
                    })
                }
            );

            const offDay = await offDayResponse.json();

            return new Response(JSON.stringify({ 
                data: offDay[0],
                message: 'Trainer off-day added'
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        if (action === 'add_public_holiday') {
            // Add public holiday
            if (!holiday_date) {
                throw new Error('holiday_date is required');
            }

            const holidayResponse = await fetch(
                `${supabaseUrl}/rest/v1/public_holidays`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        holiday_date,
                        name: reason || 'Public Holiday'
                    })
                }
            );

            const holiday = await holidayResponse.json();

            // Deactivate all sessions on this date
            await fetch(
                `${supabaseUrl}/rest/v1/gym_sessions?scheduled_date=eq.${holiday_date}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ is_active: false })
                }
            );

            return new Response(JSON.stringify({ 
                data: holiday[0],
                message: 'Public holiday added and sessions deactivated'
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        if (action === 'get_schedules') {
            // Get all active schedules
            const schedulesResponse = await fetch(
                `${supabaseUrl}/rest/v1/gym_sessions?is_active=eq.true&order=scheduled_date.asc,start_time.asc`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const schedules = await schedulesResponse.json();

            return new Response(JSON.stringify({ 
                data: schedules
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        throw new Error(`Unknown action: ${action}`);

    } catch (error) {
        console.error('Class Schedule Management Error:', error);
        const errorResponse = {
            error: {
                code: 'SCHEDULE_MANAGEMENT_ERROR',
                message: error.message || 'Failed to manage class schedules'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
