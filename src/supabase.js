import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ppmbmtxvwclvwjogihmx.supabase.co';
const supabaseKey = 'sb_publishable_LMcWiJ1T-I3lLnBLrN0eXQ_C7-jZkjR';

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);