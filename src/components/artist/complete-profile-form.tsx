"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  FileCheck,
  FileText,
  Landmark,
  LoaderCircle,
  Music,
  Save,
  Send,
  ShieldCheck,
  User,
  UploadCloud,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import {
  type ArtistMembershipData,
  type MemberType,
  MOZAMBIQUE_BANKS,
  PROVINCES_MZ,
  PROFESSIONAL_CATEGORIES,
  RIGHTS_CATEGORIES
} from "@/lib/membership";

interface CompleteProfileFormProps {
  initialData?: Partial<ArtistMembershipData> | null;
  defaultFullName?: string;
  defaultEmail?: string;
  defaultMemberType?: MemberType;
}

export function CompleteProfileForm({
  initialData,
  defaultFullName = "",
  defaultEmail = "",
  defaultMemberType = "writer",
}: CompleteProfileFormProps) {
  const router = useRouter();

  // Split default full name if not already provided
  const nameParts = defaultFullName.trim().split(" ");
  const defaultFirstName = nameParts[0] || "";
  const defaultLastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";

  const [memberType, setMemberType] = useState<MemberType>(
    initialData?.member_type || defaultMemberType || "writer"
  );
  const [title, setTitle] = useState(initialData?.title || "Sr.");
  const [firstName, setFirstName] = useState(initialData?.first_name || defaultFirstName);
  const [middleName, setMiddleName] = useState(initialData?.middle_name || "");
  const [lastName, setLastName] = useState(initialData?.last_name || defaultLastName);
  const [stageName, setStageName] = useState(initialData?.stage_name || defaultFullName);
  const [dateOfBirth, setDateOfBirth] = useState(initialData?.date_of_birth || "");
  const [nationality, setNationality] = useState(initialData?.nationality || "Moçambicana");
  const [idType, setIdType] = useState<"bi" | "passaporte" | "dire">(initialData?.id_type || "bi");
  const [idNumber, setIdNumber] = useState(initialData?.id_number || "");
  const [idIssueDate, setIdIssueDate] = useState(initialData?.id_issue_date || "");
  const [idExpiryDate, setIdExpiryDate] = useState(initialData?.id_expiry_date || "");
  const [nuit, setNuit] = useState(initialData?.nuit || "");
  const [phone, setPhone] = useState(initialData?.phone || "");
  const [address, setAddress] = useState(initialData?.address || "");
  const [postalCode, setPostalCode] = useState(initialData?.postal_code || "");
  const [city, setCity] = useState(initialData?.city || "Maputo");
  const [province, setProvince] = useState(initialData?.province || "Maputo Cidade");

  // Musical Rights
  const [professionalCategories, setProfessionalCategories] = useState<string[]>(
    initialData?.professional_categories || ["letra", "musica"]
  );
  const [rightsCategory, setRightsCategory] = useState(
    initialData?.rights_category || (memberType === "publisher" ? "publisher" : "autor_compositor")
  );
  const [territory, setTerritory] = useState<"mocambique" | "mundial">(
    initialData?.territory || "mundial"
  );
  const [otherSocietyEnrolled, setOtherSocietyEnrolled] = useState(
    initialData?.other_society_enrolled || false
  );
  const [otherSocietyName, setOtherSocietyName] = useState(initialData?.other_society_name || "");
  const [otherSocietyTerritory, setOtherSocietyTerritory] = useState(
    initialData?.other_society_territory || ""
  );

  // Banking
  const [bankName, setBankName] = useState(initialData?.bank_name || "Millennium BIM (Banco Internacional de Moçambique)");
  const [accountHolder, setAccountHolder] = useState(initialData?.account_holder || defaultFullName);
  const [accountNumber, setAccountNumber] = useState(initialData?.account_number || "");
  const [nib, setNib] = useState(initialData?.nib || "");
  const [iban, setIban] = useState(initialData?.iban || "MZ59");
  const [swiftBic, setSwiftBic] = useState(initialData?.swift_bic || "");

  // Documents
  const [idDocumentUrl, setIdDocumentUrl] = useState(initialData?.id_document_url || "");
  const [bankProofUrl, setBankProofUrl] = useState(initialData?.bank_proof_url || "");
  const [termsAccepted, setTermsAccepted] = useState(initialData?.terms_accepted || false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isSubmitted = initialData?.status === "submitted" || initialData?.status === "under_review" || initialData?.status === "approved";

  function toggleCategory(catId: string) {
    setProfessionalCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  }

  async function handleSubmit(intent: "draft" | "submit") {
    setError("");
    setSuccess("");

    if (intent === "submit") {
      if (!firstName.trim() || !lastName.trim()) {
        setError("Por favor, preencha o seu Primeiro Nome e Apelidos.");
        return;
      }
      if (!stageName.trim()) {
        setError("Por favor, indique o seu Nome Artístico / Pseudónimo (Stage Name).");
        return;
      }
      if (!nuit.trim()) {
        setError("Por favor, introduza o seu NUIT (Número de Identificação Tributária).");
        return;
      }
      if (!idNumber.trim()) {
        setError("Por favor, introduza o número do seu documento de identificação (BI / Passaporte).");
        return;
      }
      if (!nib.trim() || !accountNumber.trim()) {
        setError("Por favor, preencha os dados bancários (Número de conta e NIB) para pagamento de direitos.");
        return;
      }
      if (professionalCategories.length === 0) {
        setError("Selecione pelo menos uma categoria profissional musical.");
        return;
      }
      if (!termsAccepted) {
        setError("Deve aceitar a Declaração de Admissão e Mandato de Direitos de Autor para concluir.");
        return;
      }
    }

    setBusy(true);

    try {
      const payload = {
        member_type: memberType,
        title,
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        stage_name: stageName,
        date_of_birth: dateOfBirth || "2000-01-01",
        nationality,
        id_type: idType,
        id_number: idNumber,
        id_issue_date: idIssueDate,
        id_expiry_date: idExpiryDate,
        nuit,
        phone,
        address,
        postal_code: postalCode,
        city,
        province,
        professional_categories: professionalCategories,
        rights_category: rightsCategory,
        territory,
        other_society_enrolled: otherSocietyEnrolled,
        other_society_name: otherSocietyName,
        other_society_territory: otherSocietyTerritory,
        bank_name: bankName,
        account_holder: accountHolder,
        account_number: accountNumber,
        nib,
        iban,
        swift_bic: swiftBic,
        id_document_url: idDocumentUrl || null,
        bank_proof_url: bankProofUrl || null,
        terms_accepted: termsAccepted,
        is_draft: intent === "draft",
      };

      const res = await fetch("/api/artist/membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível gravar a ficha. Verifique os campos.");
        return;
      }

      setSuccess(data.message);
      if (intent === "submit") {
        setTimeout(() => {
          router.push("/artista");
          router.refresh();
        }, 1500);
      }
    } catch {
      setError("Erro de ligação. Verifique a internet e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ka-complete-profile" style={{ maxWidth: 860, margin: "0 auto" }}>
      {/* CAPASSO-style Heading */}
      <div style={{ marginBottom: 32, paddingBottom: 24, borderBottom: "1px solid #dfe6d5" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <span style={{ background: "#075941", color: "#fff", padding: "4px 10px", borderRadius: 4, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>
            FICHA DE INSCRIÇÃO DE MEMBRO
          </span>
          {isSubmitted && (
            <span style={{ background: "#e8f2e5", color: "#2d6323", padding: "4px 10px", borderRadius: 4, fontSize: 10, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
              <CheckCircle2 size={12} /> INSCRIÇÃO SUBMETIDA
            </span>
          )}
        </div>
        <h1 style={{ fontSize: "clamp(26px, 3.2vw, 38px)", fontWeight: 500, letterSpacing: "-0.04em", margin: "4px 0 10px", color: "#152b23" }}>
          Bem-vindo(a), {firstName || defaultFullName || "Membro"}
        </h1>
        <p style={{ fontSize: 15, color: "#5f6e55", margin: 0, lineHeight: 1.6 }}>
          Por favor, completa a tua Ficha de Inscrição Oficial de{" "}
          <strong>{memberType === "publisher" ? "Editor / Produtor (Publisher Profile)" : "Autor / Compositor (Writer Profile)"}</strong>.
          Estes dados são essenciais para salvaguardar as tuas obras e assegurar a distribuição correta de royalties e direitos autorais.
        </p>
      </div>

      {initialData?.status === "changes_requested" && (
        <div
          style={{
            marginBottom: 28,
            padding: "18px 22px",
            background: "#fffaf0",
            border: "1.5px solid #d99a14",
            borderRadius: 8,
            display: "flex",
            gap: 14,
            alignItems: "flex-start",
          }}
        >
          <AlertCircle size={24} color="#b37c09" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ fontSize: 14, color: "#7a5300", display: "block", marginBottom: 6 }}>
              A Direcção solicitou melhorias / alterações na sua Ficha de Inscrição:
            </strong>
            <p style={{ margin: 0, fontSize: 13, color: "#4f3702", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
              {initialData.review_notes || "Por favor, reveja as informações prestadas e os documentos de suporte antes de re-submeter."}
            </p>
          </div>
        </div>
      )}

      {isSubmitted && initialData?.status !== "changes_requested" && (
        <div className="ka-notice ka-success" style={{ marginBottom: 28, display: "flex", alignItems: "center", gap: 12 }}>
          <ShieldCheck size={28} />
          <div>
            <strong>A sua inscrição foi recebida e está sob análise.</strong>
            <p style={{ margin: "4px 0 0", fontSize: 12 }}>
              A sua ficha oficial está registada no sistema. Pode actualizar qualquer informação abaixo se necessário.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="ka-form-error" role="alert" style={{ marginBottom: 24, display: "flex", alignItems: "center", gap: 10 }}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="ka-notice ka-success" role="status" style={{ marginBottom: 24 }}>
          {success}
        </div>
      )}

      {/* Account Type Selector (Writer vs Publisher) */}
      <section className="ka-form-card" style={{ marginBottom: 24 }}>
        <span className="ka-eyebrow">TIPO DE MEMBRO</span>
        <h2>Modalidade de Inscrição</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 16px",
              borderRadius: 8,
              border: `2px solid ${memberType === "writer" ? "#075941" : "#dfe6d5"}`,
              background: memberType === "writer" ? "#f4f8f2" : "#fff",
              cursor: "pointer",
            }}
          >
            <input
              type="radio"
              name="member_type"
              checked={memberType === "writer"}
              onChange={() => setMemberType("writer")}
              disabled={busy}
              style={{
                width: 18,
                height: 18,
                minWidth: 18,
                minHeight: 18,
                maxWidth: 18,
                maxHeight: 18,
                margin: 0,
                padding: 0,
                flexShrink: 0,
                accentColor: "#075941",
                cursor: "pointer",
              }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
                <Music size={16} color="#075941" /> Autor / Compositor
              </div>
              <small style={{ color: "#63716b", fontSize: 11, display: "block", marginTop: 2 }}>
                Writer / Composer — Letristas, compositores, cantores e beatmakers.
              </small>
            </div>
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 16px",
              borderRadius: 8,
              border: `2px solid ${memberType === "publisher" ? "#075941" : "#dfe6d5"}`,
              background: memberType === "publisher" ? "#f4f8f2" : "#fff",
              cursor: "pointer",
            }}
          >
            <input
              type="radio"
              name="member_type"
              checked={memberType === "publisher"}
              onChange={() => setMemberType("publisher")}
              disabled={busy}
              style={{
                width: 18,
                height: 18,
                minWidth: 18,
                minHeight: 18,
                maxWidth: 18,
                maxHeight: 18,
                margin: 0,
                padding: 0,
                flexShrink: 0,
                accentColor: "#075941",
                cursor: "pointer",
              }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
                <Landmark size={16} color="#075941" /> Editor / Produtor
              </div>
              <small style={{ color: "#63716b", fontSize: 11, display: "block", marginTop: 2 }}>
                Publisher / Label — Editoras musicais, produtoras fonográficas e labels.
              </small>
            </div>
          </label>
        </div>
      </section>

      {/* SECTION 1: Personal & Legal Details */}
      <section className="ka-form-card" style={{ marginBottom: 24 }}>
        <span className="ka-eyebrow">01 / IDENTIFICAÇÃO PESSOAL & LEGAL</span>
        <h2>Dados Civis e de Contacto</h2>

        <div style={{ display: "grid", gridTemplateColumns: "120px 1fr 1fr", gap: 16 }}>
          <label className="ka-field">
            Título *
            <select value={title} onChange={(e) => setTitle(e.target.value)} disabled={busy} style={{ height: 38, minHeight: 38, fontSize: 13, padding: "6px 10px" }}>
              <option value="Sr.">Sr. (Mr)</option>
              <option value="Sra.">Sra. (Mrs/Ms)</option>
              <option value="Dr.">Dr.</option>
              <option value="Dra.">Dra.</option>
              <option value="Prof.">Prof.</option>
            </select>
          </label>

          <label className="ka-field">
            Primeiro Nome (First Name) *
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Ex.: Adilson"
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Nomes do Meio (Middle Name)
            <input
              type="text"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
              placeholder="Ex.: António"
              disabled={busy}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
          <label className="ka-field">
            Apelidos (Last Name) *
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Ex.: Muianga"
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Nome Artístico / Pseudónimo (Stage Name) *
            <input
              type="text"
              value={stageName}
              onChange={(e) => setStageName(e.target.value)}
              placeholder="O nome que assina nas suas obras musicais"
              required
              disabled={busy}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginTop: 16 }}>
          <label className="ka-field">
            Data de Nascimento *
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Nacionalidade *
            <input
              type="text"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              placeholder="Moçambicana"
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            NUIT (Número de Contribuinte) *
            <input
              type="text"
              value={nuit}
              onChange={(e) => setNuit(e.target.value)}
              placeholder="Ex.: 123456789"
              maxLength={9}
              required
              disabled={busy}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "140px 1fr 1fr 1fr", gap: 16, marginTop: 16 }}>
          <label className="ka-field">
            Documento *
            <select value={idType} onChange={(e) => setIdType(e.target.value as any)} disabled={busy} style={{ height: 38, minHeight: 38, fontSize: 13, padding: "6px 10px" }}>
              <option value="bi">BI (B.I.)</option>
              <option value="passaporte">Passaporte</option>
              <option value="dire">DIRE</option>
            </select>
          </label>

          <label className="ka-field">
            Número do Documento *
            <input
              type="text"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder="Ex.: 110100234567M"
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Data de Emissão
            <input
              type="date"
              value={idIssueDate}
              onChange={(e) => setIdIssueDate(e.target.value)}
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Data de Validade
            <input
              type="date"
              value={idExpiryDate}
              onChange={(e) => setIdExpiryDate(e.target.value)}
              disabled={busy}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
          <label className="ka-field">
            Contacto Telefónico / WhatsApp *
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+258 84 000 0000"
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Endereço de Email
            <input
              type="email"
              value={defaultEmail}
              readOnly
              disabled
              style={{ background: "#f5f7ee" }}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 16, marginTop: 16 }}>
          <label className="ka-field">
            Morada Residencial (Rua, Bairro, Casa nº) *
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex.: Rua da Resistência, 123"
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Província *
            <select value={province} onChange={(e) => setProvince(e.target.value)} disabled={busy} style={{ height: 38, minHeight: 38, fontSize: 13, padding: "6px 10px" }}>
              {PROVINCES_MZ.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="ka-field">
            Cidade / Distrito *
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex.: Maputo"
              required
              disabled={busy}
            />
          </label>
        </div>
      </section>

      {/* SECTION 2: Musical Rights & Roles */}
      <section className="ka-form-card" style={{ marginBottom: 24 }}>
        <span className="ka-eyebrow">02 / CATEGORIA PROFISSIONAL & DIREITOS</span>
        <h2>Atribuição e Titularidade Musical</h2>

        <div style={{ marginBottom: 18 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#26382e", display: "block", marginBottom: 10 }}>
            Categorias Profissionais em que atua (Selecione todas as que se aplicam) *
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10 }}>
            {PROFESSIONAL_CATEGORIES.map((cat) => {
              const active = professionalCategories.includes(cat.id);
              return (
                <label
                  key={cat.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 12px",
                    minHeight: 40,
                    borderRadius: 6,
                    border: `1.5px solid ${active ? "#075941" : "#dfe5d8"}`,
                    background: active ? "#f2f7ef" : "#fff",
                    cursor: "pointer",
                    fontSize: 13,
                    boxSizing: "border-box",
                    transition: "border-color 0.15s, background-color 0.15s",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleCategory(cat.id)}
                    disabled={busy}
                    style={{
                      width: 18,
                      height: 18,
                      minWidth: 18,
                      minHeight: 18,
                      maxWidth: 18,
                      maxHeight: 18,
                      margin: 0,
                      padding: 0,
                      flexShrink: 0,
                      accentColor: "#075941",
                      cursor: "pointer",
                    }}
                  />
                  <span style={{ fontWeight: 600, color: active ? "#075941" : "#23372b" }}>{cat.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16, marginTop: 18 }}>
          <label className="ka-field">
            Categoria de Titular de Direitos *
            <select
              value={rightsCategory}
              onChange={(e) => setRightsCategory(e.target.value)}
              disabled={busy}
              style={{ height: 38, minHeight: 38, fontSize: 13, padding: "6px 10px" }}
            >
              {RIGHTS_CATEGORIES.map((rc) => (
                <option key={rc.id} value={rc.id}>
                  {rc.label}
                </option>
              ))}
            </select>
          </label>

          <label className="ka-field">
            Território de Representação dos Direitos *
            <select
              value={territory}
              onChange={(e) => setTerritory(e.target.value as any)}
              disabled={busy}
              style={{ height: 38, minHeight: 38, fontSize: 13, padding: "6px 10px" }}
            >
              <option value="mundial">Mundial (Todos os países — Recomendado)</option>
              <option value="mocambique">Apenas Moçambique</option>
            </select>
          </label>
        </div>

        <div style={{ marginTop: 20, padding: 16, background: "#f8faf5", borderRadius: 8, border: "1px solid #e1e7dc" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={otherSocietyEnrolled}
              onChange={(e) => setOtherSocietyEnrolled(e.target.checked)}
              disabled={busy}
              style={{
                width: 18,
                height: 18,
                minWidth: 18,
                minHeight: 18,
                maxWidth: 18,
                maxHeight: 18,
                margin: 0,
                padding: 0,
                flexShrink: 0,
                accentColor: "#075941",
                cursor: "pointer",
              }}
            />
            <span>Já está inscrito(a) noutra sociedade de gestão de direitos colectivos (ex: SOMAS, SAMRO, SPA, etc.)?</span>
          </label>

          {otherSocietyEnrolled && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 14 }}>
              <label className="ka-field">
                Qual sociedade?
                <input
                  type="text"
                  value={otherSocietyName}
                  onChange={(e) => setOtherSocietyName(e.target.value)}
                  placeholder="Ex.: SOMAS, SAMRO, SPA"
                  disabled={busy}
                />
              </label>

              <label className="ka-field">
                Para que território?
                <input
                  type="text"
                  value={otherSocietyTerritory}
                  onChange={(e) => setOtherSocietyTerritory(e.target.value)}
                  placeholder="Ex.: Moçambique, África do Sul, Portugal"
                  disabled={busy}
                />
              </label>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: Banking Details for Royalties */}
      <section className="ka-form-card" style={{ marginBottom: 24 }}>
        <span className="ka-eyebrow">03 / DADOS BANCÁRIOS PARA ROYALTIES</span>
        <h2>Pagamentos e Distribuição de Proventos</h2>
        <p style={{ fontSize: 12, color: "#63716b", marginTop: 0, marginBottom: 18 }}>
          Estes dados são estritamente privados e encriptados. Serão utilizados para a transferência dos direitos de autor e receitas das suas obras.
        </p>

        <label className="ka-field">
          Instituição Bancária em Moçambique *
          <select value={bankName} onChange={(e) => setBankName(e.target.value)} disabled={busy} style={{ height: 38, minHeight: 38, fontSize: 13, padding: "6px 10px" }}>
            {MOZAMBIQUE_BANKS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
          <label className="ka-field">
            Nome do Titular da Conta *
            <input
              type="text"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder="Exatamente como consta no extracto bancário"
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Número de Conta *
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="Ex.: 60739655"
              required
              disabled={busy}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1.2fr 0.8fr", gap: 16, marginTop: 16 }}>
          <label className="ka-field">
            NIB (21 dígitos) *
            <input
              type="text"
              value={nib}
              onChange={(e) => setNib(e.target.value.replace(/\s+/g, ""))}
              placeholder="000100000006073965557"
              maxLength={21}
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            IBAN Moçambicano (MZ59...) *
            <input
              type="text"
              value={iban}
              onChange={(e) => setIban(e.target.value.toUpperCase().replace(/\s+/g, ""))}
              placeholder="MZ59000100000006073965557"
              maxLength={25}
              required
              disabled={busy}
            />
          </label>

          <label className="ka-field">
            Código SWIFT / BIC
            <input
              type="text"
              value={swiftBic}
              onChange={(e) => setSwiftBic(e.target.value.toUpperCase())}
              placeholder="BIMOMZMXXXX"
              disabled={busy}
            />
          </label>
        </div>
      </section>

      {/* SECTION 4: Supporting Documents */}
      <section className="ka-form-card" style={{ marginBottom: 24 }}>
        <span className="ka-eyebrow">04 / DOCUMENTOS DE SUPORTE</span>
        <h2>Comprovativos para Homologação</h2>
        <p style={{ fontSize: 12, color: "#63716b", marginTop: 0, marginBottom: 18 }}>
          Carregue cópia digital dos seus documentos para homologação oficial. Ficheiros aceites: PDF ou imagem (JPEG, PNG, WebP) até 4 MB.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
          <DocumentUploadBox
            label="Fotocópia de B.I. ou Passaporte (Frente e Verso) *"
            description="Carregue o PDF ou fotografia legível do seu documento de identificação."
            value={idDocumentUrl}
            onChange={setIdDocumentUrl}
            disabled={busy}
          />

          <DocumentUploadBox
            label="Comprovativo de Dados Bancários (NIB / IBAN) *"
            description="Carregue a declaração bancária, extracto ou talão comprovativo emitido pelo banco."
            value={bankProofUrl}
            onChange={setBankProofUrl}
            disabled={busy}
          />
        </div>
      </section>

      {/* SECTION 5: Official Declaration & Terms */}
      <section className="ka-form-card" style={{ marginBottom: 28, background: "#fafbf7", border: "1px solid #d4dfcb" }}>
        <span className="ka-eyebrow">05 / DECLARAÇÃO FORMAL DE ADMISSÃO E MANDATO</span>
        <h2>Termos Estatutários e de Representação</h2>

        <div
          style={{
            maxHeight: 180,
            overflowY: "auto",
            padding: 16,
            background: "#fff",
            borderRadius: 6,
            border: "1px solid #dfe5d8",
            fontSize: 11,
            lineHeight: 1.7,
            color: "#46594b",
            marginBottom: 16,
          }}
        >
          <p style={{ marginTop: 0 }}>
            <strong>DECLARAÇÃO DE ADMISSÃO DE MEMBRO:</strong>
          </p>
          <p>
            Venho por este meio solicitar a minha admissão como Membro da <strong>KAYALAMI — Associação de Artistas de Moçambique</strong>,
            para os fins constantes nos seus Estatutos, que declaro conhecer e aceitar integralmente.
          </p>
          <p>
            No caso de ser aprovado(a), concedo todos os poderes relativos à gestão, proteção e registo dos direitos autorais e conexos sobre as minhas obras musicais,
            presentes e futuras, autorizando a representação, contratação e cobrança das quantias que me forem devidas por qualquer utilização das obras de que sou autor(a),
            intérprete ou produtor(a), salvaguardando sempre a titularidade e o respeito moral da minha criação.
          </p>
          <p style={{ marginBottom: 0 }}>
            Comprometo-me a fornecer informações verídicas e a manter actualizados os dados da minha conta e das obras constantes no meu repertório.
          </p>
        </div>

        <label style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer", fontSize: 13, lineHeight: 1.5 }}>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            required
            disabled={busy}
            style={{ marginTop: 3, width: 18, height: 18, minWidth: 18, minHeight: 18, maxWidth: 18, maxHeight: 18, flexShrink: 0, accentColor: "#075941", cursor: "pointer" }}
          />
          <span>
            <strong>Li, compreendo e aceito os termos da Declaração de Admissão e Representação de Direitos.</strong>{" "}
            Confirmo que as informações prestadas nesta ficha são verdadeiras e correspondem à minha identidade civil e artística.
          </span>
        </label>
      </section>

      {/* Action Buttons */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, paddingBottom: 40 }}>
        <button
          type="button"
          onClick={() => handleSubmit("draft")}
          disabled={busy}
          className="ka-portal-button secondary"
          style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <Save size={16} /> Guardar Rascunho
        </button>

        <button
          type="button"
          onClick={() => handleSubmit("submit")}
          disabled={busy}
          className="ka-portal-button"
          style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "14px 28px", fontSize: 13 }}
        >
          {busy ? (
            <>
              <LoaderCircle className="ka-spin" size={18} /> A gravar…
            </>
          ) : (
            <>
              <Send size={18} /> Submeter Inscrição Oficial
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function DocumentUploadBox({
  label,
  description,
  value,
  onChange,
  disabled,
}: {
  label: string;
  description: string;
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/artist/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Não foi possível carregar o ficheiro.");
        return;
      }

      onChange(data.url);
    } catch {
      setUploadError("Erro de ligação ao carregar o ficheiro. Tente novamente.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div
      style={{
        border: value ? "1.5px solid #2d6323" : "1.5px dashed #bcc8b5",
        background: value ? "#f2f7ef" : "#fafbf8",
        borderRadius: 8,
        padding: "16px 18px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#1b3327", display: "block" }}>{label}</span>
          <small style={{ fontSize: 11, color: "#617367" }}>{description}</small>
        </div>
        {value ? (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 11,
              fontWeight: 700,
              color: "#2d6323",
              background: "#e4efe0",
              padding: "4px 8px",
              borderRadius: 4,
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={13} /> Ficheiro Anexado
          </span>
        ) : null}
      </div>

      {uploadError && (
        <span style={{ fontSize: 11, color: "#a92f29", fontWeight: 600 }}>{uploadError}</span>
      )}

      {value ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="button button-sm button-outline"
            style={{ fontSize: 11, minHeight: 32, padding: "4px 10px", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <ExternalLink size={13} /> Ver Documento Carregado
          </a>
          <label
            style={{
              cursor: disabled || uploading ? "not-allowed" : "pointer",
              fontSize: 11,
              color: "#075941",
              textDecoration: "underline",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {uploading ? <LoaderCircle className="ka-spin" size={13} /> : <UploadCloud size={13} />}
            <span>Substituir ficheiro</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFile}
              disabled={disabled || uploading}
              style={{ display: "none" }}
            />
          </label>
          <button
            type="button"
            onClick={() => onChange("")}
            disabled={disabled || uploading}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              fontSize: 11,
              color: "#a92f29",
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Remover
          </button>
        </div>
      ) : (
        <label
          style={{
            marginTop: 6,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "8px 14px",
            background: "#075941",
            color: "#fff",
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            cursor: disabled || uploading ? "not-allowed" : "pointer",
            width: "fit-content",
          }}
        >
          {uploading ? (
            <>
              <LoaderCircle className="ka-spin" size={15} /> A carregar...
            </>
          ) : (
            <>
              <UploadCloud size={15} /> Seleccionar Ficheiro (PDF ou Imagem)
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFile}
            disabled={disabled || uploading}
            style={{ display: "none" }}
          />
        </label>
      )}
    </div>
  );
}
