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
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    const authHeader = req.headers.get('Authorization');
    
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No authorization header' } }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate JWT with Supabase Auth API
    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        'Authorization': authHeader,
        'apikey': supabaseKey
      }
    });
    
    if (!userResponse.ok) {
      return new Response(
        JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch all branch locations
    const locationsResponse = await fetch(
      `${supabaseUrl}/rest/v1/locations?select=id,name&location_type=eq.branch&is_active=eq.true&order=name.asc`,
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!locationsResponse.ok) {
      const error = await locationsResponse.json();
      return new Response(
        JSON.stringify({ error: { code: 'DATABASE_ERROR', message: error.message || 'Failed to fetch locations' } }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const locations = await locationsResponse.json();

    // Fetch head office staff (admin users without location)
    const staffResponse = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?select=id,first_name,last_name,email,role&is_active=eq.true&order=first_name.asc`,
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!staffResponse.ok) {
      const error = await staffResponse.json();
      return new Response(
        JSON.stringify({ error: { code: 'DATABASE_ERROR', message: error.message || 'Failed to fetch staff' } }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const staff = await staffResponse.json();

    // Filter head office staff (those with admin/super_admin role and no location)
    const headOfficeStaff = staff.filter((s: any) => 
      (s.role === 'admin' || s.role === 'super_admin')
    );

    // Format response
    const agents = {
      branches: locations.map((loc: any) => ({
        type: 'branch',
        id: loc.id,
        name: loc.name,
        display_name: loc.name
      })),
      head_office: headOfficeStaff.map((s: any) => ({
        type: 'staff',
        id: s.id,
        name: `${s.first_name} ${s.last_name}`,
        display_name: `${s.first_name} ${s.last_name} (Head Office)`,
        email: s.email
      }))
    };

    return new Response(JSON.stringify({ data: agents }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
