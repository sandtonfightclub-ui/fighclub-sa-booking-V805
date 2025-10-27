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
        // Get environment variables
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        // Get all existing FC account numbers to find the highest one
        const membersResponse = await fetch(`${supabaseUrl}/rest/v1/members?select=member_id`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!membersResponse.ok) {
            const errorText = await membersResponse.text();
            throw new Error(`Failed to fetch existing members: ${errorText}`);
        }

        const members = await membersResponse.json();
        
        let nextNumber = 100001; // Default starting number
        
        if (members && members.length > 0) {
            // Find the highest number from existing FC######FC format accounts
            let highestNumber = 100000;
            
            for (const member of members) {
                if (member.member_id && typeof member.member_id === 'string') {
                    const numberMatch = member.member_id.match(/FC(\d{6})FC/);
                    if (numberMatch) {
                        const number = parseInt(numberMatch[1]);
                        if (number > highestNumber) {
                            highestNumber = number;
                        }
                    }
                }
            }
            
            nextNumber = highestNumber + 1;
        }

        // Ensure the number is always 6 digits
        const paddedNumber = nextNumber.toString().padStart(6, '0');
        const fcAccountNumber = `FC${paddedNumber}FC`;

        // Verify this account number doesn't already exist (safety check)
        const existingAccountResponse = await fetch(`${supabaseUrl}/rest/v1/members?member_id=eq.${fcAccountNumber}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!existingAccountResponse.ok) {
            throw new Error('Failed to verify account number uniqueness');
        }

        const existingAccounts = await existingAccountResponse.json();
        
        if (existingAccounts.length > 0) {
            // If for some reason this number exists, try the next one
            const retryNumber = (nextNumber + 1).toString().padStart(6, '0');
            const retryFcAccountNumber = `FC${retryNumber}FC`;
            
            return new Response(JSON.stringify({ 
                data: {
                    fc_account_number: retryFcAccountNumber,
                    sequence_number: nextNumber + 1
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Return the generated FC account number
        return new Response(JSON.stringify({ 
            data: {
                fc_account_number: fcAccountNumber,
                sequence_number: nextNumber
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('FC account number generation error:', error);

        const errorResponse = {
            error: {
                code: 'FC_ACCOUNT_GENERATION_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});