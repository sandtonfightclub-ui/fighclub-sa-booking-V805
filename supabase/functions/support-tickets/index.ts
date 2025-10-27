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

    // Get user metadata from JWT
    const role = user.user_metadata?.role;
    const locationId = user.user_metadata?.location_id;
    const adminUserId = user.user_metadata?.admin_user_id;

    console.log('Extracted role:', role);
    console.log('Extracted adminUserId:', adminUserId);
    console.log('Extracted locationId:', locationId);

    if (!role) {
      console.error('No role found in user metadata');
      return new Response(
        JSON.stringify({ error: { code: 'FORBIDDEN', message: 'User role not found in metadata' } }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const url = new URL(req.url);

    // POST - Fetch tickets or Create new ticket
    if (req.method === 'POST') {
      const body = await req.json();
      
      // Check if this is a ticket creation (has subject field) or a fetch request
      if (body.subject && body.description) {
        // CREATE NEW TICKET
        const ticketNumber = `TKT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        const newTicket = {
          ticket_number: ticketNumber,
          member_id: body.member_id || null,
          subject: body.subject,
          description: body.description,
          status: body.status || 'open',
          priority: body.priority || 'medium',
          category: body.category || null,
          assigned_to: null,
          location_id: null,
        };

        const createRes = await fetch(`${supabaseUrl}/rest/v1/support_tickets`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(newTicket)
        });

        if (!createRes.ok) {
          const error = await createRes.json();
          return new Response(
            JSON.stringify({ error: { code: 'CREATE_ERROR', message: error.message } }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        const createdTicket = await createRes.json();

        return new Response(JSON.stringify({ data: createdTicket[0] }), {
          status: 201,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      } else {
        // FETCH TICKETS
        let queryUrl = `${supabaseUrl}/rest/v1/support_tickets?select=*,member:members(id,first_name,last_name,email),location:locations(id,name),assigned_user:admin_users!assigned_to(id,first_name,last_name,email),notes:ticket_notes(id,content,author_name,author_email,is_internal,is_customer_response,created_at)&order=created_at.desc`;

        // Role-based filtering
        if (role === 'branch_admin' && adminUserId && locationId) {
          queryUrl += `&or=(assigned_to.eq.${adminUserId},and(assigned_to.is.null,location_id.eq.${locationId}))`;
        }

        // Apply additional filters from body
        const status = body.status;
        const priority = body.priority;
        const assignedTo = body.assigned_to;
        const filterLocationId = body.location_id;
        const memberId = body.member_id;

        if (status) queryUrl += `&status=eq.${status}`;
        if (priority) queryUrl += `&priority=eq.${priority}`;
        if (assignedTo) queryUrl += `&assigned_to=eq.${assignedTo}`;
        if (filterLocationId && role === 'admin') queryUrl += `&location_id=eq.${filterLocationId}`;
        if (memberId) queryUrl += `&member_id=eq.${memberId}`;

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

        return new Response(JSON.stringify({ data: tickets }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    // GET - Fetch tickets
    if (req.method === 'GET') {
      let queryUrl = `${supabaseUrl}/rest/v1/support_tickets?select=*,member:members(id,first_name,last_name,email),location:locations(id,name),assigned_user:admin_users!assigned_to(id,first_name,last_name,email),notes:ticket_notes(id,content,author_name,author_email,is_internal,is_customer_response,created_at)&order=created_at.desc`;

      // Role-based filtering
      if (role === 'branch_admin' && adminUserId && locationId) {
        queryUrl += `&or=(assigned_to.eq.${adminUserId},and(assigned_to.is.null,location_id.eq.${locationId}))`;
      }

      // Apply filters from query params
      const status = url.searchParams.get('status');
      const priority = url.searchParams.get('priority');
      const assignedTo = url.searchParams.get('assigned_to');
      const filterLocationId = url.searchParams.get('location_id');
      const memberId = url.searchParams.get('member_id');

      if (status) queryUrl += `&status=eq.${status}`;
      if (priority) queryUrl += `&priority=eq.${priority}`;
      if (assignedTo) queryUrl += `&assigned_to=eq.${assignedTo}`;
      if (filterLocationId && role === 'admin') queryUrl += `&location_id=eq.${filterLocationId}`;
      if (memberId) queryUrl += `&member_id=eq.${memberId}`;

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

      return new Response(JSON.stringify({ data: tickets }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // PATCH - Update ticket
    if (req.method === 'PATCH') {
      const ticketId = url.pathname.split('/').pop();
      if (!ticketId) {
        return new Response(
          JSON.stringify({ error: { code: 'BAD_REQUEST', message: 'Ticket ID is required' } }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const body = await req.json();
      const updates: any = {};

      if (body.subject !== undefined) updates.subject = body.subject;
      if (body.description !== undefined) updates.description = body.description;
      if (body.status !== undefined) updates.status = body.status;
      if (body.priority !== undefined) updates.priority = body.priority;
      if (body.category !== undefined) updates.category = body.category;
      
      if (body.assigned_to !== undefined) {
        updates.assigned_to = body.assigned_to;
        if (body.assigned_to) {
          updates.location_id = null;
        }
      }
      
      if (body.location_id !== undefined) {
        updates.location_id = body.location_id;
        if (body.location_id) {
          updates.assigned_to = null;
        }
      }

      if (body.status === 'resolved' && !updates.resolved_at) {
        updates.resolved_at = new Date().toISOString();
      }
      if (body.status === 'closed' && !updates.closed_at) {
        updates.closed_at = new Date().toISOString();
      }

      const updateRes = await fetch(`${supabaseUrl}/rest/v1/support_tickets?id=eq.${ticketId}`, {
        method: 'PATCH',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(updates)
      });

      if (!updateRes.ok) {
        const error = await updateRes.json();
        return new Response(
          JSON.stringify({ error: { code: 'UPDATE_ERROR', message: error.message } }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      const updatedTicket = await updateRes.json();

      return new Response(JSON.stringify({ data: updatedTicket[0] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(
      JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
