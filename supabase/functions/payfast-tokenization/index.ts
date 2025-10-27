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
        const { memberId, amount, packageId, email, firstName, lastName } = await req.json();

        // Validate required parameters
        if (!memberId || !amount || !packageId || !email || !firstName || !lastName) {
            throw new Error('Missing required parameters: memberId, amount, packageId, email, firstName, lastName');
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

        // Get package details
        const packageResponse = await fetch(`${supabaseUrl}/rest/v1/packages?id=eq.${packageId}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!packageResponse.ok) {
            throw new Error('Failed to fetch package details');
        }

        const packages = await packageResponse.json();
        if (packages.length === 0) {
            throw new Error('Package not found');
        }

        const package_ = packages[0];

        // Create PayFast payment data
        const paymentData = {
            // Merchant details
            merchant_id: merchantId,
            merchant_key: merchantKey,
            
            // Transaction details
            amount: amount.toFixed(2),
            item_name: `Fight Club SA - ${package_.name}`,
            item_description: `Membership: ${package_.name} for ${firstName} ${lastName}`,
            
            // Custom fields
            custom_str1: member.id, // Member ID for reference
            custom_str2: packageId, // Package ID for reference
            custom_str3: member.member_id, // FC Account Number
            custom_int1: package_.duration_months,
            
            // URLs
            return_url: `https://uumf40yofjs5.space.minimax.io/join/payment-success?member=${memberId}`,
            cancel_url: `https://uumf40yofjs5.space.minimax.io/join/payment-cancel?member=${memberId}`,
            notify_url: `https://glgrtpioqlztejyjwlwe.supabase.co/functions/v1/payfast-webhook`,
            
            // Tokenization
            subscription_type: '2', // Recurring billing
            billing_date: member.first_billing_date,
            recurring_amount: amount.toFixed(2),
            frequency: '3', // Monthly
            cycles: package_.duration_months > 1 ? package_.duration_months : '0', // 0 = infinite for month-to-month
            
            // Customer details
            name_first: firstName,
            name_last: lastName,
            email_address: email,
            
            // Additional fields
            m_payment_id: `FC-${member.member_id}-${Date.now()}`,
            payment_method: 'cc' // Credit card only for tokenization
        };

        // Generate signature using PayFast-specific parameter order
        const generateSignature = (data, passPhrase) => {
            // PayFast requires SPECIFIC parameter order (not alphabetical)
            const orderedParams = [
                'merchant_id', 'merchant_key', 'return_url', 'cancel_url', 'notify_url',
                'name_first', 'name_last', 'email_address', 'm_payment_id', 'amount',
                'item_name', 'item_description', 'subscription_type', 'billing_date',
                'recurring_amount', 'frequency', 'cycles', 'payment_method',
                'custom_str1', 'custom_str2', 'custom_str3', 'custom_int1'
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
            
                const f = (x, y, z) => (x & y) | ((~x) & z);
                const g = (x, y, z) => (x & z) | (y & (~z));
                const h = (x, y, z) => x ^ y ^ z;
                const i = (x, y, z) => y ^ (x | (~z));
            
                const ff = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(f(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const gg = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(g(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const hh = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(h(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const ii = (a, b, c, d, x, s, ac) => {
                    a = addUnsigned(a, addUnsigned(addUnsigned(i(b, c, d), x), ac));
                    return addUnsigned(rotateLeft(a, s), b);
                };
            
                const convertToWordArray = (str) => {
                    let lWordCount;
                    const lMessageLength = str.length;
                    const lNumberOfWords_temp1 = lMessageLength + 8;
                    const lNumberOfWords_temp2 = (lNumberOfWords_temp1 - (lNumberOfWords_temp1 % 64)) / 64;
                    const lNumberOfWords = (lNumberOfWords_temp2 + 1) * 16;
                    const lWordArray = new Array(lNumberOfWords - 1);
                    let lBytePosition = 0;
                    let lByteCount = 0;
                    while (lByteCount < lMessageLength) {
                        lWordCount = (lByteCount - (lByteCount % 4)) / 4;
                        lBytePosition = (lByteCount % 4) * 8;
                        lWordArray[lWordCount] = (lWordArray[lWordCount] | (str.charCodeAt(lByteCount) << lBytePosition));
                        lByteCount++;
                    }
                    lWordCount = (lByteCount - (lByteCount % 4)) / 4;
                    lBytePosition = (lByteCount % 4) * 8;
                    lWordArray[lWordCount] = lWordArray[lWordCount] | (0x80 << lBytePosition);
                    lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
                    lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
                    return lWordArray;
                };
            
                const wordToHex = (lValue) => {
                    let wordToHexValue = '';
                    let wordToHexValue_temp = '';
                    let lByte, lCount;
                    for (lCount = 0; lCount <= 3; lCount++) {
                        lByte = (lValue >>> (lCount * 8)) & 255;
                        wordToHexValue_temp = '0' + lByte.toString(16);
                        wordToHexValue = wordToHexValue + wordToHexValue_temp.substr(wordToHexValue_temp.length - 2, 2);
                    }
                    return wordToHexValue;
                };
            
                const x = convertToWordArray(str);
                let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
            
                for (let k = 0; k < x.length; k += 16) {
                    const AA = a, BB = b, CC = c, DD = d;
                    a = ff(a, b, c, d, x[k + 0], 7, 0xD76AA478);
                    d = ff(d, a, b, c, x[k + 1], 12, 0xE8C7B756);
                    c = ff(c, d, a, b, x[k + 2], 17, 0x242070DB);
                    b = ff(b, c, d, a, x[k + 3], 22, 0xC1BDCEEE);
                    a = ff(a, b, c, d, x[k + 4], 7, 0xF57C0FAF);
                    d = ff(d, a, b, c, x[k + 5], 12, 0x4787C62A);
                    c = ff(c, d, a, b, x[k + 6], 17, 0xA8304613);
                    b = ff(b, c, d, a, x[k + 7], 22, 0xFD469501);
                    a = ff(a, b, c, d, x[k + 8], 7, 0x698098D8);
                    d = ff(d, a, b, c, x[k + 9], 12, 0x8B44F7AF);
                    c = ff(c, d, a, b, x[k + 10], 17, 0xFFFF5BB1);
                    b = ff(b, c, d, a, x[k + 11], 22, 0x895CD7BE);
                    a = ff(a, b, c, d, x[k + 12], 7, 0x6B901122);
                    d = ff(d, a, b, c, x[k + 13], 12, 0xFD987193);
                    c = ff(c, d, a, b, x[k + 14], 17, 0xA679438E);
                    b = ff(b, c, d, a, x[k + 15], 22, 0x49B40821);
                    a = gg(a, b, c, d, x[k + 1], 5, 0xF61E2562);
                    d = gg(d, a, b, c, x[k + 6], 9, 0xC040B340);
                    c = gg(c, d, a, b, x[k + 11], 14, 0x265E5A51);
                    b = gg(b, c, d, a, x[k + 0], 20, 0xE9B6C7AA);
                    a = gg(a, b, c, d, x[k + 5], 5, 0xD62F105D);
                    d = gg(d, a, b, c, x[k + 10], 9, 0x2441453);
                    c = gg(c, d, a, b, x[k + 15], 14, 0xD8A1E681);
                    b = gg(b, c, d, a, x[k + 4], 20, 0xE7D3FBC8);
                    a = gg(a, b, c, d, x[k + 9], 5, 0x21E1CDE6);
                    d = gg(d, a, b, c, x[k + 14], 9, 0xC33707D6);
                    c = gg(c, d, a, b, x[k + 3], 14, 0xF4D50D87);
                    b = gg(b, c, d, a, x[k + 8], 20, 0x455A14ED);
                    a = gg(a, b, c, d, x[k + 13], 5, 0xA9E3E905);
                    d = gg(d, a, b, c, x[k + 2], 9, 0xFCEFA3F8);
                    c = gg(c, d, a, b, x[k + 7], 14, 0x676F02D9);
                    b = gg(b, c, d, a, x[k + 12], 20, 0x8D2A4C8A);
                    a = hh(a, b, c, d, x[k + 5], 4, 0xFFFA3942);
                    d = hh(d, a, b, c, x[k + 8], 11, 0x8771F681);
                    c = hh(c, d, a, b, x[k + 11], 16, 0x6D9D6122);
                    b = hh(b, c, d, a, x[k + 14], 23, 0xFDE5380C);
                    a = hh(a, b, c, d, x[k + 1], 4, 0xA4BEEA44);
                    d = hh(d, a, b, c, x[k + 4], 11, 0x4BDECFA9);
                    c = hh(c, d, a, b, x[k + 7], 16, 0xF6BB4B60);
                    b = hh(b, c, d, a, x[k + 10], 23, 0xBEBFBC70);
                    a = hh(a, b, c, d, x[k + 13], 4, 0x289B7EC6);
                    d = hh(d, a, b, c, x[k + 0], 11, 0xEAA127FA);
                    c = hh(c, d, a, b, x[k + 3], 16, 0xD4EF3085);
                    b = hh(b, c, d, a, x[k + 6], 23, 0x4881D05);
                    a = hh(a, b, c, d, x[k + 9], 4, 0xD9D4D039);
                    d = hh(d, a, b, c, x[k + 12], 11, 0xE6DB99E5);
                    c = hh(c, d, a, b, x[k + 15], 16, 0x1FA27CF8);
                    b = hh(b, c, d, a, x[k + 2], 23, 0xC4AC5665);
                    a = ii(a, b, c, d, x[k + 0], 6, 0xF4292244);
                    d = ii(d, a, b, c, x[k + 7], 10, 0x432AFF97);
                    c = ii(c, d, a, b, x[k + 14], 15, 0xAB9423A7);
                    b = ii(b, c, d, a, x[k + 5], 21, 0xFC93A039);
                    a = ii(a, b, c, d, x[k + 12], 6, 0x655B59C3);
                    d = ii(d, a, b, c, x[k + 3], 10, 0x8F0CCC92);
                    c = ii(c, d, a, b, x[k + 10], 15, 0xFFEFF47D);
                    b = ii(b, c, d, a, x[k + 1], 21, 0x85845DD1);
                    a = ii(a, b, c, d, x[k + 8], 6, 0x6FA87E4F);
                    d = ii(d, a, b, c, x[k + 15], 10, 0xFE2CE6E0);
                    c = ii(c, d, a, b, x[k + 6], 15, 0xA3014314);
                    b = ii(b, c, d, a, x[k + 13], 21, 0x4E0811A1);
                    a = ii(a, b, c, d, x[k + 4], 6, 0xF7537E82);
                    d = ii(d, a, b, c, x[k + 11], 10, 0xBD3AF235);
                    c = ii(c, d, a, b, x[k + 2], 15, 0x2AD7D2BB);
                    b = ii(b, c, d, a, x[k + 9], 21, 0xEB86D391);
                    a = addUnsigned(a, AA);
                    b = addUnsigned(b, BB);
                    c = addUnsigned(c, CC);
                    d = addUnsigned(d, DD);
                }
            
                const temp = wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
                return temp.toLowerCase();
            };
            
            return md5(paramString);
        };

        const signature = generateSignature(paymentData, passphrase);
        paymentData.signature = signature;

        // Create the PayFast payment URL (LIVE MODE - Production)
        const payfastUrl = 'https://www.payfast.co.za/eng/process';
        
        const paymentUrl = `${payfastUrl}?${Object.keys(paymentData)
            .map(key => `${key}=${encodeURIComponent(paymentData[key])}`)
            .join('&')}`;

        // Update member with payment attempt info
        const updateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${memberId}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'payment_pending',
                updated_at: new Date().toISOString()
            })
        });

        if (!updateResponse.ok) {
            console.error('Failed to update member status');
        }

        return new Response(JSON.stringify({
            data: {
                paymentUrl: paymentUrl,
                paymentData: paymentData,
                memberId: memberId,
                amount: amount,
                packageName: package_.name,
                memberAccount: member.member_id
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('PayFast tokenization error:', error);

        const errorResponse = {
            error: {
                code: 'PAYFAST_TOKENIZATION_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});