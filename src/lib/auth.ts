import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const staffRoles = new Set(["super_admin", "admin", "editor", "publisher", "media_manager", "viewer"]);

export const getIdentity = cache(async () => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  // A fresh Auth-server lookup rejects revoked/deleted users; never trust getSession().user.
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.is_anonymous || !user.email_confirmed_at) return null;
  const [{ data: roleRows, error: roleError }, { data: assurance, error: assuranceError }] = await Promise.all([
    supabase.rpc("get_my_roles"),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  const roles = roleError || !Array.isArray(roleRows) ? [] : roleRows.flatMap((row: { role?: unknown }) => typeof row.role === "string" ? [row.role] : []);
  return { supabase, user, roles, isStaff: roles.some((role) => staffRoles.has(role)), aal: assuranceError ? "aal1" : assurance?.currentLevel ?? "aal1" };
});

export async function requireStaff() {
  const identity = await getIdentity();
  if (!identity?.isStaff) throw new Error("Acesso reservado à equipa autorizada.");
  if (identity.aal !== "aal2") throw new Error("Conclua a verificação em dois passos para continuar.");
  return identity;
}
