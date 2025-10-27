Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('Missing Supabase configuration');
        }

        const { member_id } = await req.json();

        // Generate unique QR code data
        const generateQRData = (memberId: string): string => {
            const timestamp = Date.now();
            const random = Math.random().toString(36).substring(2, 15);
            return `FC-${memberId}-${timestamp}-${random}`;
        };

        if (member_id) {
            // Generate QR code for single member
            const qrCodeData = generateQRData(member_id);

            // Check if QR code already exists
            const existingResponse = await fetch(
                `${supabaseUrl}/rest/v1/member_qr_codes?member_id=eq.${member_id}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const existing = await existingResponse.json();

            if (existing && existing.length > 0) {
                return new Response(JSON.stringify({ 
                    data: existing[0],
                    message: 'QR code already exists'
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            // Create new QR code
            const createResponse = await fetch(
                `${supabaseUrl}/rest/v1/member_qr_codes`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        member_id: member_id,
                        qr_code_data: qrCodeData
                    })
                }
            );

            const newQRCode = await createResponse.json();

            return new Response(JSON.stringify({ 
                data: newQRCode[0],
                message: 'QR code generated successfully'
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        } else {
            // Generate QR codes for all members without one
            const membersResponse = await fetch(
                `${supabaseUrl}/rest/v1/members?select=id`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const members = await membersResponse.json();

            // Get existing QR codes
            const existingQRResponse = await fetch(
                `${supabaseUrl}/rest/v1/member_qr_codes?select=member_id`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'apikey': supabaseServiceKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const existingQRCodes = await existingQRResponse.json();
            const existingMemberIds = new Set(existingQRCodes.map((qr: any) => qr.member_id));

            // Generate QR codes for members without one
            const qrCodesToCreate = [];
            for (const member of members) {
                if (!existingMemberIds.has(member.id)) {
                    qrCodesToCreate.push({
                        member_id: member.id,
                        qr_code_data: generateQRData(member.id)
                    });
                }
            }

            if (qrCodesToCreate.length > 0) {
                const bulkCreateResponse = await fetch(
                    `${supabaseUrl}/rest/v1/member_qr_codes`,
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${supabaseServiceKey}`,
                            'apikey': supabaseServiceKey,
                            'Content-Type': 'application/json',
                            'Prefer': 'return=representation'
                        },
                        body: JSON.stringify(qrCodesToCreate)
                    }
                );

                const createdQRCodes = await bulkCreateResponse.json();

                return new Response(JSON.stringify({ 
                    data: createdQRCodes,
                    count: createdQRCodes.length,
                    message: `Generated ${createdQRCodes.length} QR codes`
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            } else {
                return new Response(JSON.stringify({ 
                    data: [],
                    count: 0,
                    message: 'All members already have QR codes'
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }
        }

    } catch (error) {
        console.error('QR Code Generation Error:', error);
        const errorResponse = {
            error: {
                code: 'QR_GENERATION_ERROR',
                message: error.message || 'Failed to generate QR codes'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
