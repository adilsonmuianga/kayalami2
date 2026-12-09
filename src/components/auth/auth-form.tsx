"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { loginSchema, registrationSchema, passwordSchema, safeRedirect } from "@/lib/auth-helpers";
import { useLanguage } from "@/components/i18n/language-context";
import { z } from "zod";

type Mode = "login" | "register" | "recover" | "password";

export function AuthForm({ mode, next = "/artista", admin = false, initialError }: { mode: Mode; next?: string; admin?: boolean; initialError?: string }) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const isEn = language === 'en';
  const labels = {
    login: t('auth.loginBtn', 'Entrar no meu espaço'),
    register: t('auth.registerBtn', 'Criar a minha conta'),
    recover: t('auth.recoverBtn', 'Enviar ligação de recuperação'),
    password: t('auth.savePasswordBtn', 'Guardar nova palavra-passe'),
  };
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage("");
    if (!isSupabaseConfigured) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    const memberType = String(form.get("member_type") ?? "writer");
    const result = mode === "login" ? loginSchema.safeParse({ email, password }) : mode === "register" ? registrationSchema.safeParse({ name, email, password, member_type: memberType, accepted: form.get("accepted") === "on" }) : mode === "recover" ? z.email("Introduza um email válido.").safeParse(email) : passwordSchema.safeParse(password);
    if (!result.success) { setError(result.error.issues[0]?.message ?? "Verifique os campos."); return; }
    if ((mode === "register" || mode === "password") && password !== form.get("confirmation")) { setError("As palavras-passe não coincidem."); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      const destination = safeRedirect(next);
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) {
          setError(
            authError.code === "email_not_confirmed"
              ? "A confirmação de email foi desativada na aplicação. Se esta conta foi criada anteriormente, certifique-se de que a opção 'Confirm email' está desativada no Supabase (Auth > Providers > Email)."
              : "Não foi possível entrar. Verifique o email e a palavra-passe."
          );
          return;
        }
        if (admin) {
          const { data, error: roleError } = await supabase.rpc("get_my_roles");
          const allowed = !roleError && Array.isArray(data) && data.some((row: { role?: string }) => ["super_admin", "admin", "editor", "publisher", "media_manager", "viewer"].includes(row.role ?? ""));
          if (!allowed) { await supabase.auth.signOut(); setError("Esta conta não tem acesso à administração. Use a entrada de artista."); return; }
          router.push(destination);
        } else router.push(destination);
        router.refresh();
      } else if (mode === "register") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              member_type: memberType,
              membership: {
                status: "incomplete",
                member_type: memberType,
                first_name: name.split(" ")[0] || "",
                last_name: name.split(" ").slice(1).join(" ") || "",
              }
            },
            emailRedirectTo: `${window.location.origin}/confirmar-email`
          }
        });
        if (authError) {
          setError(
            authError.code === "over_email_send_rate_limit"
              ? "Aguarde alguns minutos antes de voltar a tentar."
              : "Não foi possível criar a conta. Tente novamente dentro de alguns minutos."
          );
          return;
        }

        if (data.session) {
          router.push("/artista");
          router.refresh();
          return;
        }

        // Tentar autenticação direta imediata
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (!signInError && signInData.session) {
          router.push("/artista");
          router.refresh();
        } else {
          router.push("/artista");
          router.refresh();
        }
      } else if (mode === "recover") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/nova-palavra-passe` });
        if (authError) { setError("Não foi possível enviar a ligação. Aguarde alguns minutos e volte a tentar."); return; }
        setMessage("Se existir uma conta com este email, receberá uma ligação para definir uma nova palavra-passe.");
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setError("A ligação expirou. Peça uma nova ligação de recuperação."); return; }
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) { setError(authError.code === "same_password" ? "Escolha uma palavra-passe diferente da anterior." : "Não foi possível actualizar a palavra-passe. Peça uma nova ligação."); return; }
        await supabase.auth.signOut({ scope: "global" });
        router.push("/entrar?alterada=1"); router.refresh();
      }
    } catch { setError("Não foi possível ligar ao serviço. Verifique a sua ligação e tente novamente."); }
    finally { setBusy(false); }
  }

  return <>
    {!isSupabaseConfigured && <div className="ka-notice" role="status"><strong>{isEn ? "Preparing this space." : "Estamos a preparar este espaço."}</strong><p>{isEn ? "Authentication requires configuring KAYALAMI's Supabase project." : "A autenticação requer a configuração do projecto Supabase da KAYALAMI. A equipa pode consultar o guia de instalação para activar o acesso seguro."}</p></div>}
    {mode === "login" && !admin && <div className="ka-auth-tabs"><span className="active">{t('auth.tabLogin', 'Entrar')}</span><Link href="/registar">{t('auth.tabRegister', 'Criar conta de artista')}</Link></div>}
    {message ? <div className="ka-notice ka-success" role="status"><Mail size={24}/><p>{message}</p><Link href="/entrar">{isEn ? "Back to sign in" : "Voltar à entrada"} <ArrowRight size={16}/></Link></div> : <form className="ka-form" onSubmit={submit} aria-busy={busy}>
      {mode === "register" && <>
        <label className="ka-field">
          {t('auth.fullName', 'Nome artístico / Nome completo')}
          <input name="name" autoComplete="name" required maxLength={120} placeholder={isEn ? "Stage or legal name as on your ID" : "Nome artístico ou civil como no documento"} disabled={busy}/>
        </label>
        <div className="ka-field">
          <span>{t('auth.memberType', 'Tipo de membro / Inscrição musical')}</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "6px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", border: "1px solid #d8e1d5", borderRadius: "6px", background: "#fff", cursor: "pointer", fontSize: "12px", lineHeight: "1.4" }}>
              <input type="radio" name="member_type" value="writer" defaultChecked disabled={busy} style={{ width: "18px", height: "18px", minWidth: "18px", minHeight: "18px", maxWidth: "18px", maxHeight: "18px", flexShrink: 0, margin: 0, padding: 0, accentColor: "#075941" }} />
              <span><strong>{isEn ? "Composer / Author" : "Compositor / Autor"}</strong><br/><small style={{ color: "#63716b" }}>Writer / Composer</small></span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", border: "1px solid #d8e1d5", borderRadius: "6px", background: "#fff", cursor: "pointer", fontSize: "12px", lineHeight: "1.4" }}>
              <input type="radio" name="member_type" value="publisher" disabled={busy} style={{ width: "18px", height: "18px", minWidth: "18px", minHeight: "18px", maxWidth: "18px", maxHeight: "18px", flexShrink: 0, margin: 0, padding: 0, accentColor: "#075941" }} />
              <span><strong>{isEn ? "Publisher / Label" : "Editor / Produtor"}</strong><br/><small style={{ color: "#63716b" }}>Publisher / Label</small></span>
            </label>
          </div>
        </div>
      </>}
      {mode !== "password" && <label className="ka-field">{t('auth.email', 'Endereço de email')}<div className="ka-input-icon"><Mail size={18}/><input name="email" type="email" autoComplete="email" required maxLength={254} placeholder={t('auth.emailPlaceholder', 'o.teu.email@exemplo.com')} disabled={busy}/></div></label>}
      {mode !== "recover" && <label className="ka-field"><span>{mode === "password" ? t('auth.newPassword', 'Nova palavra-passe') : t('auth.password', 'Palavra-passe')}</span><div className="ka-input-icon"><LockKeyhole size={18}/><input name="password" type={visible ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? 1 : 12} maxLength={128} required placeholder={mode === "login" ? t('auth.passwordPlaceholder', 'A tua palavra-passe') : t('auth.newPasswordPlaceholder', 'Pelo menos 12 caracteres')} disabled={busy}/><button className="ka-show-password" type="button" aria-label={visible ? t('auth.hidePassword', 'Ocultar palavra-passe') : t('auth.showPassword', 'Mostrar palavra-passe')} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>}
      {(mode === "register" || mode === "password") && <label className="ka-field">{isEn ? "Confirm password" : "Confirmar palavra-passe"}<input name="confirmation" type={visible ? "text" : "password"} autoComplete="new-password" required minLength={12} maxLength={128} disabled={busy}/></label>}
      {mode === "login" && <div className="ka-form-inline"><span>{t('auth.protectedSession', 'Sessão protegida')}</span><Link href="/recuperar">{t('auth.forgotPassword', 'Esqueceste a palavra-passe?')}</Link></div>}
      {mode === "register" && <label className="ka-checkbox"><input type="checkbox" name="accepted" required disabled={busy}/><span>{isEn ? <>I have read and accept the <Link href="/privacidade" target="_blank" rel="noopener noreferrer">privacy policy</Link>. My data and works will only be published after my consent and team review.</> : <>Li e aceito a <Link href="/privacidade" target="_blank" rel="noopener noreferrer">política de privacidade</Link>. Os meus dados e obras só serão publicados após o meu consentimento e revisão da equipa.</>}</span></label>}
      {error && <p className="ka-form-error" role="alert">{error}</p>}
      <button className="ka-submit" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? <><LoaderCircle className="ka-spin" size={18}/> {t('auth.processing', 'A processar…')}</> : <>{labels[mode]}<ArrowRight size={18}/></>}</button>
    </form>}
    {mode === "login" && !admin && <p className="ka-form-note">{t('auth.noAccount', 'Ainda não fazes parte?')} <Link href="/registar">{t('auth.registerLink', 'Cria a tua conta')}</Link></p>}
    {mode === "register" && <p className="ka-form-note">{t('auth.hasAccount', 'Já tens uma conta?')} <Link href="/entrar">{t('auth.signInLink', 'Entra no teu espaço')}</Link></p>}
    {mode === "recover" && <p className="ka-form-note"><Link href="/entrar">{isEn ? "Back to sign in" : "Voltar à entrada"}</Link></p>}
    {admin && <p className="ka-form-note">{isEn ? "Are you an artist?" : "És artista?"} <Link href="/entrar">{isEn ? "Sign in to the artist portal" : "Entra no portal do artista"}</Link></p>}
  </>;
}
