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
        const { start_date, end_date, location_id, session_type, trainer_id } = await req.json();

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Supabase configuration missing');
        }

        // Get current date and time for filtering past sessions (South Africa timezone UTC+2)
        const now = new Date();
        // Convert to South Africa time (UTC+2)
        const saTime = new Date(now.getTime() + (2 * 60 * 60 * 1000));
        const currentDate = saTime.toISOString().split('T')[0];
        const currentTime = saTime.toISOString().split('T')[1].split('.')[0];

        // Build query for gym_sessions
        let queryUrl = `${supabaseUrl}/rest/v1/gym_sessions?select=id,session_type,name,description,session_date,start_time,end_time,max_capacity,current_bookings,location_id,trainer_id,status`;
        
        // Add filters
        const filters = [];
        
        // Filter out past sessions: date must be >= today
        if (start_date) {
            filters.push(`session_date=gte.${start_date}`);
        } else {
            filters.push(`session_date=gte.${currentDate}`);
        }
        
        if (end_date) filters.push(`session_date=lte.${end_date}`);
        if (location_id) filters.push(`location_id=eq.${location_id}`);
        if (session_type) filters.push(`session_type=eq.${session_type}`);
        filters.push('status=neq.cancelled');
        
        if (filters.length > 0) {
            queryUrl += '&' + filters.join('&');
        }
        
        queryUrl += '&order=session_date.asc,start_time.asc';

        const sessionsResponse = await fetch(queryUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        if (!sessionsResponse.ok) {
            throw new Error('Failed to fetch sessions');
        }

        let sessions = await sessionsResponse.json();

        // Filter out sessions that have already ended (for today's date only)
        sessions = sessions.filter((session: any) => {
            if (session.session_date === currentDate) {
                // For today, only show sessions where end time hasn't passed
                return session.end_time > currentTime;
            }
            // For future dates, show all sessions
            return true;
        });

        // Fetch locations
        const locationsResponse = await fetch(
            `${supabaseUrl}/rest/v1/locations?select=id,name`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );
        if (!locationsResponse.ok) {
            const errorText = await locationsResponse.text();
            throw new Error(`Failed to fetch locations: ${errorText}`);
        }
        const locations = await locationsResponse.json();

        // Fetch trainers (staff_users)
        const trainersResponse = await fetch(
            `${supabaseUrl}/rest/v1/staff_users?select=id,name,surname`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );
        if (!trainersResponse.ok) {
            const errorText = await trainersResponse.text();
            throw new Error(`Failed to fetch trainers: ${errorText}`);
        }
        const trainers = await trainersResponse.json();

        // Fetch bookings for these sessions
        let bookings = [];
        if (sessions.length > 0) {
            const sessionIds = sessions.map((s: any) => s.id);
            if (sessionIds.length > 0) {
                try {
                    const bookingsResponse = await fetch(
                        `${supabaseUrl}/rest/v1/gym_bookings?select=id,session_id,member_id,booking_status&session_id=in.(${sessionIds.join(',')})&booking_status=eq.confirmed`,
                        {
                            headers: {
                                'Authorization': `Bearer ${serviceRoleKey}`,
                                'apikey': serviceRoleKey
                            }
                        }
                    );
                    if (bookingsResponse.ok) {
                        bookings = await bookingsResponse.json();
                    }
                } catch (e) {
                    console.error('Error fetching bookings:', e);
                    // Continue without bookings
                }
            }
        }

        // Fetch member details
        if (bookings.length > 0) {
            const memberIds = [...new Set(bookings.map((b: any) => b.member_id))];
            try {
                const membersResponse = await fetch(
                    `${supabaseUrl}/rest/v1/members?select=id,first_name,last_name,email&id=in.(${memberIds.join(',')})`,
                    {
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey
                        }
                    }
                );
                if (membersResponse.ok) {
                    const members = await membersResponse.json();

                    // Attach member details to bookings
                    bookings = bookings.map((booking: any) => {
                        const member = members.find((m: any) => m.id === booking.member_id);
                        return {
                            ...booking,
                            member_name: member ? `${member.first_name} ${member.last_name}` : 'Unknown',
                            member_email: member?.email || ''
                        };
                    });
                }
            } catch (e) {
                console.error('Error fetching members:', e);
                // Continue without member details
            }
        }

        // Enrich sessions with related data
        const enrichedSessions = sessions.map((session: any) => {
            const location = locations.find((l: any) => l.id === session.location_id);
            const trainer = trainers.find((t: any) => t.id === session.trainer_id);
            const sessionBookings = bookings.filter((b: any) => b.session_id === session.id);
            
            return {
                ...session,
                location_name: location?.name || 'Unknown',
                trainer_name: trainer ? `${trainer.name} ${trainer.surname}` : 'Not Assigned',
                bookings_count: sessionBookings.length,
                bookings: sessionBookings,
                available_spots: session.max_capacity - sessionBookings.length
            };
        });

        // Apply additional filters if needed
        let filteredSessions = enrichedSessions;
        if (trainer_id) {
            filteredSessions = filteredSessions.filter((s: any) => s.trainer_id === trainer_id);
        }

        return new Response(JSON.stringify({
            data: filteredSessions
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Bookings calendar error:', error);

        const errorResponse = {
            error: {
                code: 'BOOKINGS_CALENDAR_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
