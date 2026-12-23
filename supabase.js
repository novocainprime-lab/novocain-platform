// NOVOCAIN Supabase browser configuration. Publishable/anon keys are designed for client use.
const SUPABASE_URL = 'https://vhlhthpewfcmekknymaq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ul-gAJnsFwWsvdvXJivOVw_jcXSXV0b';
window.novocainSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
