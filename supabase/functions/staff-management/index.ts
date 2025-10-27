Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, data } = await req.json();

    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create a simple fetch-based client since we can't import @supabase/supabase-js
    const supabaseRequest = async (table: string, method: string, body?: any, filter?: string) => {
      const url = `${supabaseUrl}/rest/v1/${table}${filter || ''}`;
      const response = await fetch(url, {
        method,
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: body ? JSON.stringify(body) : undefined
      });
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Supabase request failed: ${error}`);
      }
      
      return method === 'DELETE' ? null : await response.json();
    };

    switch (action) {
      case 'create_staff': {
        const { name, surname, email, phone, roles, branch_id, sessionTypes, workHours } = data;

        // Create staff user
        const [staffUser] = await supabaseRequest('staff_users', 'POST', {
          name,
          surname,
          email,
          phone,
          role: roles[0], // Primary role
          branch_id: roles.includes('head_office') ? null : branch_id,
          is_active: true
        });

        const staffId = staffUser.id;

        // Insert roles
        for (const role of roles) {
          await supabaseRequest('staff_roles', 'POST', {
            staff_id: staffId,
            role
          });
        }

        // If trainer, insert specialties and work hours
        if (roles.includes('trainer')) {
          for (const specialty of sessionTypes) {
            await supabaseRequest('trainer_specialties', 'POST', {
              staff_id: staffId,
              specialty_type: specialty
            });
          }

          for (const hours of workHours) {
            await supabaseRequest('trainer_work_hours', 'POST', {
              staff_id: staffId,
              day_of_week: hours.day_of_week,
              start_time: hours.start_time,
              end_time: hours.end_time
            });
          }
        }

        return new Response(
          JSON.stringify({ success: true, data: staffUser }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'update_staff': {
        const { id, name, surname, email, phone, roles, branch_id, sessionTypes, workHours } = data;

        // Update staff user
        await supabaseRequest('staff_users', 'PATCH', {
          name,
          surname,
          email,
          phone,
          role: roles[0],
          branch_id: roles.includes('head_office') ? null : branch_id
        }, `?id=eq.${id}`);

        // Delete and recreate roles
        await supabaseRequest('staff_roles', 'DELETE', null, `?staff_id=eq.${id}`);
        for (const role of roles) {
          await supabaseRequest('staff_roles', 'POST', {
            staff_id: id,
            role
          });
        }

        // Delete and recreate specialties
        await supabaseRequest('trainer_specialties', 'DELETE', null, `?staff_id=eq.${id}`);
        if (roles.includes('trainer')) {
          for (const specialty of sessionTypes) {
            await supabaseRequest('trainer_specialties', 'POST', {
              staff_id: id,
              specialty_type: specialty
            });
          }
        }

        // Delete and recreate work hours
        await supabaseRequest('trainer_work_hours', 'DELETE', null, `?staff_id=eq.${id}`);
        if (roles.includes('trainer')) {
          for (const hours of workHours) {
            await supabaseRequest('trainer_work_hours', 'POST', {
              staff_id: id,
              day_of_week: hours.day_of_week,
              start_time: hours.start_time,
              end_time: hours.end_time
            });
          }
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'delete_staff': {
        const { id } = data;

        // Delete related records first (cascade)
        await supabaseRequest('staff_roles', 'DELETE', null, `?staff_id=eq.${id}`);
        await supabaseRequest('trainer_specialties', 'DELETE', null, `?staff_id=eq.${id}`);
        await supabaseRequest('trainer_work_hours', 'DELETE', null, `?staff_id=eq.${id}`);
        
        // Delete staff user
        await supabaseRequest('staff_users', 'DELETE', null, `?id=eq.${id}`);

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
