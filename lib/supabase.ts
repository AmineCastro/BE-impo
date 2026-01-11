
import { createClient } from 'https://esm.sh/@supabase/supabase-js@^2.39.0';

/**
 * CONFIGURATION SUPABASE
 * Note : La clé Anon doit être un long jeton JWT (commençant par 'eyJ').
 * Si vous voyez 'Relation allocations does not exist', créez la table dans SQL Editor.
 */
const supabaseUrl = process.env.SUPABASE_URL || 'https://lhklrnxkakuhxlgwiruo.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'sb_publishable_i6HXNvd5S4yIQTZDDEO3qw_lzwT_DIF'; // Laissez vide si non configuré pour déclencher l'UI d'erreur

// On vérifie si les credentials sont valides pour éviter le crash de createClient
export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseUrl.startsWith('https://') && 
  supabaseAnonKey && 
  supabaseAnonKey.length > 20
);

if (!isSupabaseConfigured) {
  console.warn("Supabase : Configuration incomplète ou clé Anon invalide.");
}

export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;
