const SUPABASE_URL = 'https://vhlhthpewfcmekknymaq.supabase.co';

const SUPABASE_ANON_KEY = 'sb_publishable_CIBJj094S8aIpQRN842gGw_hoA_jSbT';

window.novocainSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);