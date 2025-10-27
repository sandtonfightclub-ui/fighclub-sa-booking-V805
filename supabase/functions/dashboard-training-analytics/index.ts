Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { location_id, trainer_id, month } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const [year, monthNum] = month.split('-');
    const startDate = `${year}-${monthNum.padStart(2, '0')}-01`;
    const lastDay = new Date(parseInt(year), parseInt(monthNum), 0).getDate();
    const endDate = `${year}-${monthNum.padStart(2, '0')}-${lastDay}`;

    const locationFilter = location_id ? `AND gs.location_id = ${location_id}` : '';
    const trainerFilter = trainer_id ? `AND gs.trainer_id = '${trainer_id}'` : '';

    // Query sessions by type
    const byTypeQuery = `
      SELECT 
        st.name as session_type,
        COUNT(sb.id) as booked,
        COUNT(CASE WHEN sb.status = 'attended' THEN 1 END) as attended
      FROM session_bookings sb
      JOIN gym_sessions gs ON sb.session_id = gs.id
      JOIN session_types st ON gs.session_type_id = st.id
      WHERE gs.session_date >= '${startDate}' 
        AND gs.session_date <= '${endDate}'
        ${locationFilter}
        ${trainerFilter}
      GROUP BY st.name
      ORDER BY st.name;
    `;

    // Query sessions by trainer
    const byTrainerQuery = `
      SELECT 
        COALESCE(t.first_name || ' ' || t.last_name, 'Unassigned') as trainer_name,
        COUNT(sb.id) as booked,
        COUNT(CASE WHEN sb.status = 'attended' THEN 1 END) as attended
      FROM session_bookings sb
      JOIN gym_sessions gs ON sb.session_id = gs.id
      LEFT JOIN members t ON gs.trainer_id = t.id
      WHERE gs.session_date >= '${startDate}' 
        AND gs.session_date <= '${endDate}'
        ${locationFilter}
        ${trainerFilter}
      GROUP BY trainer_name
      HAVING COUNT(sb.id) > 0
      ORDER BY booked DESC;
    `;

    const byTypeRes = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: byTypeQuery })
    });

    const byTrainerRes = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: byTrainerQuery })
    });

    const byTypeData = byTypeRes.ok ? await byTypeRes.json() : [];
    const byTrainerData = byTrainerRes.ok ? await byTrainerRes.json() : [];

    return new Response(
      JSON.stringify({ 
        data: {
          by_type: byTypeData,
          by_trainer: byTrainerData
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
