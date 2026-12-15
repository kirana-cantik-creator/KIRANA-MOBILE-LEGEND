const SUPABASE_URL = "";
const SUPABASE_ANON_KEY = "";

let supabaseClientInstance = null;

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export async function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  if (supabaseClientInstance) return supabaseClientInstance;
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  supabaseClientInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return supabaseClientInstance;
}

export async function signInWithEmail(email, password) {
  const client = await getSupabaseClient();
  if (!client) return { data: null, error: new Error("Supabase belum dikonfigurasi") };
  return client.auth.signInWithPassword({ email, password });
}

export async function signUpWithEmail(email, password) {
  const client = await getSupabaseClient();
  if (!client) return { data: null, error: new Error("Supabase belum dikonfigurasi") };
  return client.auth.signUp({ email, password });
}

export async function signOutUser() {
  const client = await getSupabaseClient();
  if (!client) return { error: null };
  return client.auth.signOut();
}