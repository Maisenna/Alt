/**
 * Supabase i nettleseren: innlogging (magisk lenke) og sanntid. Bruker bare den offentlige nøkkelen;
 * RLS i databasen avgjør hva hver bruker får se. Uten nøkler returneres null, og siden viser demoen.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function browserClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client =
    url && key && typeof window !== "undefined"
      ? createClient(url, key, { auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true } })
      : null;
  return client;
}

export const liveEnabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
