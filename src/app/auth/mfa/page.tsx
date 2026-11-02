import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth";
import { safeRedirect } from "@/lib/auth-helpers";
import { AuthShell } from "@/components/auth/auth-shell";
import { MfaForm } from "@/components/auth/mfa-form";
export const metadata = { title: "Verificação em dois passos", robots: { index: false, follow: false } };
export default async function MfaPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const identity = await getIdentity();
  if (!identity) redirect("/admin/login");
  if (!identity.isStaff) redirect("/artista");
  const { next: requestedNext } = await searchParams;
  const next = safeRedirect(requestedNext, "/admin");
  if (identity.aal === "aal2") redirect(next);
  const { data, error } = await identity.supabase.auth.mfa.listFactors();
  return <AuthShell title="Mais um passo de segurança." intro="Confirme a sua identidade com a aplicação autenticadora." admin>{error ? <p className="ka-form-error" role="alert">Não foi possível consultar os métodos de verificação. Volte a entrar.</p> : <MfaForm next={next} existingFactorId={data?.totp.find((factor) => factor.status === "verified")?.id}/>}</AuthShell>;
}
