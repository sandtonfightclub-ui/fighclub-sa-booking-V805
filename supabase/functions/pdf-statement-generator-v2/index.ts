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
        const { member_id, start_date, end_date, format = 'pdf' } = await req.json();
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
        const packageResponse = await fetch(`${supabaseUrl}/rest/v1/membership_packages?id=eq.${member.membership_package_id}&select=*`, {
            headers: {
                'Authorization': `Bearer ${supabaseServiceKey}`,
                'apikey': supabaseServiceKey,
                'Content-Type': 'application/json'
            }
        });

        const packages = await packageResponse.json();
        const memberPackage = packages.length > 0 ? packages[0] : null;

        // Calculate totals
        const currentDate = new Date().toLocaleDateString('en-ZA');
        const totalAmount = invoices.reduce((sum: number, inv: any) => sum + parseFloat(inv.amount || 0), 0);
        const paidAmount = invoices.filter((inv: any) => inv.status === 'paid').reduce((sum: number, inv: any) => sum + parseFloat(inv.amount || 0), 0);
        const outstandingAmount = totalAmount - paidAmount;

        if (format === 'pdf') {
            // Create a well-formatted PDF using Puppeteer-like approach with HTML to PDF conversion
            const htmlContent = generatePrintableHTML({
                member,
                memberPackage,
                invoices,
                currentDate,
                totalAmount,
                paidAmount,
                outstandingAmount,
                start_date,
                end_date
            });

            // For now, return the HTML with PDF content type and indicate it can be printed to PDF
            return new Response(htmlContent, {
                headers: {
                    ...corsHeaders,
                    'Content-Type': 'text/html',
                    'Content-Disposition': `inline; filename="statement-${member.first_name}-${member.last_name}-${currentDate.replace(/\//g, '-')}.html"`,
                    'X-PDF-Ready': 'true' // Custom header indicating this is ready for PDF conversion
                }
            });
        } else {
            // Return JSON data for other processing
            return new Response(JSON.stringify({
                data: {
                    member,
                    memberPackage,
                    invoices,
                    summary: {
                        totalAmount,
                        paidAmount,
                        outstandingAmount,
                        currentDate
                    }
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

    } catch (error) {
        console.error('Statement Generation Error:', error);
        const errorResponse = {
            error: {
                code: 'STATEMENT_GENERATION_ERROR',
                message: error.message || 'Failed to generate statement'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

function generatePrintableHTML(data: any) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fight Club SA - Member Statement</title>
    <style>
        @media print {
            body { margin: 0; }
            .no-print { display: none; }
        }
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.4;
            color: #333;
            background: white;
            font-size: 12px;
        }
        
        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        
        .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #d32f2f;
            padding-bottom: 15px;
        }
        
        .logo {
            font-size: 24px;
            font-weight: bold;
            color: #d32f2f;
            margin-bottom: 5px;
        }
        
        .subtitle {
            font-size: 14px;
            color: #666;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .statement-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 30px;
        }
        
        .info-section {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            border-left: 4px solid #d32f2f;
        }
        
        .section-title {
            font-size: 14px;
            font-weight: bold;
            color: #d32f2f;
            margin-bottom: 10px;
            text-transform: uppercase;
        }
        
        .detail-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 5px;
            padding: 3px 0;
            border-bottom: 1px dotted #ddd;
        }
        
        .detail-label {
            font-weight: bold;
            color: #555;
        }
        
        .detail-value {
            color: #333;
        }
        
        .summary-section {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
            margin-bottom: 30px;
        }
        
        .summary-card {
            background: #d32f2f;
            color: white;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
        }
        
        .summary-card.outstanding {
            background: #ff9800;
        }
        
        .summary-card.paid {
            background: #4caf50;
        }
        
        .summary-amount {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .summary-label {
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 1px;
            opacity: 0.9;
        }
        
        .invoices-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
            background: white;
            border: 1px solid #ddd;
        }
        
        .invoices-table th {
            background: #d32f2f;
            color: white;
            padding: 10px 8px;
            text-align: left;
            font-weight: bold;
            text-transform: uppercase;
            font-size: 11px;
        }
        
        .invoices-table td {
            padding: 8px;
            border-bottom: 1px solid #eee;
            font-size: 11px;
        }
        
        .status-badge {
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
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
            margin-top: 30px;
            padding-top: 15px;
            border-top: 1px solid #eee;
            color: #666;
            font-size: 10px;
        }
        
        .currency {
            font-weight: bold;
            text-align: right;
        }
        
        .print-button {
            background: #d32f2f;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 5px;
            cursor: pointer;
            margin-bottom: 20px;
        }
        
        .print-button:hover {
            background: #b71c1c;
        }
    </style>
</head>
<body>
    <div class="container">
        <button class="print-button no-print" onclick="window.print()">🖨️ Print to PDF</button>
        
        <div class="header">
            <div class="logo">FIGHT CLUB SA</div>
            <div class="subtitle">Member Statement</div>
        </div>
        
        <div class="statement-info">
            <div class="info-section">
                <div class="section-title">Member Information</div>
                <div class="detail-row">
                    <span class="detail-label">Member ID:</span>
                    <span class="detail-value">${data.member.member_id || data.member.id.substring(0, 8)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Name:</span>
                    <span class="detail-value">${data.member.first_name} ${data.member.last_name}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Email:</span>
                    <span class="detail-value">${data.member.email}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Branch:</span>
                    <span class="detail-value">${data.member.branch || 'N/A'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Status:</span>
                    <span class="detail-value">${data.member.membership_status || data.member.status || 'Active'}</span>
                </div>
                ${data.memberPackage ? `
                <div class="detail-row">
                    <span class="detail-label">Package:</span>
                    <span class="detail-value">${data.memberPackage.name}</span>
                </div>
                ` : ''}
            </div>
            
            <div class="info-section">
                <div class="section-title">Statement Details</div>
                <div class="detail-row">
                    <span class="detail-label">Statement Date:</span>
                    <span class="detail-value">${data.currentDate}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Period:</span>
                    <span class="detail-value">${data.start_date || 'All Time'} to ${data.end_date || 'Current'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Total Invoices:</span>
                    <span class="detail-value">${data.invoices.length}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Membership Since:</span>
                    <span class="detail-value">${new Date(data.member.created_at || data.member.join_date).toLocaleDateString('en-ZA')}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Next Billing:</span>
                    <span class="detail-value">${data.member.first_billing_date ? new Date(data.member.first_billing_date).toLocaleDateString('en-ZA') : 'N/A'}</span>
                </div>
            </div>
        </div>
        
        <div class="summary-section">
            <div class="summary-card">
                <div class="summary-amount">R${data.totalAmount.toFixed(2)}</div>
                <div class="summary-label">Total Amount</div>
            </div>
            <div class="summary-card paid">
                <div class="summary-amount">R${data.paidAmount.toFixed(2)}</div>
                <div class="summary-label">Paid Amount</div>
            </div>
            <div class="summary-card outstanding">
                <div class="summary-amount">R${data.outstandingAmount.toFixed(2)}</div>
                <div class="summary-label">Outstanding</div>
            </div>
        </div>
        
        <div class="section-title">Invoice History</div>
        <table class="invoices-table">
            <thead>
                <tr>
                    <th>Invoice #</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                ${data.invoices.map((invoice: any) => {
                    const statusClass = invoice.status === 'paid' ? 'status-paid' : 
                                      invoice.status === 'pending' ? 'status-pending' : 'status-overdue';
                    return `
                    <tr>
                        <td>#${invoice.invoice_number || invoice.id.substring(0, 8)}</td>
                        <td>${invoice.issue_date ? new Date(invoice.issue_date).toLocaleDateString('en-ZA') : 'N/A'}</td>
                        <td>${new Date(invoice.due_date).toLocaleDateString('en-ZA')}</td>
                        <td>${invoice.notes || 'Membership Fee'}</td>
                        <td class="currency">R${parseFloat(invoice.amount || 0).toFixed(2)}</td>
                        <td><span class="status-badge ${statusClass}">${invoice.status}</span></td>
                    </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
        
        <div class="footer">
            <p><strong>Fight Club SA</strong> | Professional Membership Management</p>
            <p>This statement was generated on ${data.currentDate}</p>
            <p>For inquiries, please contact your branch administrator</p>
            <p class="no-print">To save as PDF: Use Ctrl+P (Windows) or Cmd+P (Mac) and select "Save as PDF"</p>
        </div>
    </div>
    
    <script>
        // Auto-print functionality
        document.addEventListener('DOMContentLoaded', function() {
            // Add print styles
            const style = document.createElement('style');
            style.textContent = '@media print { body { -webkit-print-color-adjust: exact; } .summary-card { break-inside: avoid; } .invoices-table { break-inside: avoid; } }';
            document.head.appendChild(style);
        });
    </script>
</body>
</html>`;
}