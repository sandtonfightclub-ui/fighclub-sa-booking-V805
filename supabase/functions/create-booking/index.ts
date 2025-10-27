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
        const { session_id, member_id, booking_date, notes } = await req.json();

        if (!session_id || !member_id) {
            throw new Error('session_id and member_id are required');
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

        // Check capacity
        if (session.current_bookings >= session.max_capacity) {
            throw new Error('Session is at full capacity');
        }

        // Check for existing booking (prevent double bookings)
        const existingBookingResponse = await fetch(
            `${supabaseUrl}/rest/v1/session_bookings?select=id&session_id=eq.${session_id}&member_id=eq.${member_id}&booking_status=eq.confirmed`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        const existingBookings = await existingBookingResponse.json();
        if (existingBookings && existingBookings.length > 0) {
            throw new Error('Member already has a booking for this session');
        }

        // Create booking
        const createBookingResponse = await fetch(
            `${supabaseUrl}/rest/v1/session_bookings`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify({
                    session_id,
                    member_id,
                    booking_status: 'confirmed',
                    booking_notes: notes || null
                })
            }
        );

        if (!createBookingResponse.ok) {
            const errorText = await createBookingResponse.text();
            throw new Error(`Failed to create booking: ${errorText}`);
        }

        const newBooking = await createBookingResponse.json();

        // Update session current_bookings count
        const updateSessionResponse = await fetch(
            `${supabaseUrl}/rest/v1/gym_sessions?id=eq.${session_id}`,
            {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    current_bookings: session.current_bookings + 1
                })
            }
        );

        if (!updateSessionResponse.ok) {
            console.error('Failed to update session bookings count');
        }

        return new Response(JSON.stringify({
            data: newBooking[0]
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Create booking error:', error);

        const errorResponse = {
            error: {
                code: 'CREATE_BOOKING_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
