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

    // Get admin user details
    const adminResponse = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?id=eq.${userId}&select=*`,
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey
        }
      }
    );

    if (!adminResponse.ok) {
      throw new Error('Failed to fetch admin user details');
    }

    const adminUsers = await adminResponse.json();
    const adminUser = adminUsers[0];

    if (!adminUser) {
      throw new Error('Admin user not found');
    }

    // Get request body
    const { ticket_id, content, is_internal = false } = await req.json();

    if (!ticket_id || !content) {
      throw new Error('ticket_id and content are required');
    }

    // Create the note
    const noteData = {
      ticket_id,
      content,
      author_id: userId,
      author_name: `${adminUser.first_name} ${adminUser.last_name}`.trim(),
      author_email: adminUser.email,
      is_internal,
      is_customer_response: false,
      created_at: new Date().toISOString()
    };

    const noteResponse = await fetch(
      `${supabaseUrl}/rest/v1/ticket_notes`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(noteData)
      }
    );

    if (!noteResponse.ok) {
      const errorText = await noteResponse.text();
      throw new Error(`Failed to add note: ${errorText}`);
    }

    const newNote = await noteResponse.json();

    // Update ticket's updated_at timestamp
    await fetch(
      `${supabaseUrl}/rest/v1/support_tickets?id=eq.${ticket_id}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ updated_at: new Date().toISOString() })
      }
    );

    return new Response(
      JSON.stringify({ 
        data: newNote[0],
        message: 'Note added successfully'
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error adding note:', error);
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'ADD_NOTE_FAILED',
          message: error.message || 'Failed to add note'
        }
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
