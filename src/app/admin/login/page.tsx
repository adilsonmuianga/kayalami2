import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata = { title: "Acesso à administração", robots: { index: false, follow: false } };
export default function AdminLoginPage() { return <AuthShell title="Gestão com propósito." intro="Acesso reservado à equipa KAYALAMI. A verificação em dois passos é obrigatória." admin><AuthForm mode="login" next="/admin" admin/></AuthShell>; }
