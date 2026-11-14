import { describe, it, expect } from "vitest";
import { generateQrCodeSvg, generateQrCodeDataUrl } from "@/lib/qr-code";
import { calculateRoyaltyLedger, type RoyaltyPayout } from "@/lib/royalties";
import { membershipFormSchema, generateMemberRef, generateTaxStatementRef } from "@/lib/membership";
import { generateWorkRegistrationCode } from "@/lib/musical-works";

describe("Melhorias 1, 2, 4, 5 — Validações Unitárias", () => {
  it("Melhoria 1: Suporta carteiras móveis Moçambicanas (M-Pesa & E-Mola) no schema de inscrição", () => {
    const validMpesa = {
      title: "Sr.",
      first_name: "Celso",
      last_name: "Notiço",
      stage_name: "Celso Notiço",
      date_of_birth: "1990-05-12",
      nationality: "Moçambicana",
      id_type: "bi" as const,
      id_number: "110100234567M",
      nuit: "102938475",
      address: "Av. Julius Nyerere, nº 100",
      city: "Maputo",
      province: "Maputo Cidade",
      phone: "+258841234567",
      member_type: "writer" as const,
      professional_categories: ["Compositor"],
      rights_category: "musical_works",
      territory: "mocambique" as const,
      bank_name: "Millennium BIM",
      account_holder: "Celso Notiço",
      account_number: "12345678",
      nib: "000100000001234567890",
      iban: "MZ59000100000001234567890",
      payout_method: "mpesa" as const,
      mobile_wallet_provider: "mpesa" as const,
      mobile_wallet_number: "841234567",
      mobile_wallet_holder: "Celso Notiço",
      terms_accepted: true,
    };

    const parsed = membershipFormSchema.safeParse(validMpesa);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mobile_wallet_provider).toBe("mpesa");
      expect(parsed.data.mobile_wallet_number).toBe("841234567");
    }
  });

  it("Melhoria 1: Deduz e reflete pagamentos M-Pesa e E-Mola correctamente no ledger", () => {
    const payouts: RoyaltyPayout[] = [
      {
        id: "payout-mpesa-1",
        amount: 2500,
        requested_at: "2026-03-01T10:00:00Z",
        status: "paid",
        payout_method: "mpesa",
        mobile_number: "849998888",
        bank_name: "M-Pesa (Vodacom Moçambique)",
        receipt_ref: "MP-TX-8499",
      },
      {
        id: "payout-emola-1",
        amount: 1500,
        requested_at: "2026-03-10T12:00:00Z",
        status: "processing",
        payout_method: "emola",
        mobile_number: "867776666",
        bank_name: "E-Mola (Movitel Moçambique)",
      },
    ];

    const result = calculateRoyaltyLedger({
      worksCount: 2,
      storedPayouts: payouts,
    });

    expect(result.balance.total_paid_mzn).toBeGreaterThanOrEqual(2500);
    expect(result.balance.pending_payouts_mzn).toBeGreaterThanOrEqual(1500);
    expect(result.payouts).toHaveLength(2);

    const mpesaEntry = result.ledger.find((l) => l.id === "payout-mpesa-1");
    expect(mpesaEntry).toBeDefined();
    expect(mpesaEntry?.description).toContain("M-Pesa");
  });

  it("Melhoria 2: Gera QR Code institucional SVG e DataURL válidos", async () => {
    const testUrl = "https://kayalami.vercel.app/verificar?codigo=KYL-OBR-8A4F1290";
    const svg = await generateQrCodeSvg(testUrl);
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");

    const dataUrl = await generateQrCodeDataUrl(testUrl);
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("Melhoria 2: Garante referências únicas e sem colisão entre Smollt e Benjamin", () => {
    const smolltArtistId = "b0000000-0000-4000-8000-000000000001";
    const benjaminArtistId = "b0000000-0000-4000-8000-000000000011";

    const smolltRef = generateMemberRef(smolltArtistId, 2026);
    const benjaminRef = generateMemberRef(benjaminArtistId, 2026);

    expect(smolltRef).not.toBe(benjaminRef);
    expect(smolltRef).toBe("KYL-MEM-B000000001-2026");
    expect(benjaminRef).toBe("KYL-MEM-B000000011-2026");

    const smolltTax = generateTaxStatementRef(smolltArtistId, 2026);
    const benjaminTax = generateTaxStatementRef(benjaminArtistId, 2026);
    expect(smolltTax).not.toBe(benjaminTax);
    expect(smolltTax).toBe("KYL-AT-B000000001-2026");
    expect(benjaminTax).toBe("KYL-AT-B000000011-2026");

    const workCodeFromSeq = generateWorkRegistrationCode(1);
    const workCodeFromUuid = generateWorkRegistrationCode("c0000000-0000-4000-8000-000000000005");
    expect(workCodeFromSeq).toBe("KYL-OBR-2026-0001");
    expect(workCodeFromUuid).toBe("KYL-OBR-2026-C000000005");
  });
});
