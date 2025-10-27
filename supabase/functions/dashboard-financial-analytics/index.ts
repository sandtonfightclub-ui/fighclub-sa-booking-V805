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

    const locationFilter = location_id ? `AND m.location_id = ${location_id}` : '';
    const trainerFilter = trainer_id ? `AND ms.trainer_id = '${trainer_id}'` : '';

    // CRITICAL: Calculate Total and Paid, then derive Unpaid
    const totalsQuery = `
      SELECT 
        COALESCE(SUM(i.amount), 0) as total,
        COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.amount ELSE 0 END), 0) as paid
      FROM invoices i
      JOIN members m ON i.member_id = m.id
      WHERE i.issue_date >= '${startDate}' 
        AND i.issue_date <= '${endDate}'
        ${locationFilter}
        ${trainer_id ? `AND EXISTS (SELECT 1 FROM member_subscriptions ms2 WHERE ms2.member_id = m.id AND ms2.trainer_id = '${trainer_id}')` : ''};
    `;

    // Income per trainer
    const byTrainerQuery = `
      SELECT 
        COALESCE(t.first_name || ' ' || t.last_name, 'Unknown') as trainer_name,
        COALESCE(SUM(i.amount), 0) as total_income
      FROM invoices i
      JOIN members m ON i.member_id = m.id
      LEFT JOIN member_subscriptions ms ON m.id = ms.member_id
      LEFT JOIN members t ON ms.trainer_id = t.id
      WHERE i.issue_date >= '${startDate}' 
        AND i.issue_date <= '${endDate}'
        ${locationFilter}
        ${trainerFilter}
      GROUP BY trainer_name
      HAVING SUM(i.amount) > 0
      ORDER BY total_income DESC;
    `;

    // Income per package
    const byPackageQuery = `
      SELECT 
        COALESCE(p.name, 'Unknown') as package_name,
        COALESCE(SUM(i.amount), 0) as total_income
      FROM invoices i
      JOIN members m ON i.member_id = m.id
      JOIN packages p ON i.package_id = p.id
      WHERE i.issue_date >= '${startDate}' 
        AND i.issue_date <= '${endDate}'
        ${locationFilter}
        ${trainer_id ? `AND EXISTS (SELECT 1 FROM member_subscriptions ms3 WHERE ms3.member_id = m.id AND ms3.trainer_id = '${trainer_id}')` : ''}
      GROUP BY package_name
      HAVING SUM(i.amount) > 0
      ORDER BY total_income DESC;
    `;

    const totalsRes = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: totalsQuery })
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

    const byPackageRes = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: byPackageQuery })
    });

    const totalsData = totalsRes.ok ? await totalsRes.json() : [{ total: 0, paid: 0 }];
    const byTrainerData = byTrainerRes.ok ? await byTrainerRes.json() : [];
    const byPackageData = byPackageRes.ok ? await byPackageRes.json() : [];

    // CRITICAL: Derive unpaid to ensure Total = Paid + Unpaid
    const total = parseFloat(totalsData[0]?.total || 0);
    const paid = parseFloat(totalsData[0]?.paid || 0);
    const unpaid = total - paid; // DERIVED, not independently calculated

    return new Response(
      JSON.stringify({ 
        data: {
          total_income: total,
          paid_income: paid,
          unpaid_income: unpaid,
          income_per_trainer: byTrainerData,
          income_per_package: byPackageData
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
