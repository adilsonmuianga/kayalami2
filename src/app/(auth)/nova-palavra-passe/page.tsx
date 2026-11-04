import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { getIdentity } from "@/lib/auth";
import Link from "next/link";
import { redirect } from 'next/navigation';
export const metadata = { title: "Nova palavra-passe" };
export default async function PasswordPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  // The existing allowlist points directly here. Exchange the PKCE code in the
  // route handler, where session cookies can be written, before showing the form.
  if (typeof code === 'string' && code) redirect(`/auth/callback?${new URLSearchParams({ code, next: '/nova-palavra-passe' })}`);
  const identity = await getIdentity();
  return <AuthShell title="Um novo começo." intro="Escolhe uma palavra-passe longa e única para protegeres a tua conta.">{identity ? <AuthForm mode="password"/> : <div className="ka-notice"><p>Abre a ligação de recuperação enviada para o teu email.</p><Link href="/recuperar">Pedir nova ligação</Link></div>}</AuthShell>;
}
