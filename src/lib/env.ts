export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export function requireSupabaseEnvironment() {
  if (!isSupabaseConfigured) throw new Error("A ligação segura ainda não está configurada. Contacte a equipa KAYALAMI.");
  return { url: supabaseUrl, key: supabaseKey };
}
