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

        // Create PDF content using a simplified approach
        // Since PDF libraries aren't readily available in Deno, we'll create a base64 encoded PDF
        
        // Generate a simple text-based PDF content structure
        const pdfContent = generateSimplePDF({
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

        // Return as PDF
        return new Response(pdfContent, {
            headers: {
                ...corsHeaders,
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="statement-${member.first_name}-${member.last_name}-${currentDate.replace(/\//g, '-')}.pdf"`
            }
        });

    } catch (error) {
        console.error('PDF Generation Error:', error);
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

function generateSimplePDF(data: any) {
    // Create a minimal PDF structure manually
    const pdfHeader = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Resources <<
/Font <<
/F1 4 0 R
>>
>>
/Contents 5 0 R
>>
endobj

4 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
endobj

5 0 obj
<<
/Length 6 0 R
>>
stream
BT
/F1 16 Tf
50 750 Td
(FIGHT CLUB SA - MEMBER STATEMENT) Tj
0 -30 Td
/F1 12 Tf
(Member: ${data.member.first_name} ${data.member.last_name}) Tj
0 -20 Td
(Email: ${data.member.email}) Tj
0 -20 Td
(Branch: ${data.member.branch || 'N/A'}) Tj
0 -20 Td
(Member ID: ${data.member.member_id || data.member.id}) Tj
0 -30 Td
(Statement Date: ${data.currentDate}) Tj
0 -20 Td
(Period: ${data.start_date || 'All Time'} - ${data.end_date || 'Current'}) Tj
0 -30 Td
(FINANCIAL SUMMARY:) Tj
0 -20 Td
(Total Amount: R${data.totalAmount.toFixed(2)}) Tj
0 -20 Td
(Paid Amount: R${data.paidAmount.toFixed(2)}) Tj
0 -20 Td
(Outstanding: R${data.outstandingAmount.toFixed(2)}) Tj
0 -30 Td
(INVOICE HISTORY:) Tj`;

    let yPosition = 350;
    let invoiceContent = '';
    data.invoices.forEach((invoice: any, index: number) => {
        if (yPosition > 50) {
            invoiceContent += `\n0 -20 Td\n(Invoice #${invoice.id.substring(0, 8)}: R${parseFloat(invoice.amount || 0).toFixed(2)} - ${invoice.status}) Tj`;
            yPosition -= 20;
        }
    });

    const pdfFooter = `${invoiceContent}
ET
endstream
endobj

6 0 obj
${(pdfHeader + invoiceContent).length}
endobj

xref
0 7
0000000000 65535 f 
0000000010 00000 n 
0000000079 00000 n 
0000000173 00000 n 
0000000301 00000 n 
0000000380 00000 n 
0000001000 00000 n 
trailer
<<
/Size 7
/Root 1 0 R
>>
startxref
1015
%%EOF`;

    return new TextEncoder().encode(pdfHeader + pdfFooter);
}