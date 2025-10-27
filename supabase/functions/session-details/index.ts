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
        const { session_id } = await req.json();

        if (!session_id) {
            throw new Error('session_id is required');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Supabase configuration missing');
        }

        // Fetch session details
        const sessionResponse = await fetch(
            `${supabaseUrl}/rest/v1/gym_sessions?select=*&id=eq.${session_id}`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        const sessions = await sessionResponse.json();
        if (!sessions || sessions.length === 0) {
            throw new Error('Session not found');
        }

        const session = sessions[0];

        // Fetch location details
        const locationResponse = await fetch(
            `${supabaseUrl}/rest/v1/locations?select=*&id=eq.${session.location_id}`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );
        const locations = await locationResponse.json();
        const location = locations[0] || null;

        // Fetch trainer details
        let trainer = null;
        if (session.coach_id) {
            const trainerResponse = await fetch(
                `${supabaseUrl}/rest/v1/admin_users?select=id,first_name,last_name,email&id=eq.${session.coach_id}`,
                {
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                }
            );
            const trainers = await trainerResponse.json();
            trainer = trainers[0] || null;
        }

        // Fetch all bookings for this session
        const bookingsResponse = await fetch(
            `${supabaseUrl}/rest/v1/session_bookings?select=*&session_id=eq.${session_id}`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );
        const bookings = await bookingsResponse.json();

        // Fetch member details for all bookings
        let attendees = [];
        if (bookings && bookings.length > 0) {
            const memberIds = [...new Set(bookings.map((b: any) => b.member_id))];
            const membersResponse = await fetch(
                `${supabaseUrl}/rest/v1/members?select=member_id,first_name,last_name,email,cell_phone&member_id=in.(${memberIds.join(',')})`,
                {
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                }
            );
            const members = await membersResponse.json();

            attendees = bookings.map((booking: any) => {
                const member = members.find((m: any) => m.member_id === booking.member_id);
                return {
                    booking_id: booking.id,
                    member_id: booking.member_id,
                    member_name: member ? `${member.first_name} ${member.last_name}` : 'Unknown',
                    member_email: member?.email || '',
                    member_phone: member?.cell_phone || '',
                    booking_status: booking.booking_status,
                    booked_at: booking.booked_at,
                    notes: booking.booking_notes || ''
                };
            });
        }

        // Build comprehensive response
        const sessionDetails = {
            id: session.id,
            name: session.name,
            description: session.description,
            session_type: session.session_type,
            scheduled_date: session.scheduled_date,
            start_time: session.start_time,
            end_time: session.end_time,
            max_capacity: session.max_capacity,
            current_bookings: session.current_bookings || 0,
            available_spots: session.max_capacity - (session.current_bookings || 0),
            location: location ? {
                id: location.id,
                name: location.name,
                address: location.address
            } : null,
            trainer: trainer ? {
                id: trainer.id,
                name: `${trainer.first_name} ${trainer.last_name}`,
                email: trainer.email
            } : null,
            attendees: attendees,
            is_active: session.is_active
        };

        return new Response(JSON.stringify({
            data: sessionDetails
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Session details error:', error);

        const errorResponse = {
            error: {
                code: 'SESSION_DETAILS_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
