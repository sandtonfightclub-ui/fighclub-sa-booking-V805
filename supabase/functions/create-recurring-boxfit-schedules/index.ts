Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

        const { start_date, end_date } = await req.json();

        // BoxFit daily times: 5am, 6am, 7am, 8am, 9am, 12:30pm, 4pm, 5pm, 6pm, 7pm
        const boxfitTimes = ['05:00', '06:00', '07:00', '08:00', '09:00', '12:30', '16:00', '17:00', '18:00', '19:00'];
        
        // Get all locations
        const locationsResp = await fetch(
            `${supabaseUrl}/rest/v1/locations?select=id,name`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey
                }
            }
        );
        const locations = await locationsResp.json();
        
        if (!Array.isArray(locations)) {
            throw new Error('Failed to fetch locations');
        }

        // Get trainers
        const trainersResp = await fetch(
            `${supabaseUrl}/rest/v1/trainers?select=id,location_id&limit=1000`,
            {
                headers: {
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                    'apikey': supabaseServiceKey
                }
            }
        );
        const trainers = await trainersResp.json();
        
        if (!Array.isArray(trainers)) {
            throw new Error('Failed to fetch trainers');
        }

        const startDate = new Date(start_date);
        const endDate = new Date(end_date);
        const sessions = [];

        // Create sessions for each day in the range
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0];
            const dayOfWeek = d.getDay(); // 0 = Sunday, 6 = Saturday

            // BoxFit classes - daily
            for (const time of boxfitTimes) {
                for (const location of locations) {
                    // Find a trainer for this location
                    const trainer = trainers.find((t: any) => t.location_id === location.id);
                    
                    sessions.push({
                        session_type: 'group_boxfit',
                        name: 'BoxFit Class',
                        location_id: location.id,
                        coach_id: trainer?.id || null,
                        scheduled_date: dateStr,
                        start_time: time + ':00',
                        end_time: (parseInt(time.split(':')[0]) + 1).toString().padStart(2, '0') + ':00:00',
                        max_capacity: 20,
                        current_bookings: 0,
                        is_active: true
                    });
                }
            }

            // Run Club - Saturday 7am ONLY
            if (dayOfWeek === 6) {
                for (const location of locations) {
                    const trainer = trainers.find((t: any) => t.location_id === location.id);
                    sessions.push({
                        session_type: 'group_run_club',
                        name: 'Saturday Run Club',
                        location_id: location.id,
                        coach_id: trainer?.id || null,
                        scheduled_date: dateStr,
                        start_time: '07:00:00',
                        end_time: '08:00:00',
                        max_capacity: 30,
                        current_bookings: 0,
                        is_active: true
                    });
                }
            }

            // Yoga - Saturday 10am ONLY
            if (dayOfWeek === 6) {
                for (const location of locations) {
                    const trainer = trainers.find((t: any) => t.location_id === location.id);
                    sessions.push({
                        session_type: 'group_yoga',
                        name: 'Saturday Yoga Flow',
                        location_id: location.id,
                        coach_id: trainer?.id || null,
                        scheduled_date: dateStr,
                        start_time: '10:00:00',
                        end_time: '11:00:00',
                        max_capacity: 20,
                        current_bookings: 0,
                        is_active: true
                    });
                }
            }

            // Sparring - Daily 11am
            for (const location of locations) {
                const trainer = trainers.find((t: any) => t.location_id === location.id);
                sessions.push({
                    session_type: 'group_sparring',
                    name: 'Sparring Practice',
                    location_id: location.id,
                    coach_id: trainer?.id || null,
                    scheduled_date: dateStr,
                    start_time: '11:00:00',
                    end_time: '12:00:00',
                    max_capacity: 10,
                    current_bookings: 0,
                    is_active: true
                });
            }
        }

        // Batch insert sessions (in chunks of 100)
        let created = 0;
        for (let i = 0; i < sessions.length; i += 100) {
            const chunk = sessions.slice(i, i + 100);
            const insertResp = await fetch(
                `${supabaseUrl}/rest/v1/gym_sessions`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(chunk)
                }
            );

            if (insertResp.ok) {
                const inserted = await insertResp.json();
                created += inserted.length;
            }
        }

        return new Response(JSON.stringify({ 
            data: {
                sessions_created: created,
                date_range: `${start_date} to ${end_date}`,
                locations: locations.length
            },
            message: 'Recurring schedules created successfully'
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Create Recurring Schedules Error:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'SCHEDULE_CREATION_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
