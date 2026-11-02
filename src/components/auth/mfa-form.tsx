"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { safeRedirect } from "@/lib/auth-helpers";
import { LoaderCircle, ShieldCheck } from "lucide-react";

export function MfaForm({ existingFactorId, next }: { existingFactorId?: string; next: string }) {
  const router = useRouter();
  const [factorId, setFactorId] = useState(existingFactorId ?? "");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function enroll() {
    setBusy(true); setError("");
    try {
      const supabase = createClient();
      // Remove abandoned, unverified enrollments so a retry does not exhaust factor limits.
      const { data: factors } = await supabase.auth.mfa.listFactors();
      for (const factor of factors?.all ?? []) if (factor.status === "unverified" && factor.factor_type === "totp") await supabase.auth.mfa.unenroll({ factorId: factor.id });
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `KAYALAMI ${new Date().toISOString().slice(0, 10)}`, issuer: "KAYALAMI" });
      if (enrollError || !data) { setError("Não foi possível iniciar a configuração. Volte a entrar e tente novamente."); return; }
      setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret);
    } catch { setError("Serviço indisponível. Tente novamente."); } finally { setBusy(false); }
  }
  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const code = String(new FormData(event.currentTarget).get("code") ?? "");
    if (!/^\d{6}$/.test(code)) { setError("Introduza os seis algarismos da aplicação autenticadora."); return; }
    setBusy(true);
    try {
      const { error: verifyError } = await createClient().auth.mfa.challengeAndVerify({ factorId, code });
      if (verifyError) { setError("Código inválido ou expirado. Use o código actual da sua aplicação."); return; }
      router.replace(safeRedirect(next, "/admin")); router.refresh();
    } catch { setError("Não foi possível verificar o código. Tente novamente."); } finally { setBusy(false); }
  }
  return <div className="ka-form">
    {!factorId ? <><p>Adicione a conta à sua aplicação autenticadora para proteger o acesso à administração.</p><button className="ka-submit" onClick={enroll} disabled={busy}>{busy ? <LoaderCircle className="ka-spin" size={18}/> : <ShieldCheck size={18}/>} Configurar verificação em dois passos</button></> : <>
      {qr && <div className="ka-mfa-setup"><p>Leia o código QR com uma aplicação autenticadora e introduza o código gerado.</p>{/* Supabase-issued SVG is encoded as an image; never injected into the DOM. */}<img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`} alt="Código QR para configurar a autenticação em dois passos" width={200} height={200}/><details><summary>Não consigo ler o código QR</summary><p>Introduza esta chave na aplicação autenticadora:</p><code>{secret}</code></details></div>}
      <form className="ka-form" onSubmit={verify}><label className="ka-field">Código de verificação<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} minLength={6} required placeholder="000000" disabled={busy}/></label><button className="ka-submit" disabled={busy}>{busy ? "A verificar…" : "Verificar e continuar"}</button></form>
    </>}
    {error && <p className="ka-form-error" role="alert">{error}</p>}
    <form method="post" action="/auth/signout"><button className="ka-text-button">Terminar sessão</button></form>
  </div>;
}
