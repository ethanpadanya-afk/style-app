import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://tsergnbcjpruojabjdqr.supabase.co';
const supabaseKey = 'sb_publishable_MboBbmSNiw2PfXT_wcaJcA_HpOAxEZI';

export const supabase = createClient(supabaseUrl, supabaseKey);