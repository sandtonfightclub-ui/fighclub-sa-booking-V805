const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    console.log('Dashboard stats request:', req.method, req.url)
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const headers = {
      'apikey': supabaseServiceKey,
      'Authorization': `Bearer ${supabaseServiceKey}`,
      'Prefer': 'count=exact'
    }

    // Fetch total members count
    const membersRes = await fetch(`${supabaseUrl}/rest/v1/members?select=*`, {
      method: 'HEAD',
      headers
    })
    const totalMembers = parseInt(membersRes.headers.get('content-range')?.split('/')[1] || '0')

    // Fetch active members count
    const activeRes = await fetch(`${supabaseUrl}/rest/v1/members?select=*&membership_status=eq.active`, {
      method: 'HEAD',
      headers
    })
    const activeMembers = parseInt(activeRes.headers.get('content-range')?.split('/')[1] || '0')

    // Fetch overdue invoices count
    const today = new Date().toISOString().split('T')[0]
    const overdueRes = await fetch(
      `${supabaseUrl}/rest/v1/invoices?select=*&status=eq.pending&due_date=lt.${today}`,
      { method: 'HEAD', headers }
    )
    const overdueInvoices = parseInt(overdueRes.headers.get('content-range')?.split('/')[1] || '0')

    // Calculate monthly revenue
    const currentMonth = new Date().toISOString().substring(0, 7)
    const nextMonth = new Date()
    nextMonth.setMonth(nextMonth.getMonth() + 1)
    const nextMonthStr = nextMonth.toISOString().substring(0, 7)
    
    const revenueRes = await fetch(
      `${supabaseUrl}/rest/v1/invoices?select=amount&status=eq.paid&created_at=gte.${currentMonth}-01&created_at=lt.${nextMonthStr}-01`,
      { headers }
    )
    const monthlyInvoices = await revenueRes.json()
    const monthlyRevenue = monthlyInvoices?.reduce((sum: number, invoice: any) => sum + invoice.amount, 0) || 0

    const stats = {
      totalMembers,
      activeMembers,
      overdueInvoices,
      monthlyRevenue
    }

    return new Response(JSON.stringify({ data: stats }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Dashboard stats error:', error)
    
    return new Response(JSON.stringify({ 
      error: { 
        message: error.message,
        code: 'DASHBOARD_STATS_ERROR'
      } 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
