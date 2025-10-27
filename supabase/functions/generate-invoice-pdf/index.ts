import { PDFDocument, rgb, StandardFonts } from 'npm:pdf-lib@1.17.1';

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
        const { invoice_id } = await req.json();

        if (!invoice_id) {
            throw new Error('Invoice ID is required');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Fetch invoice details
        const invoiceResponse = await fetch(`${supabaseUrl}/rest/v1/invoices?id=eq.${invoice_id}&select=*`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        if (!invoiceResponse.ok) {
            throw new Error('Failed to fetch invoice');
        }

        const invoices = await invoiceResponse.json();
        if (!invoices || invoices.length === 0) {
            throw new Error('Invoice not found');
        }

        const invoice = invoices[0];

        // Fetch member details
        const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${invoice.member_id}&select=*`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        if (!memberResponse.ok) {
            throw new Error('Failed to fetch member');
        }

        const members = await memberResponse.json();
        if (!members || members.length === 0) {
            throw new Error('Member not found');
        }

        const member = members[0];

        // Fetch package details to calculate correct amount
        let calculatedAmount = parseFloat(invoice.amount || 0);
        if (member.package_id) {
            const packageResponse = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${member.package_id}&select=*`, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            });

            if (packageResponse.ok) {
                const packages = await packageResponse.json();
                if (packages && packages.length > 0) {
                    const packageInfo = packages[0];
                    calculatedAmount = parseFloat(packageInfo.price || 0);
                    
                    // Add WC upgrade if applicable
                    if (member.world_champ_upgrade === true) {
                        calculatedAmount += 30; // WC upgrade is R30
                    }
                }
            }
        }

        // Determine invoice status
        let status = 'pending';
        let statusColor = rgb(0.92, 0.76, 0.25); // Yellow for pending
        
        if (invoice.status === 'paid' || invoice.payment_date) {
            status = 'PAID';
            statusColor = rgb(0.13, 0.54, 0.13); // Green
        } else if (invoice.status === 'failed' || invoice.payment_failed_at) {
            status = 'PAYMENT FAILED';
            statusColor = rgb(0.8, 0, 0); // Red
        } else {
            const dueDate = new Date(invoice.due_date);
            const today = new Date();
            if (dueDate < today) {
                status = 'UNPAID (OVERDUE)';
                statusColor = rgb(0.8, 0, 0); // Red
            } else {
                status = 'PENDING';
            }
        }

        // Create PDF document
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([595, 842]); // A4 size in points
        const { width, height } = page.getSize();

        // Embed fonts
        const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);

        // Try to load and embed logo
        let logoHeight = 0;
        let logoWidth = 0;
        try {
            // Try to fetch logo from storage bucket
            const logoUrl = `${supabaseUrl}/storage/v1/object/public/avatars/logo.png`;
            const logoResponse = await fetch(logoUrl);
            
            if (logoResponse.ok) {
                const logoBytes = await logoResponse.arrayBuffer();
                try {
                    const logoImage = await pdfDoc.embedPng(new Uint8Array(logoBytes));
                    const logoDims = logoImage.scale(0.15); // Scale down logo
                    logoWidth = logoDims.width;
                    logoHeight = logoDims.height;
                    
                    page.drawImage(logoImage, {
                        x: 50,
                        y: height - 80,
                        width: logoWidth,
                        height: logoHeight,
                    });
                } catch (e) {
                    console.error('Failed to embed PNG logo:', e);
                }
            }
        } catch (e) {
            console.error('Failed to fetch logo:', e);
            // Continue without logo
        }

        let yPosition = height - 80 - logoHeight - 15;

        // Company name
        page.drawText('Fight Club South Africa', {
            x: 50,
            y: yPosition,
            size: 20,
            font: helveticaBold,
            color: rgb(0.13, 0.13, 0.13),
        });
        yPosition -= 18;

        page.drawText('Email: helpdesk@fightclubsa.com', {
            x: 50,
            y: yPosition,
            size: 9,
            font: helvetica,
            color: rgb(0.4, 0.4, 0.4),
        });
        yPosition -= 12;

        page.drawText('Web: www.fightclubsa.com', {
            x: 50,
            y: yPosition,
            size: 9,
            font: helvetica,
            color: rgb(0.4, 0.4, 0.4),
        });
        yPosition -= 40;

        // Invoice title
        page.drawText('INVOICE', {
            x: 50,
            y: yPosition,
            size: 28,
            font: helveticaBold,
            color: rgb(0.13, 0.13, 0.13),
        });

        // Invoice details (right aligned)
        const rightX = width - 50;
        let rightY = yPosition + 10;

        const invoiceNum = invoice.id.substring(0, 8).toUpperCase();
        const invoiceDate = new Date(invoice.created_at).toLocaleDateString('en-ZA');
        const dueDate = new Date(invoice.due_date).toLocaleDateString('en-ZA');

        page.drawText('Invoice #:', {
            x: rightX - 180,
            y: rightY,
            size: 10,
            font: helveticaBold,
            color: rgb(0.3, 0.3, 0.3),
        });
        page.drawText(invoiceNum, {
            x: rightX - 100,
            y: rightY,
            size: 10,
            font: helvetica,
            color: rgb(0, 0, 0),
        });
        rightY -= 15;

        page.drawText('Date Issued:', {
            x: rightX - 180,
            y: rightY,
            size: 10,
            font: helveticaBold,
            color: rgb(0.3, 0.3, 0.3),
        });
        page.drawText(invoiceDate, {
            x: rightX - 100,
            y: rightY,
            size: 10,
            font: helvetica,
            color: rgb(0, 0, 0),
        });
        rightY -= 15;

        page.drawText('Due Date:', {
            x: rightX - 180,
            y: rightY,
            size: 10,
            font: helveticaBold,
            color: rgb(0.3, 0.3, 0.3),
        });
        page.drawText(dueDate, {
            x: rightX - 100,
            y: rightY,
            size: 10,
            font: helvetica,
            color: rgb(0, 0, 0),
        });
        rightY -= 15;

        page.drawText('Status:', {
            x: rightX - 180,
            y: rightY,
            size: 10,
            font: helveticaBold,
            color: rgb(0.3, 0.3, 0.3),
        });
        page.drawText(status, {
            x: rightX - 100,
            y: rightY,
            size: 10,
            font: helveticaBold,
            color: statusColor,
        });

        yPosition -= 35;

        // Horizontal line
        page.drawLine({
            start: { x: 50, y: yPosition },
            end: { x: width - 50, y: yPosition },
            thickness: 2,
            color: rgb(0.13, 0.13, 0.13),
        });

        yPosition -= 30;

        // Bill To section
        page.drawText('BILL TO:', {
            x: 50,
            y: yPosition,
            size: 11,
            font: helveticaBold,
            color: rgb(0.4, 0.4, 0.4),
        });
        yPosition -= 18;

        page.drawText(`${member.first_name || ''} ${member.last_name || ''}`, {
            x: 50,
            y: yPosition,
            size: 12,
            font: helveticaBold,
            color: rgb(0, 0, 0),
        });
        yPosition -= 15;

        if (member.email) {
            page.drawText(member.email, {
                x: 50,
                y: yPosition,
                size: 10,
                font: helvetica,
                color: rgb(0.3, 0.3, 0.3),
            });
            yPosition -= 15;
        }

        if (member.phone || member.cell_phone) {
            page.drawText(member.phone || member.cell_phone || '', {
                x: 50,
                y: yPosition,
                size: 10,
                font: helvetica,
                color: rgb(0.3, 0.3, 0.3),
            });
            yPosition -= 15;
        }

        if (member.address) {
            page.drawText(member.address, {
                x: 50,
                y: yPosition,
                size: 10,
                font: helvetica,
                color: rgb(0.3, 0.3, 0.3),
            });
            yPosition -= 15;
        }

        if (member.city || member.postal_code) {
            const cityLine = [member.city, member.postal_code].filter(Boolean).join(', ');
            page.drawText(cityLine, {
                x: 50,
                y: yPosition,
                size: 10,
                font: helvetica,
                color: rgb(0.3, 0.3, 0.3),
            });
            yPosition -= 15;
        }

        yPosition -= 25;

        // Invoice items table
        const tableTop = yPosition;
        const tableLeft = 50;
        const tableWidth = width - 100;
        const colDescWidth = tableWidth * 0.7;
        const colAmountWidth = tableWidth * 0.3;

        // Table header background
        page.drawRectangle({
            x: tableLeft,
            y: yPosition - 20,
            width: tableWidth,
            height: 25,
            color: rgb(0.13, 0.13, 0.13),
        });

        // Table headers
        page.drawText('DESCRIPTION', {
            x: tableLeft + 10,
            y: yPosition - 14,
            size: 10,
            font: helveticaBold,
            color: rgb(1, 1, 1),
        });

        page.drawText('AMOUNT', {
            x: tableLeft + colDescWidth + 10,
            y: yPosition - 14,
            size: 10,
            font: helveticaBold,
            color: rgb(1, 1, 1),
        });

        yPosition -= 25;

        // Table row - Format description cleanly
        const notes = invoice.notes || 'Membership Fee';
        let descriptionLines = [];
        
        // Parse notes to extract package name and month info
        if (notes.includes(' - Month ')) {
            const parts = notes.split(' - ');
            const packageName = parts[0]; // e.g., "Unlimited Classes 24 Months"
            const monthInfo = parts[1].split('(')[0].trim(); // e.g., "Month 2 of 24"
            const wcInfo = notes.includes('(incl. WC Upgrade') ? 'Includes: WC Upgrade (+R30)' : null;
            
            descriptionLines.push(packageName);
            descriptionLines.push(`(${monthInfo})`);
            if (wcInfo) descriptionLines.push(wcInfo);
        } else {
            descriptionLines.push(notes);
        }
        
        // Draw description lines
        let descY = yPosition - 15;
        for (const line of descriptionLines) {
            page.drawText(line, {
                x: tableLeft + 10,
                y: descY,
                size: 10,
                font: descY === yPosition - 15 ? helveticaBold : helvetica,
                color: rgb(0, 0, 0),
            });
            descY -= 12;
        }

        // Draw amount in right column, aligned to first line
        const amount = calculatedAmount.toFixed(2);
        page.drawText(`R ${amount}`, {
            x: tableLeft + colDescWidth + 10,
            y: yPosition - 15,
            size: 10,
            font: helvetica,
            color: rgb(0, 0, 0),
        });

        yPosition = descY - 10;

        // Table bottom line
        page.drawLine({
            start: { x: tableLeft, y: yPosition },
            end: { x: tableLeft + tableWidth, y: yPosition },
            thickness: 1,
            color: rgb(0.7, 0.7, 0.7),
        });

        yPosition -= 30;

        // Total section background
        page.drawRectangle({
            x: tableLeft + colDescWidth - 20,
            y: yPosition - 30,
            width: colAmountWidth + 20,
            height: 35,
            color: rgb(0.96, 0.96, 0.96),
        });

        // Total label - left aligned
        page.drawText('TOTAL:', {
            x: tableLeft + colDescWidth - 10,
            y: yPosition - 15,
            size: 13,
            font: helveticaBold,
            color: rgb(0, 0, 0),
        });

        // Total amount - right aligned with proper spacing
        const totalAmountText = `R ${amount}`;
        const amountWidth = helveticaBold.widthOfTextAtSize(totalAmountText, 13);
        page.drawText(totalAmountText, {
            x: tableLeft + tableWidth - amountWidth - 10,
            y: yPosition - 15,
            size: 13,
            font: helveticaBold,
            color: rgb(0, 0, 0),
        });

        yPosition -= 50;

        // Payment information (if paid)
        if (invoice.status === 'paid' || invoice.payment_date) {
            // Payment info box
            page.drawRectangle({
                x: 50,
                y: yPosition - 50,
                width: width - 100,
                height: 55,
                color: rgb(0.83, 0.93, 0.85),
            });

            page.drawLine({
                start: { x: 50, y: yPosition - 50 },
                end: { x: 50, y: yPosition + 5 },
                thickness: 4,
                color: rgb(0.3, 0.69, 0.31),
            });

            page.drawText('PAYMENT RECEIVED', {
                x: 60,
                y: yPosition - 10,
                size: 11,
                font: helveticaBold,
                color: rgb(0.13, 0.54, 0.13),
            });

            let payInfoY = yPosition - 25;
            if (invoice.payment_date) {
                const paidDate = new Date(invoice.payment_date).toLocaleDateString('en-ZA');
                page.drawText(`Payment Date: ${paidDate}`, {
                    x: 60,
                    y: payInfoY,
                    size: 9,
                    font: helvetica,
                    color: rgb(0.2, 0.2, 0.2),
                });
                payInfoY -= 12;
            }

            if (invoice.payment_method) {
                const paymentMethod = invoice.payment_method.replace('_', ' ').toUpperCase();
                page.drawText(`Payment Method: ${paymentMethod}`, {
                    x: 60,
                    y: payInfoY,
                    size: 9,
                    font: helvetica,
                    color: rgb(0.2, 0.2, 0.2),
                });
            }

            yPosition -= 70;
        }

        // Footer
        page.drawLine({
            start: { x: 50, y: 80 },
            end: { x: width - 50, y: 80 },
            thickness: 1,
            color: rgb(0.8, 0.8, 0.8),
        });

        page.drawText('Thank you for your business!', {
            x: (width - 180) / 2,
            y: 60,
            size: 11,
            font: helveticaBold,
            color: rgb(0.4, 0.4, 0.4),
        });

        page.drawText('Fight Club SA | www.fightclubsa.com', {
            x: (width - 220) / 2,
            y: 45,
            size: 9,
            font: helvetica,
            color: rgb(0.5, 0.5, 0.5),
        });

        // Serialize PDF to bytes
        const pdfBytes = await pdfDoc.save();

        // Return PDF as response
        return new Response(pdfBytes, {
            status: 200,
            headers: {
                ...corsHeaders,
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="invoice-${invoiceNum}.pdf"`,
            },
        });

    } catch (error) {
        console.error('PDF generation error:', error);

        const errorResponse = {
            error: {
                code: 'PDF_GENERATION_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
