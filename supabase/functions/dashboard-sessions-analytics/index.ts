Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { location_id, month, year, trainer_id } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Fetch sessions by type
    const sessionTypes = ['2 on 1', '1 on 1', 'BoxFit Classes', 'Open Gym', 'Yoga', 'Sparring', 'Run Club'];
    const byType = [];

    for (const sessionType of sessionTypes) {
      let query = `
        SELECT 
          COUNT(DISTINCT b.id) as total_bookings,
          COUNT(DISTINCT CASE WHEN b.attended = true THEN b.id END) as total_attended
        FROM gym_bookings b
        INNER JOIN gym_sessions s ON b.session_id = s.id
        WHERE s.session_type = '${sessionType}'
      `;

      const conditions = [];
      if (location_id) conditions.push(`s.location_id = ${location_id}`);
      if (month && year) {
        conditions.push(`EXTRACT(MONTH FROM s.session_date) = ${month}`);
        conditions.push(`EXTRACT(YEAR FROM s.session_date) = ${year}`);
      }

      if (conditions.length > 0) {
        query += ' AND ' + conditions.join(' AND ');
      }

      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();
      const result = data[0] || { total_bookings: 0, total_attended: 0 };
      const totalBookings = parseInt(result.total_bookings) || 0;
      const totalAttended = parseInt(result.total_attended) || 0;
      const attendanceRate = totalBookings > 0 ? ((totalAttended / totalBookings) * 100).toFixed(1) : 0;

      byType.push({
        sessionType,
        totalBookings,
        totalAttended,
        attendanceRate: parseFloat(attendanceRate),
      });
    }

    // Fetch sessions by trainer (if trainer_id is provided)
    let byTrainer = null;
    if (trainer_id) {
      let trainerQuery = `
        SELECT 
          CONCAT(t.name, ' ', t.surname) as trainer_name,
          COUNT(DISTINCT b.id) as total_bookings,
          COUNT(DISTINCT CASE WHEN b.attended = true THEN b.id END) as total_attended
        FROM gym_bookings b
        INNER JOIN gym_sessions s ON b.session_id = s.id
        INNER JOIN staff_users t ON s.trainer_id = t.id
        WHERE s.trainer_id = '${trainer_id}'
      `;

      const trainerConditions = [];
      if (location_id) trainerConditions.push(`s.location_id = ${location_id}`);
      if (month && year) {
        trainerConditions.push(`EXTRACT(MONTH FROM s.session_date) = ${month}`);
        trainerConditions.push(`EXTRACT(YEAR FROM s.session_date) = ${year}`);
      }

      if (trainerConditions.length > 0) {
        trainerQuery += ' AND ' + trainerConditions.join(' AND ');
      }
      trainerQuery += ' GROUP BY t.name';

      const trainerResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ query: trainerQuery }),
      });

      const trainerData = await trainerResponse.json();
      const trainerResult = trainerData[0] || { trainer_name: 'Unknown', total_bookings: 0, total_attended: 0 };
      const totalBookings = parseInt(trainerResult.total_bookings) || 0;
      const totalAttended = parseInt(trainerResult.total_attended) || 0;
      const attendanceRate = totalBookings > 0 ? ((totalAttended / totalBookings) * 100).toFixed(1) : 0;

      byTrainer = {
        trainerName: trainerResult.trainer_name,
        totalBookings,
        totalAttended,
        attendanceRate: parseFloat(attendanceRate),
      };
    }

    return new Response(
      JSON.stringify({ byType, byTrainer }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});