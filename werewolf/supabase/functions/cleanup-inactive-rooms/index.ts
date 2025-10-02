// Supabase Edge Function for cleaning up inactive rooms
// Deploy this with: supabase functions deploy cleanup-inactive-rooms
// Schedule with cron: Configure in Supabase Dashboard or via API

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  try {
    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Clean up inactive rooms (30+ minutes in lobby with no activity)
    const { error: inactiveError } = await supabase.rpc('cleanup_inactive_rooms')

    if (inactiveError) {
      console.error('Error cleaning up inactive rooms:', inactiveError)
    }

    // Clean up empty rooms
    const { error: emptyError } = await supabase.rpc('cleanup_empty_rooms')

    if (emptyError) {
      console.error('Error cleaning up empty rooms:', emptyError)
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Cleanup completed' }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
