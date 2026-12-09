"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  Search,
  RefreshCw,
  Edit3,
  Trash2,
  Check,
  X,
  LoaderCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Users,
} from "lucide-react";
import { ToastHUD, type ToastFeedback } from "@/components/common/toast-hud";
import { useLanguage } from "@/components/i18n/language-context";

export type AdminRoleKey =
  | "super_admin"
  | "admin"
  | "publisher"
  | "editor"
  | "media_manager"
  | "viewer";

export interface AdminUserItem {
  id: string;
  full_name: string;
  created_at: string;
  roles: string[];
}

interface CandidateProfile {
  id: string;
  full_name: string;
  created_at: string;
}

const ROLE_META: Record<
  AdminRoleKey,
  { label: string; labelEn: string; description: string; descriptionEn: string; bg: string; color: string; border: string }
> = {
  super_admin: {
    label: "Super Administrador",
    labelEn: "Super Admin",
    description: "Controlo total da plataforma, gestão de administradores e auditoria.",
    descriptionEn: "Full platform control, administrator management, and audit log.",
    bg: "#fef3c7",
    color: "#92400e",
    border: "#fcd34d",
  },
  admin: {
    label: "Administrador",
    labelEn: "Administrator",
    description: "Gestão de inscrições, obras musicais, concertos, royalties e conteúdos.",
    descriptionEn: "Manage member registrations, musical works, concerts, royalties, and content.",
    bg: "#eaf5ec",
    color: "#075941",
    border: "#a7f3d0",
  },
  publisher: {
    label: "Publicador",
    labelEn: "Publisher",
    description: "Homologação de obras, publicação de conteúdos e liquidação de proventos.",
    descriptionEn: "Approve musical works, publish content, and process royalty payouts.",
    bg: "#e0f2fe",
    color: "#0369a1",
    border: "#bae6fd",
  },
  editor: {
    label: "Editor",
    labelEn: "Editor",
    description: "Criação e edição de notícias, eventos, projectos e páginas.",
    descriptionEn: "Create and edit news, events, projects, and pages.",
    bg: "#f3e8ff",
    color: "#6b21a8",
    border: "#e9d5ff",
  },
  media_manager: {
    label: "Gestor de Media",
    labelEn: "Media Manager",
    description: "Carregamento e organização de ficheiros, imagens e galerias.",
    descriptionEn: "Upload and organize files, images, and galleries.",
    bg: "#ffedd5",
    color: "#9a3412",
    border: "#fed7aa",
  },
  viewer: {
    label: "Consulta",
    labelEn: "Viewer",
    description: "Acesso apenas de leitura ao painel de gestão.",
    descriptionEn: "Read-only access to the management portal.",
    bg: "#f1f5f9",
    color: "#334155",
    border: "#cbd5e1",
  },
};

const ALL_ROLES = Object.keys(ROLE_META) as AdminRoleKey[];

export function AdminUsersManager({
  currentUserId,
  roles: myRoles,
}: {
  currentUserId: string;
  roles: string[];
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [admins, setAdmins] = useState<AdminUserItem[]>([]);
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<ToastFeedback | null>(null);

  // Create / Promote modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState<"create" | "promote">("create");
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [promoteUserId, setPromoteUserId] = useState("");
  const [createRoles, setCreateRoles] = useState<AdminRoleKey[]>(["admin"]);
  const [createError, setCreateError] = useState("");

  // Edit privileges modal
  const [editingAdmin, setEditingAdmin] = useState<AdminUserItem | null>(null);
  const [editRoles, setEditRoles] = useState<AdminRoleKey[]>([]);
  const [editError, setEditError] = useState("");

  // Revoke / Delete modal
  const [revokingAdmin, setRevokingAdmin] = useState<AdminUserItem | null>(null);
  const [revokeError, setRevokeError] = useState("");

  const isSuperAdmin = myRoles.includes("super_admin");

  async function loadAdmins(withCandidates = false) {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (roleFilter !== "all") qs.set("role", roleFilter);
      if (search.trim()) qs.set("search", search.trim());
      if (withCandidates) qs.set("candidates", "1");

      const res = await fetch(`/api/admin/users?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao carregar administradores.");

      setAdmins(Array.isArray(data.data) ? data.data : []);
      if (Array.isArray(data.candidates)) {
        setCandidates(data.candidates);
        if (data.candidates.length > 0 && !promoteUserId) {
          setPromoteUserId(data.candidates[0].id);
        }
      }
    } catch (err) {
      setToast({
        type: "error",
        title: "Erro ao Carregar Lista",
        message: err instanceof Error ? err.message : "Não foi possível carregar os administradores.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdmins();
  }, [roleFilter]);

  function openCreateModal() {
    setCreateMode("create");
    setNewFullName("");
    setNewEmail("");
    setNewPassword("");
    setShowPass(false);
    setCreateRoles(["admin"]);
    setCreateError("");
    setIsCreateOpen(true);
    loadAdmins(true);
  }

  function toggleRoleInList(list: AdminRoleKey[], role: AdminRoleKey): AdminRoleKey[] {
    return list.includes(role) ? list.filter((r) => r !== role) : [...list, role];
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreateError("");
    if (createRoles.length === 0) {
      setCreateError("Selecione pelo menos um privilégio administrativo.");
      return;
    }

    setBusy(true);
    try {
      const payload =
        createMode === "create"
          ? {
              mode: "create",
              full_name: newFullName.trim(),
              email: newEmail.trim(),
              password: newPassword,
              roles: createRoles,
            }
          : {
              mode: "promote",
              user_id: promoteUserId,
              roles: createRoles,
            };

      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao guardar administrador.");

      setToast({
        type: "success",
        title: createMode === "create" ? "Administrador Criado!" : "Privilégios Atribuídos!",
        message: data.message || "Operação concluída com sucesso.",
      });
      setIsCreateOpen(false);
      loadAdmins();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao processar pedido.";
      setCreateError(msg);
      setToast({ type: "error", title: "Falha ao Adicionar Administrador", message: msg });
    } finally {
      setBusy(false);
    }
  }

  function openEditModal(item: AdminUserItem) {
    setEditingAdmin(item);
    setEditRoles(item.roles.filter((r): r is AdminRoleKey => r in ROLE_META));
    setEditError("");
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAdmin) return;
    if (editRoles.length === 0) {
      setEditError("O administrador deve ter pelo menos 1 privilégio. Para remover todos, use 'Revogar Acesso'.");
      return;
    }

    setBusy(true);
    setEditError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: editingAdmin.id,
          roles: editRoles,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao actualizar privilégios.");

      setToast({
        type: "success",
        title: "Privilégios Actualizados!",
        message: `As permissões de ${editingAdmin.full_name} foram actualizadas.`,
      });
      setEditingAdmin(null);
      loadAdmins();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao actualizar privilégios.";
      setEditError(msg);
      setToast({ type: "error", title: "Falha na Actualização", message: msg });
    } finally {
      setBusy(false);
    }
  }

  async function executeRevokeAdmin() {
    if (!revokingAdmin) return;
    setBusy(true);
    setRevokeError("");
    try {
      const res = await fetch(`/api/admin/users?user_id=${encodeURIComponent(revokingAdmin.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao revogar acesso.");

      setToast({
        type: "success",
        title: "Acesso Administrativo Revogado",
        message: `Todos os privilégios de ${revokingAdmin.full_name} foram removidos.`,
      });
      setRevokingAdmin(null);
      loadAdmins();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao revogar acesso.";
      setRevokeError(msg);
      setToast({ type: "error", title: "Falha ao Revogar", message: msg });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{isEn ? "Administration & Access Control" : "Administração & Controlo de Acessos"}</p>
          <h1>{isEn ? "Administrators and privileges" : "Administradores e privilégios"}</h1>
          <p>
            {isEn
              ? "Exclusive list of accounts with administrative privileges. Create new administrators, promote users, or adjust permissions securely."
              : "Lista exclusiva de contas com privilégios administrativos. Crie novos administradores, promova utilizadores ou ajuste permissões com segurança."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="adm-button" onClick={() => loadAdmins()} disabled={loading}>
            <RefreshCw size={15} className={loading ? "adm-spin" : ""} /> {isEn ? "Refresh" : "Actualizar"}
          </button>
          {isSuperAdmin && (
            <button type="button" className="adm-button adm-button-primary" onClick={openCreateModal}>
              <UserPlus size={16} /> {isEn ? "New Administrator" : "Novo Administrador"}
            </button>
          )}
        </div>
      </div>

      {/* Filter Pills by Role */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 18,
        }}
      >
        <button
          type="button"
          onClick={() => setRoleFilter("all")}
          style={{
            padding: "7px 14px",
            borderRadius: 20,
            fontSize: 12,
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            background: roleFilter === "all" ? "#075941" : "#edf2e8",
            color: roleFilter === "all" ? "#fff" : "#283b30",
          }}
        >
          {isEn ? `All Administrators (${admins.length})` : `Todos os Administradores (${admins.length})`}
        </button>

        {ALL_ROLES.map((rKey) => {
          const meta = ROLE_META[rKey];
          const active = roleFilter === rKey;
          return (
            <button
              key={rKey}
              type="button"
              onClick={() => setRoleFilter(rKey)}
              style={{
                padding: "7px 14px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
                border: active ? `1.5px solid ${meta.color}` : "1px solid #dfe6d8",
                cursor: "pointer",
                background: active ? meta.bg : "#fff",
                color: active ? meta.color : "#394d40",
              }}
            >
              {isEn ? meta.labelEn : meta.label}
            </button>
          );
        })}
      </div>

      {/* Search Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadAdmins();
        }}
        style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}
      >
        <div className="adm-search" style={{ flex: "1 1 260px" }}>
          <Search size={16} />
          <input
            placeholder={isEn ? "Search administrator by name, identifier, or privilege…" : "Pesquisar administrador por nome, identificador ou privilégio…"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="submit" className="adm-button" disabled={loading}>
          {isEn ? "Search" : "Pesquisar"}
        </button>
      </form>

      {/* Responsive Table */}
      <div
        style={{
          width: "100%",
          overflowX: "auto",
          WebkitOverflowScrolling: "touch",
          borderRadius: 8,
          border: "1px solid #dfe6d8",
          background: "#fff",
        }}
      >
        <table className="adm-table" style={{ minWidth: 740, width: "100%", margin: 0 }}>
          <thead>
            <tr>
              <th>{isEn ? "Administrator" : "Administrador"}</th>
              <th>{isEn ? "Identifier" : "Identificador"}</th>
              <th>{isEn ? "Privileges / Roles" : "Privilégios / Funções"}</th>
              <th>{isEn ? "Registered" : "Data de Registo"}</th>
              <th style={{ textAlign: "right" }}>{isEn ? "Actions" : "Ações"}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: 36, color: "#697b6f" }}>
                  {isEn ? "Loading administrators…" : "A carregar lista de administradores…"}
                </td>
              </tr>
            ) : admins.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: 36, color: "#697b6f" }}>
                  {isEn ? "No administrators found with the selected filters." : "Nenhum administrador encontrado com os filtros aplicados."}
                </td>
              </tr>
            ) : (
              admins.map((adm) => {
                const isSelf = adm.id === currentUserId;
                return (
                  <tr key={adm.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <strong style={{ color: "#075941", fontSize: 13 }}>{adm.full_name}</strong>
                        {isSelf && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: "2px 7px",
                              borderRadius: 10,
                              background: "#eaf5ec",
                              color: "#075941",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            {isEn ? "You" : "Você"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontFamily: "monospace", fontSize: 11.5, color: "#54685c" }}>
                        {adm.id}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {adm.roles.map((r) => {
                          const meta = ROLE_META[r as AdminRoleKey];
                          return (
                            <span
                              key={r}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "3px 9px",
                                borderRadius: 12,
                                fontSize: 11,
                                fontWeight: 700,
                                background: meta?.bg || "#edf2e8",
                                color: meta?.color || "#283b30",
                                border: `1px solid ${meta?.border || "#d1d5db"}`,
                              }}
                            >
                              <ShieldCheck size={12} />
                              {meta ? (isEn ? meta.labelEn : meta.label) : r}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td style={{ whiteSpace: "nowrap", fontSize: 12, color: "#4f6356" }}>
                      {new Date(adm.created_at).toLocaleDateString(isEn ? "en-GB" : "pt-MZ")}
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      {isSuperAdmin ? (
                        isSelf ? (
                          <span style={{ fontSize: 11, color: "#7a8a7e", fontStyle: "italic" }}>
                            {isEn ? "Current session (protected)" : "Sessão actual (protegida)"}
                          </span>
                        ) : (
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <button
                              type="button"
                              className="adm-button adm-button-sm"
                              onClick={() => openEditModal(adm)}
                              disabled={busy}
                              title={isEn ? "Edit privileges for this administrator" : "Editar privilégios deste administrador"}
                            >
                              <Edit3 size={14} /> {isEn ? "Edit Privileges" : "Editar Privilégios"}
                            </button>
                            <button
                              type="button"
                              className="adm-button adm-button-sm"
                              style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}
                              onClick={() => {
                                setRevokingAdmin(adm);
                                setRevokeError("");
                              }}
                              disabled={busy}
                              title={isEn ? "Revoke all administrative privileges" : "Revogar todos os privilégios administrativos"}
                            >
                              <Trash2 size={14} /> {isEn ? "Revoke" : "Revogar"}
                            </button>
                          </div>
                        )
                      ) : (
                        <span style={{ fontSize: 11, color: "#7a8a7e" }}>{isEn ? "Super Admin only" : "Apenas Super Admin"}</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Create or Promote Admin */}
      {isCreateOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(10, 24, 18, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 580,
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 20px",
                background: "#075941",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, display: "flex", alignItems: "center", gap: 8, color: "#fff" }}>
                <UserPlus size={18} /> {isEn ? "Add Administrator / Privileges" : "Adicionar Administrador / Privilégios"}
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ padding: 22, overflowY: "auto", fontSize: 13 }}>
              {/* Mode Switcher */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 18 }}>
                <button
                  type="button"
                  onClick={() => setCreateMode("create")}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: createMode === "create" ? "2px solid #075941" : "1px solid #d9ded4",
                    background: createMode === "create" ? "#eaf5ec" : "#fff",
                    color: createMode === "create" ? "#075941" : "#374c40",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {isEn ? "Create New Admin Account" : "Criar Nova Conta Admin"}
                </button>
                <button
                  type="button"
                  onClick={() => setCreateMode("promote")}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: createMode === "promote" ? "2px solid #075941" : "1px solid #d9ded4",
                    background: createMode === "promote" ? "#eaf5ec" : "#fff",
                    color: createMode === "promote" ? "#075941" : "#374c40",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {isEn ? "Promote Existing Account" : "Promover Conta Existente"}
                </button>
              </div>

              {createMode === "create" ? (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <label className="adm-field">
                      <span>{isEn ? "Full Name *" : "Nome Completo *"}</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        placeholder="Ex.: Maria Mondlane"
                        value={newFullName}
                        onChange={(e) => setNewFullName(e.target.value)}
                        disabled={busy}
                      />
                    </label>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, marginBottom: 16 }}>
                    <label className="adm-field">
                      <span>{isEn ? "Institutional / Access Email *" : "Email Institucional / Acesso *"}</span>
                      <input
                        type="email"
                        required
                        placeholder="nome@kayalami.art"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        disabled={busy}
                      />
                    </label>
                    <label className="adm-field">
                      <span>{isEn ? "Initial Password (min. 12 chars) *" : "Palavra-passe Inicial (mín. 12 caract.) *"}</span>
                      <div style={{ position: "relative" }}>
                        <input
                          type={showPass ? "text" : "password"}
                          required
                          minLength={12}
                          placeholder={isEn ? "Minimum 12 characters" : "Mínimo 12 caracteres"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          disabled={busy}
                          style={{ paddingRight: 36 }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(!showPass)}
                          style={{
                            position: "absolute",
                            right: 8,
                            top: "50%",
                            transform: "translateY(-50%)",
                            background: "transparent",
                            border: "none",
                            color: "#5f6e55",
                            cursor: "pointer",
                          }}
                        >
                          {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </label>
                  </div>
                </>
              ) : (
                <div style={{ marginBottom: 16 }}>
                  <label className="adm-field">
                    <span>Selecionar Utilizador Registado para Promover *</span>
                    {candidates.length === 0 ? (
                      <div style={{ padding: 12, background: "#f8faf6", borderRadius: 6, color: "#697b6f", fontSize: 12 }}>
                        Todos os utilizadores actuais já possuem funções administrativas, ou não há candidatos disponíveis.
                      </div>
                    ) : (
                      <select
                        value={promoteUserId}
                        onChange={(e) => setPromoteUserId(e.target.value)}
                        required
                        disabled={busy}
                      >
                        {candidates.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.full_name} ({c.id.slice(0, 8)}…)
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                </div>
              )}

              {/* Role Checkboxes */}
              <div style={{ marginBottom: 16 }}>
                <span style={{ fontWeight: 700, fontSize: 12, color: "#26382e", display: "block", marginBottom: 8 }}>
                  {isEn ? "Privileges to Assign *" : "Privilégios a Atribuir *"}
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
                  {ALL_ROLES.map((rKey) => {
                    const meta = ROLE_META[rKey];
                    const checked = createRoles.includes(rKey);
                    return (
                      <label
                        key={rKey}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 10,
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: checked ? `1.5px solid ${meta.color}` : "1px solid #dfe6d8",
                          background: checked ? meta.bg : "#fff",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setCreateRoles((prev) => toggleRoleInList(prev, rKey))}
                          style={{ marginTop: 2 }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: checked ? meta.color : "#1d2e24", fontSize: 12.5 }}>
                            {isEn ? meta.labelEn : meta.label}
                          </div>
                          <div style={{ fontSize: 11, color: "#54685c" }}>{isEn ? meta.descriptionEn : meta.description}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {createError && (
                <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 14px", borderRadius: 6, fontSize: 12, marginBottom: 14 }}>
                  {createError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 12, borderTop: "1px solid #edf2e8" }}>
                <button type="button" className="adm-button" onClick={() => setIsCreateOpen(false)} disabled={busy}>
                  {isEn ? "Cancel" : "Cancelar"}
                </button>
                <button
                  type="submit"
                  className="adm-button adm-button-primary"
                  disabled={busy || (createMode === "promote" && !promoteUserId)}
                >
                  {busy ? <LoaderCircle size={15} className="adm-spin" /> : <Check size={15} />}
                  {createMode === "create"
                    ? (isEn ? "Create Administrator" : "Criar Administrador")
                    : (isEn ? "Promote to Administrator" : "Promover a Administrador")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Privileges */}
      {editingAdmin && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(10, 24, 18, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 540,
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 20px",
                background: "#075941",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, display: "flex", alignItems: "center", gap: 8, color: "#fff" }}>
                <ShieldCheck size={18} /> {isEn ? "Edit Administrator Privileges" : "Editar Privilégios do Administrador"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ padding: 22, overflowY: "auto", fontSize: 13 }}>
              <div style={{ background: "#f7faf5", padding: "12px 16px", borderRadius: 8, border: "1px solid #dfe6d8", marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "#6a7b70" }}>{isEn ? "Selected Administrator:" : "Administrador Selecionado:"}</div>
                <strong style={{ fontSize: 15, color: "#075941" }}>{editingAdmin.full_name}</strong>
                <div style={{ fontSize: 11, fontFamily: "monospace", color: "#54685c", marginTop: 2 }}>
                  {editingAdmin.id}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8, marginBottom: 16 }}>
                {ALL_ROLES.map((rKey) => {
                  const meta = ROLE_META[rKey];
                  const checked = editRoles.includes(rKey);
                  return (
                    <label
                      key={rKey}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 10,
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: checked ? `1.5px solid ${meta.color}` : "1px solid #dfe6d8",
                        background: checked ? meta.bg : "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setEditRoles((prev) => toggleRoleInList(prev, rKey))}
                        style={{ marginTop: 2 }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, color: checked ? meta.color : "#1d2e24", fontSize: 12.5 }}>
                          {isEn ? meta.labelEn : meta.label}
                        </div>
                        <div style={{ fontSize: 11, color: "#54685c" }}>{isEn ? meta.descriptionEn : meta.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {editError && (
                <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 14px", borderRadius: 6, fontSize: 12, marginBottom: 14 }}>
                  {editError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 12, borderTop: "1px solid #edf2e8" }}>
                <button type="button" className="adm-button" onClick={() => setEditingAdmin(null)} disabled={busy}>
                  {isEn ? "Cancel" : "Cancelar"}
                </button>
                <button type="submit" className="adm-button adm-button-primary" disabled={busy}>
                  {busy ? <LoaderCircle size={15} className="adm-spin" /> : <Check size={15} />} {isEn ? "Save Privileges" : "Guardar Privilégios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Revoke All Privileges */}
      {revokingAdmin && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(10, 24, 18, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 480,
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 20px",
                background: "#991b1b",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, display: "flex", alignItems: "center", gap: 8, color: "#fff" }}>
                <AlertCircle size={18} /> {isEn ? "Revoke Administrative Access" : "Revogar Acesso Administrativo"}
              </h3>
              <button
                type="button"
                onClick={() => setRevokingAdmin(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 22, fontSize: 13 }}>
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 14, marginBottom: 16, color: "#7f1d1d" }}>
                {isEn ? "Are you sure you want to remove all administrative privileges from" : "Tem a certeza que deseja remover todos os privilégios administrativos de"}{" "}
                <strong>{revokingAdmin.full_name}</strong>?
                <div style={{ fontSize: 11.5, marginTop: 6 }}>
                  {isEn
                    ? "This account will immediately lose access to the KAYALAMI management portal and will be removed from the administrators list."
                    : "Esta conta perderá imediatamente o acesso ao painel de gestão da KAYALAMI e deixará de constar na lista de administradores."}
                </div>
              </div>

              {revokeError && (
                <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 14px", borderRadius: 6, fontSize: 12, marginBottom: 14 }}>
                  {revokeError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="adm-button" onClick={() => setRevokingAdmin(null)} disabled={busy}>
                  {isEn ? "Cancel" : "Cancelar"}
                </button>
                <button
                  type="button"
                  className="adm-button"
                  style={{ background: "#dc2626", color: "#fff", border: "none" }}
                  onClick={executeRevokeAdmin}
                  disabled={busy}
                >
                  {busy ? <LoaderCircle size={15} className="adm-spin" /> : <X size={15} />} {isEn ? "Confirm Revocation" : "Confirmar Revogação"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastHUD toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
