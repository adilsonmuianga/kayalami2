"use client";

import React, { useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface ToastFeedback {
  type: "success" | "error" | "info";
  title: string;
  message: string;
}

interface ToastHUDProps {
  toast: ToastFeedback | null;
  onClose: () => void;
  duration?: number;
}

export function ToastHUD({ toast, onClose, duration = 6000 }: ToastHUDProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, duration, onClose]);

  if (!toast) return null;

  const isSuccess = toast.type === "success";
  const isError = toast.type === "error";

  const bg = isSuccess ? "#075941" : isError ? "#991b1b" : "#1e293b";
  const borderColor = isSuccess ? "#22c55e" : isError ? "#ef4444" : "#64748b";

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 10000,
        maxWidth: "min(460px, calc(100vw - 32px))",
        width: "100%",
        background: bg,
        color: "#ffffff",
        borderRadius: 12,
        boxShadow: "0 18px 48px rgba(0, 0, 0, 0.32), 0 0 0 1.5px rgba(255, 255, 255, 0.12)",
        border: `1.5px solid ${borderColor}`,
        padding: "16px 18px",
        display: "flex",
        alignItems: "flex-start",
        gap: 14,
        animation: "kaToastSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <div style={{ flexShrink: 0, marginTop: 2 }}>
        {isSuccess ? (
          <CheckCircle2 size={24} color="#86efac" />
        ) : isError ? (
          <AlertCircle size={24} color="#fca5a5" />
        ) : (
          <Info size={24} color="#93c5fd" />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: 14,
            color: "#ffffff",
            marginBottom: 3,
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span>{toast.title}</span>
        </div>
        <div
          style={{
            fontSize: 12.5,
            color: "rgba(255, 255, 255, 0.94)",
            lineHeight: 1.45,
            wordBreak: "break-word",
          }}
        >
          {toast.message}
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        style={{
          background: "rgba(255, 255, 255, 0.15)",
          border: "none",
          borderRadius: 6,
          color: "#ffffff",
          cursor: "pointer",
          padding: "4px 8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 13,
          fontWeight: 700,
          flexShrink: 0,
        }}
        aria-label="Fechar notificação"
      >
        <X size={15} />
      </button>

      <style jsx global>{`
        @keyframes kaToastSlideUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
}
