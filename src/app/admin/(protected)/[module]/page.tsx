import Link from 'next/link';
import { notFound } from 'next/navigation';
import { KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { getIdentity } from '@/lib/auth';
import { moduleBySlug } from '@/components/admin/config';
import { ResourceManager } from '@/components/admin/resource-manager';
import { SettingsManager } from '@/components/admin/settings-manager';
import { AdminUsersManager } from '@/components/admin/admin-users-manager';

export default async function AdminModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const identity = await getIdentity();
  const roles = identity?.roles ?? [];
  if (module === 'configuracoes' || module === 'seo') return <SettingsManager roles={roles} seoOnly={module === 'seo'} />;
  if (module === 'utilizadores') return <AdminUsersManager currentUserId={identity?.user.id ?? ''} roles={roles} />;
  if (module === 'seguranca') return <><div className="adm-page-header"><div><p className="adm-eyebrow">Administração</p><h1>Segurança da conta</h1><p>Confirme a identidade da sua sessão e mantenha o acesso protegido.</p></div></div><div className="adm-security-grid"><section className="adm-panel adm-security-card"><ShieldCheck size={28} aria-hidden="true" /><h2>Dois factores (MFA)</h2><p>{identity?.aal === 'aal2' ? 'Esta sessão administrativa tem o nível de autenticação AAL2 activo.' : 'Pode activar opcionalmente a verificação em dois passos para maior protecção da sua conta.'}</p><span className={`adm-status ${identity?.aal === 'aal2' ? 'adm-status-published' : 'adm-status-draft'}`}>{identity?.aal === 'aal2' ? 'MFA activo nesta sessão' : 'MFA opcional'}</span><Link className="adm-button" href="/auth/mfa?next=/admin/seguranca">{identity?.aal === 'aal2' ? 'Gerir verificação' : 'Configurar MFA'}</Link></section><section className="adm-panel adm-security-card"><UserCheck size={28} aria-hidden="true" /><h2>A sua identidade</h2><p><strong>{identity?.user.email}</strong></p><p>Funções: {roles.join(', ') || 'Sem função administrativa'}</p><Link className="adm-button" href="/conta">Abrir a minha conta</Link></section><section className="adm-panel adm-security-card"><KeyRound size={28} aria-hidden="true" /><h2>Responsabilidade partilhada</h2><p>Use uma conta individual. Atribua apenas as permissões necessárias e acompanhe as operações no registo de auditoria.</p>{roles.some((role) => ['super_admin','admin'].includes(role)) && <Link className="adm-button" href="/admin/auditoria">Consultar auditoria</Link>}</section></div></>;
  const config = moduleBySlug(module);
  if (!config) notFound();
  return <ResourceManager key={config.resource} config={config} roles={roles} />;
}
