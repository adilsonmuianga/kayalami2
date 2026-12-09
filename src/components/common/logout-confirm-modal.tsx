"use client";

import React, { useEffect, useState } from "react";
import { LogOut, X } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-context";

interface LogoutConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  actionUrl: string;
  portalLabel?: string;
  accountLabel?: string;
}

export function LogoutConfirmModal({
  open,
  onCancel,
  actionUrl,
  portalLabel,
  accountLabel,
}: LogoutConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const { t, language } = useLanguage();
  const isEn = language === 'en';

  useEffect(() => {
    if (!open) {
      setSubmitting(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      onClick={() => {
        if (!submitting) onCancel();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 11000,
        background: "rgba(10, 24, 18, 0.72)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 440,
          background: "#ffffff",
          borderRadius: 12,
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
          overflow: "hidden",
          color: "#1c2d23",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 20px",
            background: "#075941",
            color: "#ffffff",
          }}
        >
          <h3
            id="logout-confirm-title"
            style={{
              fontSize: 16,
              fontWeight: 700,
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "#ffffff",
            }}
          >
            <LogOut size={18} /> {t('logout.title', 'Terminar Sessão')}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label={isEn ? "Close dialog" : "Fechar diálogo"}
            style={{
              background: "transparent",
              border: "none",
              color: "#ffffff",
              cursor: "pointer",
              padding: 4,
              display: "flex",
              alignItems: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 22, fontSize: 13.5, lineHeight: 1.55 }}>
          <p style={{ margin: "0 0 12px", fontWeight: 600, color: "#163124", fontSize: 15 }}>
            {t('logout.question', 'Tem a certeza que deseja terminar a sua sessão?')}
          </p>
          <p style={{ margin: "0 0 16px", color: "#54685c", fontSize: 13 }}>
            {t('logout.descPrefix', 'Ao sair, terá de iniciar sessão novamente para aceder')}{" "}
            {portalLabel ? (isEn ? portalLabel : `ao ${portalLabel}`) : t('logout.descDefault', 'à sua conta.')}
          </p>

          {accountLabel && (
            <div
              style={{
                background: "#f4f8f4",
                border: "1px solid #dfe6d8",
                borderRadius: 8,
                padding: "10px 14px",
                marginBottom: 18,
                fontSize: 12.5,
                color: "#283b30",
              }}
            >
              {t('logout.activeAccount', 'Conta activa:')} <strong>{accountLabel}</strong>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              style={{
                padding: "9px 16px",
                borderRadius: 8,
                border: "1px solid #cbd5cc",
                background: "#ffffff",
                color: "#283b30",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {t('logout.cancel', 'Cancelar')}
            </button>
            <form
              method="post"
              action={actionUrl}
              onSubmit={() => setSubmitting(true)}
              style={{ margin: 0 }}
            >
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: "9px 18px",
                  borderRadius: 8,
                  border: "none",
                  background: "#b91c1c",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: submitting ? "wait" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <LogOut size={15} />
                {submitting ? t('logout.signingOut', 'A terminar…') : t('logout.confirm', 'Sim, Terminar Sessão')}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
