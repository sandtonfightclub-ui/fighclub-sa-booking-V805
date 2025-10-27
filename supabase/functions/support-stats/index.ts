const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Allow-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No authorization header' } }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    // Validate JWT token with Supabase Auth
    const authRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        'Authorization': authHeader,
        'apikey': supabaseKey
      }
    });
    
    if (!authRes.ok) {
      console.error('Auth error:', await authRes.text());
      return new Response(
        JSON.stringify({ 
          error: { 
            code: 'UNAUTHORIZED', 
            message: 'Invalid or expired token'
          } 
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const user = await authRes.json();

    console.log('User authenticated:', user.email);
    console.log('User metadata:', JSON.stringify(user.user_metadata));

    // Get admin user details from metadata
    const role = user.user_metadata?.role;
    const locationId = user.user_metadata?.location_id;
    const adminUserId = user.user_metadata?.admin_user_id;

    console.log('Extracted role:', role);
    console.log('Extracted locationId:', locationId);

    if (!role) {
      console.error('No role found in user metadata');
      return new Response(
        JSON.stringify({ error: { code: 'FORBIDDEN', message: 'User role not found in metadata' } }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build query URL based on role
    let queryUrl = `${supabaseUrl}/rest/v1/support_tickets?select=*`;
    
    // Branch admins only see tickets from their location
    if (role === 'branch_admin' && locationId) {
      queryUrl += `&location_id=eq.${locationId}`;
    }
    // Head office admins see all tickets (no filter)

    const ticketsRes = await fetch(queryUrl, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      }
    });

    if (!ticketsRes.ok) {
      const error = await ticketsRes.json();
      return new Response(
        JSON.stringify({ error: { code: 'DATABASE_ERROR', message: error.message } }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const tickets = await ticketsRes.json();

    // Calculate stats
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const stats = {
      total_tickets: tickets?.length || 0,
      open_tickets: tickets?.filter(t => t.status === 'open').length || 0,
      in_progress_tickets: tickets?.filter(t => t.status === 'in_progress').length || 0,
      waiting_customer_tickets: tickets?.filter(t => t.status === 'waiting_customer').length || 0,
      resolved_tickets: tickets?.filter(t => t.status === 'resolved').length || 0,
      closed_tickets: tickets?.filter(t => t.status === 'closed').length || 0,
      urgent_open_tickets: tickets?.filter(t => 
        (t.status === 'open' || t.status === 'in_progress') && t.priority === 'urgent'
      ).length || 0,
      tickets_last_7_days: tickets?.filter(t => 
        new Date(t.created_at) >= sevenDaysAgo
      ).length || 0,
      resolved_last_7_days: tickets?.filter(t => 
        t.status === 'resolved' && new Date(t.updated_at) >= sevenDaysAgo
      ).length || 0,
    };

    // Calculate average response time (in hours)
    const ticketsWithResponse = tickets?.filter(t => t.first_response_at) || [];
    if (ticketsWithResponse.length > 0) {
      const totalResponseTime = ticketsWithResponse.reduce((sum, ticket) => {
        const created = new Date(ticket.created_at).getTime();
        const responded = new Date(ticket.first_response_at).getTime();
        return sum + (responded - created);
      }, 0);
      const avgResponseTimeMs = totalResponseTime / ticketsWithResponse.length;
      stats.avg_response_time_hours = avgResponseTimeMs / (1000 * 60 * 60);
    } else {
      stats.avg_response_time_hours = 0;
    }

    return new Response(
      JSON.stringify(stats),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
