import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata = { title: "Criar conta de artista" };
export default function RegisterPage() { return <AuthShell title="A tua arte tem lugar aqui." intro="Cria a tua conta de artista. O próximo passo é dar vida ao teu perfil e apresentar o teu trabalho."><AuthForm mode="register"/></AuthShell>; }
