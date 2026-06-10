import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Faltan variables de entorno para Supabase');
}

export const supabase = createClient(
  supabaseUrl || 'https://vdfxbjamqlmgsmznnmzv.supabase.co',
  supabaseAnonKey || 'dummy_key'
);
