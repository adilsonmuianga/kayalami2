import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata = { title: "Acesso à administração", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams?: Promise<{ error?: string }> }) {
  const params = searchParams ? await searchParams : {};
  const initialError = params.error === "acesso-reservado" ? "Esta conta não tem funções administrativas. Inicie sessão com uma conta de gestão." : undefined;
  return (
    <AuthShell title="Gestão com propósito." intro="Acesso reservado à equipa KAYALAMI." admin>
      <AuthForm mode="login" next="/admin" admin initialError={initialError} />
    </AuthShell>
  );
}
