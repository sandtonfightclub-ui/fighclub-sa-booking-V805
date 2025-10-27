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
    const { location_id, month, year } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Helper function to execute SQL
    const executeSQL = async (query: string) => {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ query }),
      });
      return await response.json();
    };

    // 1. INCOME SECTION
    let incomeQuery = `
      SELECT 
        COALESCE(SUM(total_amount), 0) as total,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as paid
      FROM invoices
      WHERE 1=1
    `;
    if (location_id) incomeQuery += ` AND location_id = ${location_id}`;
    if (month && year) {
      incomeQuery += ` AND EXTRACT(MONTH FROM invoice_date) = ${month}`;
      incomeQuery += ` AND EXTRACT(YEAR FROM invoice_date) = ${year}`;
    }

    const incomeData = await executeSQL(incomeQuery);
    const incomeResult = incomeData[0] || { total: 0, paid: 0 };
    const totalIncome = parseFloat(incomeResult.total) || 0;
    const paidIncome = parseFloat(incomeResult.paid) || 0;
    const unpaidIncome = totalIncome - paidIncome; // DERIVED

    // 2. CANCELLATIONS SECTION
    const getCancellationData = async (targetMonth: number, targetYear: number) => {
      let query = `
        SELECT 
          COUNT(DISTINCT m.id) as count,
          COALESCE(SUM(i.total_amount), 0) as amount
        FROM members m
        LEFT JOIN invoices i ON m.id = i.member_id
        WHERE m.status = 'cancelled'
      `;
      if (location_id) query += ` AND m.location_id = ${location_id}`;
      query += ` AND EXTRACT(MONTH FROM m.cancellation_date) = ${targetMonth}`;
      query += ` AND EXTRACT(YEAR FROM m.cancellation_date) = ${targetYear}`;

      const data = await executeSQL(query);
      const result = data[0] || { count: 0, amount: 0 };
      return {
        count: parseInt(result.count) || 0,
        amount: parseFloat(result.amount) || 0,
      };
    };

    const currentCancellations = await getCancellationData(month, year);
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevMonthYear = month === 1 ? year - 1 : year;
    const prevMonthCancellations = await getCancellationData(prevMonth, prevMonthYear);
    const prevYearCancellations = await getCancellationData(month, year - 1);

    const cancellations = {
      currentMonth: currentCancellations,
      prevMonth: {
        ...prevMonthCancellations,
        countChange: currentCancellations.count - prevMonthCancellations.count,
        countChangePercent: prevMonthCancellations.count > 0 
          ? ((currentCancellations.count - prevMonthCancellations.count) / prevMonthCancellations.count * 100).toFixed(1)
          : 0,
        amountChange: currentCancellations.amount - prevMonthCancellations.amount,
        amountChangePercent: prevMonthCancellations.amount > 0
          ? ((currentCancellations.amount - prevMonthCancellations.amount) / prevMonthCancellations.amount * 100).toFixed(1)
          : 0,
      },
      prevYearSameMonth: {
        ...prevYearCancellations,
        countChange: currentCancellations.count - prevYearCancellations.count,
        countChangePercent: prevYearCancellations.count > 0
          ? ((currentCancellations.count - prevYearCancellations.count) / prevYearCancellations.count * 100).toFixed(1)
          : 0,
        amountChange: currentCancellations.amount - prevYearCancellations.amount,
        amountChangePercent: prevYearCancellations.amount > 0
          ? ((currentCancellations.amount - prevYearCancellations.amount) / prevYearCancellations.amount * 100).toFixed(1)
          : 0,
      },
    };

    // 3. NEW SIGNUPS SECTION
    const getSignupData = async (targetMonth: number, targetYear: number) => {
      let query = `
        SELECT 
          COUNT(DISTINCT m.id) as count,
          COALESCE(SUM(i.total_amount), 0) as amount
        FROM members m
        LEFT JOIN invoices i ON m.id = i.member_id
        WHERE m.status = 'active'
      `;
      if (location_id) query += ` AND m.location_id = ${location_id}`;
      query += ` AND EXTRACT(MONTH FROM m.join_date) = ${targetMonth}`;
      query += ` AND EXTRACT(YEAR FROM m.join_date) = ${targetYear}`;

      const data = await executeSQL(query);
      const result = data[0] || { count: 0, amount: 0 };
      return {
        count: parseInt(result.count) || 0,
        amount: parseFloat(result.amount) || 0,
      };
    };

    const currentSignups = await getSignupData(month, year);
    const prevMonthSignups = await getSignupData(prevMonth, prevMonthYear);
    const prevYearSignups = await getSignupData(month, year - 1);

    const signups = {
      currentMonth: currentSignups,
      prevMonth: {
        ...prevMonthSignups,
        countChange: currentSignups.count - prevMonthSignups.count,
        countChangePercent: prevMonthSignups.count > 0
          ? ((currentSignups.count - prevMonthSignups.count) / prevMonthSignups.count * 100).toFixed(1)
          : 0,
        amountChange: currentSignups.amount - prevMonthSignups.amount,
        amountChangePercent: prevMonthSignups.amount > 0
          ? ((currentSignups.amount - prevMonthSignups.amount) / prevMonthSignups.amount * 100).toFixed(1)
          : 0,
      },
      prevYearSameMonth: {
        ...prevYearSignups,
        countChange: currentSignups.count - prevYearSignups.count,
        countChangePercent: prevYearSignups.count > 0
          ? ((currentSignups.count - prevYearSignups.count) / prevYearSignups.count * 100).toFixed(1)
          : 0,
        amountChange: currentSignups.amount - prevYearSignups.amount,
        amountChangePercent: prevYearSignups.amount > 0
          ? ((currentSignups.amount - prevYearSignups.amount) / prevYearSignups.amount * 100).toFixed(1)
          : 0,
      },
    };

    // 4. HANDOVERS SECTION (Members with 4+ consecutive missed payments)
    const getHandoverData = async (targetMonth: number, targetYear: number) => {
      let query = `
        SELECT 
          COUNT(DISTINCT m.id) as count,
          COALESCE(SUM(i.total_amount - i.paid_amount), 0) as amount
        FROM members m
        INNER JOIN invoices i ON m.id = i.member_id
        WHERE i.consecutive_missed_payments >= 4
      `;
      if (location_id) query += ` AND m.location_id = ${location_id}`;
      query += ` AND EXTRACT(MONTH FROM i.invoice_date) = ${targetMonth}`;
      query += ` AND EXTRACT(YEAR FROM i.invoice_date) = ${targetYear}`;

      const data = await executeSQL(query);
      const result = data[0] || { count: 0, amount: 0 };
      return {
        count: parseInt(result.count) || 0,
        amount: parseFloat(result.amount) || 0,
      };
    };

    const currentHandovers = await getHandoverData(month, year);
    const prevMonthHandovers = await getHandoverData(prevMonth, prevMonthYear);
    const prevYearHandovers = await getHandoverData(month, year - 1);

    const handovers = {
      currentMonth: currentHandovers,
      prevMonth: {
        ...prevMonthHandovers,
        countChange: currentHandovers.count - prevMonthHandovers.count,
        countChangePercent: prevMonthHandovers.count > 0
          ? ((currentHandovers.count - prevMonthHandovers.count) / prevMonthHandovers.count * 100).toFixed(1)
          : 0,
        amountChange: currentHandovers.amount - prevMonthHandovers.amount,
        amountChangePercent: prevMonthHandovers.amount > 0
          ? ((currentHandovers.amount - prevMonthHandovers.amount) / prevMonthHandovers.amount * 100).toFixed(1)
          : 0,
      },
      prevYearSameMonth: {
        ...prevYearHandovers,
        countChange: currentHandovers.count - prevYearHandovers.count,
        countChangePercent: prevYearHandovers.count > 0
          ? ((currentHandovers.count - prevYearHandovers.count) / prevYearHandovers.count * 100).toFixed(1)
          : 0,
        amountChange: currentHandovers.amount - prevYearHandovers.amount,
        amountChangePercent: prevYearHandovers.amount > 0
          ? ((currentHandovers.amount - prevYearHandovers.amount) / prevYearHandovers.amount * 100).toFixed(1)
          : 0,
      },
    };

    return new Response(
      JSON.stringify({
        income: {
          total: totalIncome,
          paid: paidIncome,
          unpaid: unpaidIncome,
        },
        cancellations,
        signups,
        handovers,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});