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
    const currentYear = parseInt(year);
    const currentMonth = parseInt(monthNum);
    
    // Calculate date ranges
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const prevYearMonth = currentMonth;
    const prevYear = currentYear - 1;
    const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
    const nextMonthYear = currentMonth === 12 ? currentYear + 1 : currentYear;

    const formatMonth = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;
    
    const currentPeriod = formatMonth(currentYear, currentMonth);
    const prevPeriod = formatMonth(prevMonthYear, prevMonth);
    const prevYearPeriod = formatMonth(prevYear, prevYearMonth);
    const nextPeriod = formatMonth(nextMonthYear, nextMonth);

    const locationFilter = location_id ? `AND m.location_id = ${location_id}` : '';
    const trainerFilter = trainer_id ? `AND EXISTS (SELECT 1 FROM gym_sessions gs WHERE gs.id = sb.session_id AND gs.trainer_id = '${trainer_id}')` : '';

    // Cancellations (cancelled bookings)
    const cancellationsQuery = `
      SELECT 
        TO_CHAR(DATE_TRUNC('month', sb.created_at), 'YYYY-MM') as period,
        COUNT(*) as count
      FROM session_bookings sb
      JOIN members m ON sb.member_id = m.id
      WHERE sb.status = 'cancelled'
        AND TO_CHAR(DATE_TRUNC('month', sb.created_at), 'YYYY-MM') IN ('${currentPeriod}', '${prevPeriod}', '${prevYearPeriod}')
        ${locationFilter}
        ${trainerFilter}
      GROUP BY period;
    `;

    // New signups (new members)
    const signupsQuery = `
      SELECT 
        TO_CHAR(DATE_TRUNC('month', m.created_at), 'YYYY-MM') as period,
        COUNT(*) as count
      FROM members m
      WHERE TO_CHAR(DATE_TRUNC('month', m.created_at), 'YYYY-MM') IN ('${currentPeriod}', '${prevPeriod}', '${prevYearPeriod}')
        ${location_id ? `AND m.location_id = ${location_id}` : ''}
      GROUP BY period;
    `;

    // Handovers to collections
    const handoversQuery = `
      SELECT 
        TO_CHAR(DATE_TRUNC('month', m.updated_at), 'YYYY-MM') as period,
        COUNT(*) as count
      FROM members m
      WHERE m.handover_to_collections = true
        AND TO_CHAR(DATE_TRUNC('month', m.updated_at), 'YYYY-MM') IN ('${currentPeriod}', '${prevPeriod}', '${prevYearPeriod}')
        ${location_id ? `AND m.location_id = ${location_id}` : ''}
      GROUP BY period;
    `;

    // Next month's projected invoices
    const nextMonthInvoicesQuery = `
      SELECT 
        COALESCE(SUM(i.amount), 0) as total
      FROM invoices i
      JOIN members m ON i.member_id = m.id
      WHERE TO_CHAR(DATE_TRUNC('month', i.due_date), 'YYYY-MM') = '${nextPeriod}'
        ${locationFilter};
    `;

    // Historical data for charts (last 12 months)
    const historicalQuery = `
      SELECT 
        TO_CHAR(DATE_TRUNC('month', generate_series), 'YYYY-MM') as month,
        COALESCE(c.cancellations, 0) as cancellations,
        COALESCE(s.signups, 0) as signups,
        COALESCE(h.handovers, 0) as handovers
      FROM generate_series(
        DATE_TRUNC('month', CURRENT_DATE - INTERVAL '11 months'),
        DATE_TRUNC('month', CURRENT_DATE),
        '1 month'::interval
      )
      LEFT JOIN (
        SELECT DATE_TRUNC('month', sb.created_at) as month, COUNT(*) as cancellations
        FROM session_bookings sb
        JOIN members m ON sb.member_id = m.id
        WHERE sb.status = 'cancelled' ${locationFilter}
        GROUP BY month
      ) c ON DATE_TRUNC('month', generate_series) = c.month
      LEFT JOIN (
        SELECT DATE_TRUNC('month', created_at) as month, COUNT(*) as signups
        FROM members
        WHERE true ${location_id ? `AND location_id = ${location_id}` : ''}
        GROUP BY month
      ) s ON DATE_TRUNC('month', generate_series) = s.month
      LEFT JOIN (
        SELECT DATE_TRUNC('month', updated_at) as month, COUNT(*) as handovers
        FROM members
        WHERE handover_to_collections = true ${location_id ? `AND location_id = ${location_id}` : ''}
        GROUP BY month
      ) h ON DATE_TRUNC('month', generate_series) = h.month
      ORDER BY month;
    `;

    const [cancellationsRes, signupsRes, handoversRes, nextMonthRes, historicalRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: cancellationsQuery })
      }),
      fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: signupsQuery })
      }),
      fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: handoversQuery })
      }),
      fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: nextMonthInvoicesQuery })
      }),
      fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: historicalQuery })
      })
    ]);

    const cancellationsData = cancellationsRes.ok ? await cancellationsRes.json() : [];
    const signupsData = signupsRes.ok ? await signupsRes.json() : [];
    const handoversData = handoversRes.ok ? await handoversRes.json() : [];
    const nextMonthData = nextMonthRes.ok ? await nextMonthRes.json() : [{ total: 0 }];
    const historicalData = historicalRes.ok ? await historicalRes.json() : [];

    // Extract values for each period
    const getCoun = (data: any[], period: string) => {
      const found = data.find(d => d.period === period);
      return parseInt(found?.count || 0);
    };

    const result = {
      cancellations_current: getCount(cancellationsData, currentPeriod),
      cancellations_previous: getCount(cancellationsData, prevPeriod),
      cancellations_prev_year: getCount(cancellationsData, prevYearPeriod),
      
      signups_current: getCount(signupsData, currentPeriod),
      signups_previous: getCount(signupsData, prevPeriod),
      signups_prev_year: getCount(signupsData, prevYearPeriod),
      
      handovers_current: getCount(handoversData, currentPeriod),
      handovers_previous: getCount(handoversData, prevPeriod),
      handovers_prev_year: getCount(handoversData, prevYearPeriod),
      
      next_month_invoices: parseFloat(nextMonthData[0]?.total || 0),
      
      historical: historicalData
    };

    return new Response(
      JSON.stringify({ data: result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function getCount(data: any[], period: string): number {
  const found = data.find(d => d.period === period);
  return parseInt(found?.count || 0);
}
