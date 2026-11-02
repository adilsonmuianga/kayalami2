import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata = { title: "Recuperar acesso" };
export default function RecoverPage() { return <AuthShell title="Vamos recuperar o acesso." intro="Indica o email da tua conta. Enviamos-te uma ligação segura para criares uma nova palavra-passe."><AuthForm mode="recover"/></AuthShell>; }
