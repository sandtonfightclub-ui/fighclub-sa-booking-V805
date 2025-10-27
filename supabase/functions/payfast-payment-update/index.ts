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
        const { memberId, email, firstName, lastName } = await req.json();

        // Validate required parameters
        if (!memberId || !email || !firstName || !lastName) {
            throw new Error('Missing required parameters: memberId, email, firstName, lastName');
        }

        // Get environment variables
        const merchantId = Deno.env.get('PAYFAST_MERCHANT_ID');
        const merchantKey = Deno.env.get('PAYFAST_MERCHANT_KEY');
        const passphrase = Deno.env.get('PAYFAST_PASSPHRASE');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!merchantId || !merchantKey || !serviceRoleKey || !supabaseUrl) {
            throw new Error('PayFast or Supabase configuration missing');
        }

        // Get member details
        const memberResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${memberId}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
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

        // Use the same package amount as current membership or get default amount
        const currentAmount = member.membership_fee || 599; // Default to R599 if no fee stored
        const currentPackageName = 'Fight Club SA Membership';

        // Create PayFast payment data for UPDATE (simple tokenization without subscription details)
        const paymentData = {
            // Merchant details
            merchant_id: merchantId,
            merchant_key: merchantKey,
            
            // Simple transaction for tokenization
            amount: '0.01', // Minimal amount just for tokenization
            item_name: 'Payment Method Update',
            item_description: `Update payment method for ${firstName} ${lastName}`,
            
            // Custom fields
            custom_str1: member.id, // Member ID for reference
            custom_str2: 'PAYMENT_UPDATE', // Update type identifier
            custom_str3: member.member_id, // FC Account Number
            
            // URLs - MODIFIED FOR DASHBOARD RETURN
            return_url: `https://2rs00j9f950q.space.minimax.io/dashboard/payment-update-success?member=${memberId}`,
            cancel_url: `https://2rs00j9f950q.space.minimax.io/dashboard/payment-update-cancel?member=${memberId}`,
            notify_url: `https://glgrtpioqlztejyjwlwe.supabase.co/functions/v1/payfast-webhook`,
            
            // Customer details
            name_first: firstName,
            name_last: lastName,
            email_address: email,
            
            // Additional fields
            m_payment_id: `UPDATE-${member.member_id}-${Date.now()}`,
            payment_method: 'cc' // Credit card only for tokenization
        };

        // Generate signature using PayFast-specific parameter order
        const generateSignature = (data, passPhrase) => {
            // PayFast requires SPECIFIC parameter order (not alphabetical)
            const orderedParams = [
                'merchant_id', 'merchant_key', 'return_url', 'cancel_url', 'notify_url',
                'name_first', 'name_last', 'email_address', 'm_payment_id', 'amount',
                'item_name', 'item_description', 'payment_method',
                'custom_str1', 'custom_str2', 'custom_str3'
            ];
            
            // Build parameter string in correct order
            let paramString = '';
            orderedParams.forEach(key => {
                if (data[key] !== '' && data[key] !== null && data[key] !== undefined) {
                    // URL encode with lowercase hex and spaces as +
                    paramString += `${key}=${encodeURIComponent(data[key]).replace(/%20/g, '+')}&`;
                }
            });
            
            // Remove the last '&'
            paramString = paramString.slice(0, -1);
            
            // Add passphrase (NOT URL-encoded)
            if (passPhrase) {
                paramString += `&passphrase=${passPhrase}`;
            }
            
            // Pure JavaScript MD5 implementation (Web Crypto API doesn't support MD5)
            const md5 = (str) => {
                const rotateLeft = (value, amount) => {
                    return (value << amount) | (value >>> (32 - amount));
                };
            
                const addUnsigned = (x, y) => {
                    const lsw = (x & 0xFFFF) + (y & 0xFFFF);
                    const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
                    return (msw << 16) | (lsw & 0xFFFF);
                };
            
                const F = (x, y, z) => {
                    return (x & y) | ((~x) & z);
                };
            
                const G = (x, y, z) => {
                    return (x & z) | (y & (~z));
                };
            
                const H = (x, y, z) => {
                    return x ^ y ^ z;
                };
            
                const I = (x, y, z) => {
                    return y ^ (x | (~z));
                };
            
                const FF = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(F(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const GG = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(G(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const HH = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(H(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const II = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(I(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const convertToWordArray = (string) => {
                    const lWordCount = Math.ceil(string.length / 4);
                    const lWordArray = new Array(lWordCount);
                    let lBytePosition = 0;
                    let lByteCount = 0;
                    
                    while (lByteCount < string.length) {
                        lWordArray[lByteCount] = (string.charCodeAt(lByteCount) & 0xFF) + ((string.charCodeAt(lByteCount + 1) & 0xFF) << 8) + ((string.charCodeAt(lByteCount + 2) & 0xFF) << 16) + ((string.charCodeAt(lByteCount + 3) & 0xFF) << 24);
                        lByteCount += 4;
                        lBytePosition += 4;
                    }
                    return lWordArray;
                };
            
                const wordToHex = (lValue) => {
                    let WordToHexValue = '';
                    let WordToHexValueTemp = '';
                    let lByte;
                    let lCount;
                    
                    for (lCount = 0; lCount <= 3; lCount++) {
                        lByte = (lValue >> (lCount * 8)) & 255;
                        WordToHexValueTemp = '0' + lByte.toString(16);
                        WordToHexValue = WordToHexValue.substr(WordToHexValue.length - 2) + WordToHexValueTemp;
                    }
                    return WordToHexValue;
                };
            
                const stringToMd5 = (string) => {
                    const x = convertToWordArray(string);
                    x[Math.floor(string.length / 4)] = string.length * 8;
                    
                    let a = 0x67452301;
                    let b = 0xEFCDAB89;
                    let c = 0x98BADCFE;
                    let d = 0x10325476;
                    
                    for (let k = 0; k < x.length; k += 16) {
                        const AA = a;
                        const BB = b;
                        const CC = c;
                        const DD = d;
                        
                        a = FF(a, b, c, d, x[k + 0], 7, 0xD76AA478);
                        d = FF(d, a, b, c, x[k + 1], 12, 0xE8C7B756);
                        c = FF(c, d, a, b, x[k + 2], 17, 0x242070DB);
                        b = FF(b, c, d, a, x[k + 3], 22, 0xC1BDCEEE);
                        a = FF(a, b, c, d, x[k + 4], 7, 0xF57C0FAF);
                        d = FF(d, a, b, c, x[k + 5], 12, 0x4787C62A);
                        c = FF(c, d, a, b, x[k + 6], 17, 0xA8304613);
                        b = FF(b, c, d, a, x[k + 7], 22, 0xFD469501);
                        a = FF(a, b, c, d, x[k + 8], 7, 0x698098D8);
                        d = FF(d, a, b, c, x[k + 9], 12, 0x8B44F7AF);
                        c = FF(c, d, a, b, x[k + 10], 17, 0xFFFF5BB1);
                        b = FF(b, c, d, a, x[k + 11], 22, 0x895CD7BE);
                        a = FF(a, b, c, d, x[k + 12], 7, 0x6B901122);
                        d = FF(d, a, b, c, x[k + 13], 12, 0xFD987193);
                        c = FF(c, d, a, b, x[k + 14], 17, 0xA679438E);
                        b = FF(b, c, d, a, x[k + 15], 22, 0x49B40821);
                        
                        a = GG(a, b, c, d, x[k + 1], 5, 0xF61E2562);
                        d = GG(d, a, b, c, x[k + 2], 9, 0xC040B340);
                        c = GG(c, d, a, b, x[k + 3], 14, 0x265E5A51);
                        b = GG(b, c, d, a, x[k + 4], 20, 0xE9B6C7AA);
                        a = GG(a, b, c, d, x[k + 5], 5, 0xD62F105D);
                        d = GG(d, a, b, c, x[k + 6], 9, 0x2441453);
                        c = GG(c, d, a, b, x[k + 7], 14, 0xD8A1E681);
                        b = GG(b, c, d, a, x[k + 8], 20, 0xE7D3FBC8);
                        a = GG(a, b, c, d, x[k + 9], 5, 0x21E1CDE6);
                        d = GG(d, a, b, c, x[k + 10], 9, 0xC33707D6);
                        c = GG(c, d, a, b, x[k + 11], 14, 0xF4D50D87);
                        b = GG(b, c, d, a, x[k + 12], 20, 0x455A14ED);
                        a = GG(a, b, c, d, x[k + 13], 5, 0xA9E3E905);
                        d = GG(d, a, b, c, x[k + 14], 9, 0xFCEFA3F8);
                        c = GG(c, d, a, b, x[k + 15], 14, 0x676F02D9);
                        b = GG(b, c, d, a, x[k + 0], 20, 0x8D2A4C8A);
                        
                        a = HH(a, b, c, d, x[k + 5], 4, 0xFFFA3942);
                        d = HH(d, a, b, c, x[k + 8], 11, 0x8771F681);
                        c = HH(c, d, a, b, x[k + 11], 16, 0x6D9D6122);
                        b = HH(b, c, d, a, x[k + 14], 23, 0xFDE5380C);
                        a = HH(a, b, c, d, x[k + 1], 4, 0xA4BEEA44);
                        d = HH(d, a, b, c, x[k + 4], 11, 0x4BDECFA9);
                        c = HH(c, d, a, b, x[k + 7], 16, 0xF6BB4B60);
                        b = HH(b, c, d, a, x[k + 10], 23, 0xBEBFBC70);
                        a = HH(a, b, c, d, x[k + 13], 4, 0x289B7EC6);
                        d = HH(d, a, b, c, x[k + 0], 11, 0xEAA127FA);
                        c = HH(c, d, a, b, x[k + 3], 16, 0xD4EF3085);
                        b = HH(b, c, d, a, x[k + 6], 23, 0x4881D05);
                        a = HH(a, b, c, d, x[k + 9], 4, 0xD9D4D039);
                        d = HH(d, a, b, c, x[k + 12], 11, 0xE6DB99E5);
                        c = HH(c, d, a, b, x[k + 15], 16, 0x1FA27CF8);
                        b = HH(b, c, d, a, x[k + 2], 23, 0xC4AC5665);
                        
                        a = II(a, b, c, d, x[k + 0], 6, 0xF4292244);
                        b = II(b, c, d, a, x[k + 1], 10, 0x432AFF97);
                        c = II(c, d, a, b, x[k + 2], 15, 0xAB9423A7);
                        d = II(d, a, b, c, x[k + 3], 21, 0xFC93A039);
                        a = II(a, b, c, d, x[k + 4], 6, 0x655B59C3);
                        d = II(d, a, b, c, x[k + 5], 10, 0x8F0CCC92);
                        c = II(c, d, a, b, x[k + 6], 15, 0xFFEFF47D);
                        b = II(b, c, d, a, x[k + 7], 21, 0x85845DD1);
                        a = II(a, b, c, d, x[k + 8], 6, 0x6FA87E4F);
                        d = II(d, a, b, c, x[k + 9], 10, 0xFE2CE6E0);
                        c = II(c, d, a, b, x[k + 10], 15, 0xA3014314);
                        b = II(b, c, d, a, x[k + 11], 21, 0x4E0811A1);
                        a = II(a, b, c, d, x[k + 12], 6, 0xF7537E82);
                        d = II(d, a, b, c, x[k + 13], 10, 0xBD3AF235);
                        c = II(c, d, a, b, x[k + 14], 15, 0x2AD7D2BB);
                        b = II(b, c, d, a, x[k + 15], 21, 0xEB86D391);
                        
                        a = addUnsigned(a, AA);
                        b = addUnsigned(b, BB);
                        c = addUnsigned(c, CC);
                        d = addUnsigned(d, DD);
                    }
                    
                    const result = wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
                    return result.toLowerCase();
                };
            
                return stringToMd5(paramString);
            };

            return md5(paramString);
        };

        // Generate signature
        const signature = generateSignature(paymentData, passphrase);
        paymentData.signature = signature;

        // Build PayFast payment form URL
        const payfastUrl = 'https://www.payfast.co.za/eng/process';
        const formParams = new URLSearchParams();
        
        // Add all parameters to form
        Object.entries(paymentData).forEach(([key, value]) => {
            if (value !== null && value !== undefined && value !== '') {
                formParams.append(key, value.toString());
            }
        });

        const formData = formParams.toString();
        const paymentUrl = `${payfastUrl}?${formData}`;

        // Log the payment update attempt
        const logResponse = await fetch(`${supabaseUrl}/rest/v1/payfast_transactions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                member_id: memberId,
                transaction_type: 'payment_update',
                amount: currentAmount,
                status: 'initiated',
                payment_id: paymentData.m_payment_id,
                payfast_subscription_id: null,
                payfast_response: { 
                    payment_url: paymentUrl,
                    member_id: memberId,
                    update_type: 'payment_method_update'
                },
                error_message: null
            })
        });

        if (!logResponse.ok) {
            console.warn('Failed to log payment update transaction');
        }

        return new Response(JSON.stringify({
            success: true,
            paymentUrl,
            memberId,
            transactionId: paymentData.m_payment_id,
            amount: currentAmount,
            message: 'Payment method update initiated successfully'
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('PayFast payment update error:', error);
        
        return new Response(JSON.stringify({
            success: false,
            error: error.message || 'Payment update failed'
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});