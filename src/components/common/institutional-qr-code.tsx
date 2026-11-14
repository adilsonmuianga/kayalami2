"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

interface InstitutionalQrCodeProps {
  url: string;
  size?: number;
  label?: string;
}

export function InstitutionalQrCode({
  url,
  size = 90,
  label = "Verificação Oficial",
}: InstitutionalQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      margin: 1,
      width: size * 2, // 2x for sharp print
      color: {
        dark: "#075941",
        light: "#ffffff",
      },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch((err) => {
        console.error("QR Code Error:", err);
      });

    return () => {
      active = false;
    };
  }, [url, size]);

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          background: "#fff",
          padding: 4,
          borderRadius: 4,
          border: "1px solid #c9dec5",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={label}
            width={size - 8}
            height={size - 8}
            style={{ display: "block" }}
          />
        ) : (
          <div
            style={{
              width: size - 8,
              height: size - 8,
              background: "#edf2e8",
              borderRadius: 2,
            }}
          />
        )}
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          fontSize: 8,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          color: "#075941",
          fontWeight: 700,
          marginTop: 3,
          textDecoration: "none",
        }}
      >
        {label}
      </a>
    </div>
  );
}
