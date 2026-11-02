import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirect } from "@/lib/auth-helpers";
export const metadata = { title: "Entrar como artista" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string; alterada?: string }> }) {
  const query = await searchParams;
  return <AuthShell title="Bom ter-te de volta." intro="Entra para cuidar do teu perfil, partilhar o teu trabalho e fazer parte da comunidade."><AuthForm mode="login" next={safeRedirect(query.next)} initialError={query.erro ? "A ligação de confirmação é inválida ou expirou. Pede uma nova ligação ou tenta entrar." : undefined}/>{query.alterada && <p className="ka-notice ka-success" role="status">Palavra-passe actualizada. Entra com a tua nova palavra-passe.</p>}</AuthShell>;
}
