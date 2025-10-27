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
        const { member_name, member_id, start_date, end_date, location_id, session_type_id, trainer_id } = await req.json();

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Supabase configuration missing');
        }

        let memberIds = [];

        // If member_name is provided, search for members
        if (member_name) {
            const membersResponse = await fetch(
                `${supabaseUrl}/rest/v1/members?select=member_id,first_name,last_name&or=(first_name.ilike.*${member_name}*,last_name.ilike.*${member_name}*)`,
                {
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                }
            );
            const members = await membersResponse.json();
            memberIds = members.map((m: any) => m.member_id);
        } else if (member_id) {
            memberIds = [member_id];
        } else {
            throw new Error('Either member_name or member_id is required');
        }

        if (memberIds.length === 0) {
            return new Response(JSON.stringify({
                data: []
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Fetch bookings for these members
        let bookingsUrl = `${supabaseUrl}/rest/v1/session_bookings?select=*&member_id=in.(${memberIds.join(',')})`;
        bookingsUrl += '&order=booked_at.desc';

        const bookingsResponse = await fetch(bookingsUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        const bookings = await bookingsResponse.json();

        if (!bookings || bookings.length === 0) {
            return new Response(JSON.stringify({
                data: []
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Fetch session details
        const sessionIds = [...new Set(bookings.map((b: any) => b.session_id))];
        const sessionsResponse = await fetch(
            `${supabaseUrl}/rest/v1/gym_sessions?select=*&id=in.(${sessionIds.join(',')})`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );
        const sessions = await sessionsResponse.json();

        // Fetch locations
        const locationIds = [...new Set(sessions.map((s: any) => s.location_id))];
        const locationsResponse = await fetch(
            `${supabaseUrl}/rest/v1/locations?select=id,name&id=in.(${locationIds.join(',')})`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );
        const locations = await locationsResponse.json();

        // Fetch trainers
        const trainerIds = [...new Set(sessions.map((s: any) => s.coach_id).filter((id: any) => id))];
        let trainers = [];
        if (trainerIds.length > 0) {
            const trainersResponse = await fetch(
                `${supabaseUrl}/rest/v1/admin_users?select=id,first_name,last_name&id=in.(${trainerIds.join(',')})`,
                {
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                }
            );
            trainers = await trainersResponse.json();
        }

        // Fetch member details
        const membersResponse = await fetch(
            `${supabaseUrl}/rest/v1/members?select=member_id,first_name,last_name,email&member_id=in.(${memberIds.join(',')})`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );
        const members = await membersResponse.json();

        // Combine all data
        let results = bookings.map((booking: any) => {
            const session = sessions.find((s: any) => s.id === booking.session_id);
            const location = locations.find((l: any) => l.id === session?.location_id);
            const trainer = trainers.find((t: any) => t.id === session?.coach_id);
            const member = members.find((m: any) => m.member_id === booking.member_id);

            return {
                booking_id: booking.id,
                member_id: booking.member_id,
                member_name: member ? `${member.first_name} ${member.last_name}` : 'Unknown',
                member_email: member?.email || '',
                session_id: session?.id || '',
                session_name: session?.name || 'Unknown',
                session_date: session?.scheduled_date || '',
                start_time: session?.start_time || '',
                end_time: session?.end_time || '',
                location_name: location?.name || 'Unknown',
                trainer_name: trainer ? `${trainer.first_name} ${trainer.last_name}` : 'Not Assigned',
                status: booking.booking_status,
                booking_notes: booking.booking_notes || ''
            };
        });

        // Apply date filters
        if (start_date) {
            results = results.filter((r: any) => r.session_date >= start_date);
        }
        if (end_date) {
            results = results.filter((r: any) => r.session_date <= end_date);
        }

        // Apply location filter
        if (location_id) {
            const filteredSessions = sessions.filter((s: any) => s.location_id === location_id);
            const filteredSessionIds = filteredSessions.map((s: any) => s.id);
            results = results.filter((r: any) => filteredSessionIds.includes(r.session_id));
        }

        // Apply trainer filter
        if (trainer_id) {
            const filteredSessions = sessions.filter((s: any) => s.coach_id === trainer_id);
            const filteredSessionIds = filteredSessions.map((s: any) => s.id);
            results = results.filter((r: any) => filteredSessionIds.includes(r.session_id));
        }

        return new Response(JSON.stringify({
            data: results
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Search member sessions error:', error);

        const errorResponse = {
            error: {
                code: 'SEARCH_SESSIONS_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
