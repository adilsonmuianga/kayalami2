import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Database, ShieldCheck } from 'lucide-react';
import { getIdentity } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/env';
import { AdminShell } from '@/components/admin/admin-shell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Gestão | KAYALAMI', robots: { index: false, follow: false } };

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) return <main className="adm-configuration"><div><Database size={36} aria-hidden="true" /><p className="adm-eyebrow">KAYALAMI · Administração</p><h1>A ligação segura está a ser preparada.</h1><p>O painel fica disponível depois de configurar o projecto Supabase e aplicar as migrações.</p><Link href="/" className="adm-button adm-button-primary">Voltar ao website</Link><small><ShieldCheck size={16} aria-hidden="true" />O acesso administrativo exige uma conta com permissões de gestão.</small></div></main>;
  const identity = await getIdentity();
  if (!identity) redirect('/admin/login');
  if (!identity.isStaff) redirect('/admin/login?error=acesso-reservado');
  if (identity.aal !== 'aal2') redirect('/auth/mfa?next=/admin');
  return <AdminShell email={identity.user.email ?? 'Conta da equipa'} roles={identity.roles}>{children}</AdminShell>;
}
