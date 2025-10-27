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
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing Authorization header');
    }

    const token = authHeader.replace('Bearer ', '');

    // Verify the user's token
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'apikey': supabaseKey
      }
    });

    if (!authResponse.ok) {
      throw new Error('Invalid or expired token');
    }

    const user = await authResponse.json();
    const userId = user.id;

    // Get request body
    const { 
      ticket_id, 
      subject, 
      status, 
      priority, 
      assigned_to, 
      location_id 
    } = await req.json();

    if (!ticket_id) {
      throw new Error('ticket_id is required');
    }

    // Build update data
    const updateData: any = { updated_at: new Date().toISOString() };
    
    if (subject !== undefined) updateData.subject = subject;
    if (status !== undefined) updateData.status = status;
    if (priority !== undefined) updateData.priority = priority;
    if (assigned_to !== undefined) updateData.assigned_to = assigned_to;
    if (location_id !== undefined) updateData.location_id = location_id;

    // Handle status-specific timestamps
    if (status === 'resolved' && !updateData.resolved_at) {
      updateData.resolved_at = new Date().toISOString();
    }
    if (status === 'closed' && !updateData.closed_at) {
      updateData.closed_at = new Date().toISOString();
    }

    // Update the ticket
    const updateResponse = await fetch(
      `${supabaseUrl}/rest/v1/support_tickets?id=eq.${ticket_id}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(updateData)
      }
    );

    if (!updateResponse.ok) {
      const errorText = await updateResponse.text();
      throw new Error(`Failed to update ticket: ${errorText}`);
    }

    const updatedTicket = await updateResponse.json();

    return new Response(
      JSON.stringify({ 
        data: updatedTicket[0],
        message: 'Ticket updated successfully'
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error updating ticket:', error);
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'UPDATE_FAILED',
          message: error.message || 'Failed to update ticket'
        }
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
