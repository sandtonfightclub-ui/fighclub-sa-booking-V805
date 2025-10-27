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
        const { member_id, start_date, end_date } = await req.json();
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        // Fetch member details
        const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}&select=*`, {
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json'
            }
        });

        if (!memberResponse.ok) {
            throw new Error('Failed to fetch member details');
        }

        const members = await memberResponse.json();
        if (members.length === 0) {
            throw new Error('Member not found');
        }

        const member = members[0];

        // Fetch member's invoices within date range
        let invoiceQuery = `${supabaseUrl}/rest/v1/invoices?member_id=eq.${member_id}&select=*`;
        if (start_date) {
            invoiceQuery += `&due_date=gte.${start_date}`;
        }
        if (end_date) {
            invoiceQuery += `&due_date=lte.${end_date}`;
        }
        invoiceQuery += '&order=due_date.asc';

        const invoicesResponse = await fetch(invoiceQuery, {
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json'
            }
        });

        if (!invoicesResponse.ok) {
            throw new Error('Failed to fetch invoices');
        }

        const invoices = await invoicesResponse.json();

        // Fetch package details
        const packageResponse = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${member.membership_package_id}&select=*`, {
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json'
            }
        });

        const packages = await packageResponse.json();
        const memberPackage = packages.length > 0 ? packages[0] : null;

        // Generate HTML statement
        const currentDate = new Date().toLocaleDateString('en-ZA');
        const totalAmount = invoices.reduce((sum: number, inv: any) => sum + parseFloat(inv.amount || 0), 0);
        const paidAmount = invoices.filter((inv: any) => inv.status === 'paid').reduce((sum: number, inv: any) => sum + parseFloat(inv.amount || 0), 0);
        const outstandingAmount = totalAmount - paidAmount;

        const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fight Club SA - Member Statement</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            background: white;
        }
        
        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 40px 20px;
        }
        
        .header {
            text-align: center;
            margin-bottom: 40px;
            border-bottom: 3px solid #d32f2f;
            padding-bottom: 20px;
        }
        
        .logo {
            font-size: 32px;
            font-weight: bold;
            color: #d32f2f;
            margin-bottom: 5px;
        }
        
        .subtitle {
            font-size: 16px;
            color: #666;
            text-transform: uppercase;
            letter-spacing: 2px;
        }
        
        .statement-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 40px;
        }
        
        .member-details, .statement-details {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #d32f2f;
        }
        
        .section-title {
            font-size: 18px;
            font-weight: bold;
            color: #d32f2f;
            margin-bottom: 15px;
            text-transform: uppercase;
        }
        
        .detail-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            padding: 5px 0;
            border-bottom: 1px dotted #ddd;
        }
        
        .detail-label {
            font-weight: bold;
            color: #555;
        }
        
        .detail-value {
            color: #333;
        }
        
        .summary-cards {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-bottom: 40px;
        }
        
        .summary-card {
            background: linear-gradient(135deg, #d32f2f, #b71c1c);
            color: white;
            padding: 20px;
            border-radius: 12px;
            text-align: center;
            box-shadow: 0 4px 15px rgba(211, 47, 47, 0.3);
        }
        
        .summary-card.outstanding {
            background: linear-gradient(135deg, #ff9800, #f57c00);
        }
        
        .summary-card.paid {
            background: linear-gradient(135deg, #4caf50, #388e3c);
        }
        
        .summary-amount {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .summary-label {
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 1px;
            opacity: 0.9;
        }
        
        .invoices-section {
            margin-bottom: 40px;
        }
        
        .invoices-table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        
        .invoices-table th {
            background: #d32f2f;
            color: white;
            padding: 15px 10px;
            text-align: left;
            font-weight: bold;
            text-transform: uppercase;
            font-size: 12px;
            letter-spacing: 1px;
        }
        
        .invoices-table td {
            padding: 12px 10px;
            border-bottom: 1px solid #eee;
        }
        
        .invoices-table tbody tr:hover {
            background: #f8f9fa;
        }
        
        .status-badge {
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
        .status-paid {
            background: #e8f5e8;
            color: #2e7d32;
        }
        
        .status-pending {
            background: #fff3e0;
            color: #ef6c00;
        }
        
        .status-overdue {
            background: #ffebee;
            color: #c62828;
        }
        
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #eee;
            color: #666;
            font-size: 12px;
        }
        
        .currency {
            font-weight: bold;
        }
        
        @media print {
            .container {
                padding: 20px;
            }
            
            .summary-cards {
                grid-template-columns: repeat(3, 1fr);
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">FIGHT CLUB SA</div>
            <div class="subtitle">Member Statement</div>
        </div>
        
        <div class="statement-info">
            <div class="member-details">
                <div class="section-title">Member Information</div>
                <div class="detail-row">
                    <span class="detail-label">Member ID:</span>
                    <span class="detail-value">${member.member_id || member.id}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Name:</span>
                    <span class="detail-value">${member.first_name} ${member.last_name}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Email:</span>
                    <span class="detail-value">${member.email}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Branch:</span>
                    <span class="detail-value">${member.branch || 'N/A'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Status:</span>
                    <span class="detail-value">${member.status || 'Active'}</span>
                </div>
                ${memberPackage ? `
                <div class="detail-row">
                    <span class="detail-label">Package:</span>
                    <span class="detail-value">${memberPackage.name}</span>
                </div>
                ` : ''}
            </div>
            
            <div class="statement-details">
                <div class="section-title">Statement Details</div>
                <div class="detail-row">
                    <span class="detail-label">Statement Date:</span>
                    <span class="detail-value">${currentDate}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Period:</span>
                    <span class="detail-value">${start_date || 'All Time'} - ${end_date || 'Current'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Total Invoices:</span>
                    <span class="detail-value">${invoices.length}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Membership Since:</span>
                    <span class="detail-value">${new Date(member.created_at).toLocaleDateString('en-ZA')}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Next Billing:</span>
                    <span class="detail-value">${member.first_billing_date ? new Date(member.first_billing_date).toLocaleDateString('en-ZA') : 'N/A'}</span>
                </div>
            </div>
        </div>
        
        <div class="summary-cards">
            <div class="summary-card">
                <div class="summary-amount">R${totalAmount.toFixed(2)}</div>
                <div class="summary-label">Total Amount</div>
            </div>
            <div class="summary-card paid">
                <div class="summary-amount">R${paidAmount.toFixed(2)}</div>
                <div class="summary-label">Paid Amount</div>
            </div>
            <div class="summary-card outstanding">
                <div class="summary-amount">R${outstandingAmount.toFixed(2)}</div>
                <div class="summary-label">Outstanding</div>
            </div>
        </div>
        
        <div class="invoices-section">
            <div class="section-title">Invoice History</div>
            <table class="invoices-table">
                <thead>
                    <tr>
                        <th>Invoice #</th>
                        <th>Due Date</th>
                        <th>Description</th>
                        <th>Amount</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoices.map((invoice: any) => {
                        const statusClass = invoice.status === 'paid' ? 'status-paid' : 
                                          invoice.status === 'pending' ? 'status-pending' : 'status-overdue';
                        return `
                        <tr>
                            <td>#${invoice.id}</td>
                            <td>${new Date(invoice.due_date).toLocaleDateString('en-ZA')}</td>
                            <td>${invoice.description || 'Membership Fee'}</td>
                            <td class="currency">R${parseFloat(invoice.amount || 0).toFixed(2)}</td>
                            <td><span class="status-badge ${statusClass}">${invoice.status}</span></td>
                        </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
        
        <div class="footer">
            <p><strong>Fight Club SA</strong> | Professional Membership Management</p>
            <p>This statement was generated on ${currentDate}</p>
            <p>For inquiries, please contact your branch administrator</p>
        </div>
    </div>
    
    <script>
        // Auto-print functionality for PDF generation
        window.onload = function() {
            // Optional: Auto-print when loaded
            // window.print();
        };
    </script>
</body>
</html>`;

        return new Response(htmlContent, {
            headers: { 
                ...corsHeaders, 
                'Content-Type': 'text/html',
                'Content-Disposition': `inline; filename="statement-${(member.first_name + '-' + member.last_name)?.replace(/\s+/g, '-')}-${currentDate.replace(/\//g, '-')}.html"`
            }
        });

    } catch (error) {
        console.error('PDF Statement Generation Error:', error);
        const errorResponse = {
            error: {
                code: 'PDF_GENERATION_ERROR',
                message: error.message || 'Failed to generate PDF statement'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});