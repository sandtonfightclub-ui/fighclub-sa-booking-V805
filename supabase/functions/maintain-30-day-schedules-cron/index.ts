Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Supabase configuration missing');
        }

        const days_ahead = 30;

        // Fetch locations
        const locationsResponse = await fetch(`${supabaseUrl}/rest/v1/locations?select=id,name`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });
        const locations = await locationsResponse.json();

        // Fetch trainers (admin_users)
        const trainersResponse = await fetch(`${supabaseUrl}/rest/v1/admin_users?select=id,first_name,last_name`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });
        const trainers = await trainersResponse.json();

        if (locations.length === 0) {
            throw new Error('No locations found');
        }

        const today = new Date();
        const schedules = [];

        // Generate schedules for the next N days
        for (let dayOffset = 0; dayOffset < days_ahead; dayOffset++) {
            const currentDate = new Date(today);
            currentDate.setDate(today.getDate() + dayOffset);
            const dayOfWeek = currentDate.getDay();
            const dateStr = currentDate.toISOString().split('T')[0];

            if (currentDate < today) continue;

            for (const location of locations) {
                // Two on One - Weekdays: 5am-7pm, Saturday: 7am, 8am, 9am, 11am
                if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                    for (let hour = 5; hour <= 19; hour++) {
                        for (const trainer of trainers) {
                            schedules.push({
                                session_type: 'two_on_one',
                                name: `2 on 1 Private`,
                                description: '2-on-1 personal training session',
                                location_id: location.id,
                                coach_id: trainer.id,
                                scheduled_date: dateStr,
                                start_time: `${String(hour).padStart(2, '0')}:00:00`,
                                end_time: `${String(hour + 1).padStart(2, '0')}:00:00`,
                                max_capacity: 1,
                                current_bookings: 0,
                                is_active: true
                            });
                        }
                    }
                } else if (dayOfWeek === 6) {
                    for (const hour of [7, 8, 9, 11]) {
                        for (const trainer of trainers) {
                            schedules.push({
                                session_type: 'two_on_one',
                                name: `2 on 1 Private`,
                                description: '2-on-1 personal training session',
                                location_id: location.id,
                                coach_id: trainer.id,
                                scheduled_date: dateStr,
                                start_time: `${String(hour).padStart(2, '0')}:00:00`,
                                end_time: `${String(hour + 1).padStart(2, '0')}:00:00`,
                                max_capacity: 1,
                                current_bookings: 0,
                                is_active: true
                            });
                        }
                    }
                }

                // One on One - Same schedule
                if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                    for (let hour = 5; hour <= 19; hour++) {
                        for (const trainer of trainers) {
                            schedules.push({
                                session_type: 'one_on_one',
                                name: `1 on 1 Private`,
                                description: '1-on-1 personal training session',
                                location_id: location.id,
                                coach_id: trainer.id,
                                scheduled_date: dateStr,
                                start_time: `${String(hour).padStart(2, '0')}:00:00`,
                                end_time: `${String(hour + 1).padStart(2, '0')}:00:00`,
                                max_capacity: 1,
                                current_bookings: 0,
                                is_active: true
                            });
                        }
                    }
                } else if (dayOfWeek === 6) {
                    for (const hour of [7, 8, 9, 11]) {
                        for (const trainer of trainers) {
                            schedules.push({
                                session_type: 'one_on_one',
                                name: `1 on 1 Private`,
                                description: '1-on-1 personal training session',
                                location_id: location.id,
                                coach_id: trainer.id,
                                scheduled_date: dateStr,
                                start_time: `${String(hour).padStart(2, '0')}:00:00`,
                                end_time: `${String(hour + 1).padStart(2, '0')}:00:00`,
                                max_capacity: 1,
                                current_bookings: 0,
                                is_active: true
                            });
                        }
                    }
                }

                // Group Boxfit Classes
                if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                    const groupClassTimes = ['05:00:00', '06:00:00', '07:00:00', '08:00:00', '09:00:00', '12:30:00', '16:00:00', '17:00:00', '18:00:00', '19:00:00'];
                    for (const startTime of groupClassTimes) {
                        const hour = parseInt(startTime.split(':')[0]);
                        const minute = parseInt(startTime.split(':')[1]);
                        const endHour = minute === 30 ? hour + 1 : hour + 1;
                        const endMinute = minute === 30 ? 30 : 0;
                        schedules.push({
                            session_type: 'group_boxfit',
                            name: `Group Classes`,
                            description: 'Group boxing fitness class',
                            location_id: location.id,
                            coach_id: trainers.length > 0 ? trainers[0].id : null,
                            scheduled_date: dateStr,
                            start_time: startTime,
                            end_time: `${String(endHour).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}:00`,
                            max_capacity: 25,
                            current_bookings: 0,
                            is_active: true
                        });
                    }
                } else if (dayOfWeek === 6) {
                    for (const hour of [7, 8, 9]) {
                        schedules.push({
                            session_type: 'group_boxfit',
                            name: `Group Classes`,
                            description: 'Group boxing fitness class',
                            location_id: location.id,
                            coach_id: trainers.length > 0 ? trainers[0].id : null,
                            scheduled_date: dateStr,
                            start_time: `${String(hour).padStart(2, '0')}:00:00`,
                            end_time: `${String(hour + 1).padStart(2, '0')}:00:00`,
                            max_capacity: 25,
                            current_bookings: 0,
                            is_active: true
                        });
                    }
                }

                // Open Gym
                if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                    for (let hour = 5; hour <= 19; hour++) {
                        schedules.push({
                            session_type: 'open_gym',
                            name: `Open Gym`,
                            description: 'Open gym access for members',
                            location_id: location.id,
                            coach_id: null,
                            scheduled_date: dateStr,
                            start_time: `${String(hour).padStart(2, '0')}:00:00`,
                            end_time: `${String(hour + 1).padStart(2, '0')}:00:00`,
                            max_capacity: 10,
                            current_bookings: 0,
                            is_active: true
                        });
                    }
                } else if (dayOfWeek === 6) {
                    for (const hour of [7, 8, 9, 11]) {
                        schedules.push({
                            session_type: 'open_gym',
                            name: `Open Gym`,
                            description: 'Open gym access for members',
                            location_id: location.id,
                            coach_id: null,
                            scheduled_date: dateStr,
                            start_time: `${String(hour).padStart(2, '0')}:00:00`,
                            end_time: `${String(hour + 1).padStart(2, '0')}:00:00`,
                            max_capacity: 10,
                            current_bookings: 0,
                            is_active: true
                        });
                    }
                }

                // Saturday only sessions
                if (dayOfWeek === 6) {
                    // Yoga - 10am
                    schedules.push({
                        session_type: 'yoga',
                        name: `Yoga`,
                        description: 'Yoga session',
                        location_id: location.id,
                        coach_id: trainers.length > 0 ? trainers[0].id : null,
                        scheduled_date: dateStr,
                        start_time: '10:00:00',
                        end_time: '11:00:00',
                        max_capacity: 25,
                        current_bookings: 0,
                        is_active: true
                    });

                    // Sparring - 11am
                    schedules.push({
                        session_type: 'sparring',
                        name: `Sparring`,
                        description: 'Sparring session',
                        location_id: location.id,
                        coach_id: trainers.length > 0 ? trainers[0].id : null,
                        scheduled_date: dateStr,
                        start_time: '11:00:00',
                        end_time: '12:00:00',
                        max_capacity: 25,
                        current_bookings: 0,
                        is_active: true
                    });

                    // Run Club - 7am
                    schedules.push({
                        session_type: 'run_club',
                        name: `Run Club`,
                        description: 'Group running session',
                        location_id: location.id,
                        coach_id: trainers.length > 0 ? trainers[0].id : null,
                        scheduled_date: dateStr,
                        start_time: '07:00:00',
                        end_time: '08:00:00',
                        max_capacity: 25,
                        current_bookings: 0,
                        is_active: true
                    });
                }
            }
        }

        // Insert schedules (avoid duplicates)
        let inserted = 0;
        let skipped = 0;

        for (const schedule of schedules) {
            const checkUrl = `${supabaseUrl}/rest/v1/gym_sessions?select=id&session_type=eq.${schedule.session_type}&location_id=eq.${schedule.location_id}&scheduled_date=eq.${schedule.scheduled_date}&start_time=eq.${schedule.start_time}${schedule.coach_id ? `&coach_id=eq.${schedule.coach_id}` : ''}`;
            
            const checkResponse = await fetch(checkUrl, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            });

            const existing = await checkResponse.json();

            if (existing && existing.length === 0) {
                const insertResponse = await fetch(`${supabaseUrl}/rest/v1/gym_sessions`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=minimal'
                    },
                    body: JSON.stringify(schedule)
                });

                if (insertResponse.ok) {
                    inserted++;
                }
            } else {
                skipped++;
            }
        }

        return new Response(JSON.stringify({
            success: true,
            message: `Cron job completed: Generated schedules for ${days_ahead} days`,
            stats: {
                total_generated: schedules.length,
                inserted,
                skipped_duplicates: skipped
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Cron schedule generation error:', error);

        const errorResponse = {
            error: {
                code: 'CRON_SCHEDULE_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
