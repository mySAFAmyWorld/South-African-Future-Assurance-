import { createClient } from '@supabase/supabase-js';

// Publishable keys are intended for browser use. RLS protects the data.
// Never place a service-role or secret key in this file.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mkqyowmofykfjhcxdcrx.supabase.co';
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_mi6PR4u_VlMScrVMv9VkeA_s0DWf_4d';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabasePublishableKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
}) : null;
