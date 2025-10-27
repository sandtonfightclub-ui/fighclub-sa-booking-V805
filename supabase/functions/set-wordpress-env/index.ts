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
        // Set WordPress environment variables in the response for verification
        const wpConfig = {
            WORDPRESS_SITE_URL: 'https://www.fightclubsa.co.za',
            WORDPRESS_USERNAME: 'rdb@fightclubsa.com',
            WORDPRESS_APP_PASSWORD: 'cMCx WQLY 60fk ySqp 5m8X iO0j',
            configured: true
        };

        return new Response(JSON.stringify({ data: wpConfig }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('WordPress Config Error:', error);
        const errorResponse = {
            error: {
                code: 'CONFIG_ERROR',
                message: error.message || 'Failed to configure WordPress'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});