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
    const { location_id, trainer_id, month, filter_type, filter_value, payment_status } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const [year, monthNum] = month.split('-');
    const startDate = `${year}-${monthNum.padStart(2, '0')}-01`;
    const lastDay = new Date(parseInt(year), parseInt(monthNum), 0).getDate();
    const endDate = `${year}-${monthNum.padStart(2, '0')}-${lastDay}`;

    let locationFilter = location_id ? `AND m.location_id = ${location_id}` : '';
    let trainerFilter = trainer_id ? `AND ms.trainer_id = '${trainer_id}'` : '';
    let statusFilter = '';
    let additionalFilter = '';

    if (payment_status === 'paid') {
      statusFilter = `AND i.status = 'paid'`;
    } else if (payment_status === 'unpaid') {
      statusFilter = `AND i.status != 'paid'`;
    }

    if (filter_type === 'trainer' && filter_value) {
      additionalFilter = `AND COALESCE(t.first_name || ' ' || t.last_name, 'Unknown') = '${filter_value}'`;
    } else if (filter_type === 'package' && filter_value) {
      additionalFilter = `AND p.name = '${filter_value}'`;
    }

    const transactionsQuery = `
      SELECT 
        i.id,
        m.first_name || ' ' || m.last_name as member_name,
        i.amount,
        i.issue_date as invoice_date,
        i.payment_date,
        i.payment_method,
        i.status,
        p.name as package_name,
        COALESCE(t.first_name || ' ' || t.last_name, 'Unknown') as trainer_name
      FROM invoices i
      JOIN members m ON i.member_id = m.id
      JOIN packages p ON i.package_id = p.id
      LEFT JOIN member_subscriptions ms ON m.id = ms.member_id
      LEFT JOIN members t ON ms.trainer_id = t.id
      WHERE i.issue_date >= '${startDate}' 
        AND i.issue_date <= '${endDate}'
        ${locationFilter}
        ${trainerFilter}
        ${statusFilter}
        ${additionalFilter}
      ORDER BY i.issue_date DESC;
    `;

    const transactionsRes = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: transactionsQuery })
    });

    const transactions = transactionsRes.ok ? await transactionsRes.json() : [];

    // Separate paid and unpaid
    const paidTransactions = transactions.filter((t: any) => t.status === 'paid');
    const unpaidTransactions = transactions.filter((t: any) => t.status !== 'paid');

    const paidTotal = paidTransactions.reduce((sum: number, t: any) => sum + parseFloat(t.amount || 0), 0);
    const unpaidTotal = unpaidTransactions.reduce((sum: number, t: any) => sum + parseFloat(t.amount || 0), 0);

    return new Response(
      JSON.stringify({ 
        data: {
          paid_total: paidTotal,
          unpaid_total: unpaidTotal,
          paid_transactions: paidTransactions,
          unpaid_transactions: unpaidTransactions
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
