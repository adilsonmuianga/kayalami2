import { describe, it, expect } from "vitest";
import { calculateRoyaltyLedger, type RoyaltyPayout } from "@/lib/royalties";

describe("Royalties Calculation and Balance Integrity", () => {
  it("calculates initial balance correctly for 1 registered work", () => {
    const res = calculateRoyaltyLedger({ worksCount: 1 });
    // base: 12450 + 6820.50 + 8500 = 27770.50
    expect(res.balance.total_earned_mzn).toBe(27770.5);
    // historical paid = 8500
    expect(res.balance.total_paid_mzn).toBe(8500);
    expect(res.balance.pending_payouts_mzn).toBe(0);
    // available = 27770.50 - 8500 = 19270.50
    expect(res.balance.available_mzn).toBe(19270.5);
  });

  it("reduces available balance immediately when payout is requested (status: processing)", () => {
    const requestedPayout: RoyaltyPayout = {
      id: "req-1",
      amount: 5000,
      requested_at: "2026-05-01T10:00:00Z",
      status: "processing",
      nib: "000100000000000000001",
      bank_name: "Millennium BIM",
    };

    const res = calculateRoyaltyLedger({
      worksCount: 1,
      storedPayouts: [requestedPayout],
    });

    expect(res.balance.total_earned_mzn).toBe(27770.5);
    expect(res.balance.total_paid_mzn).toBe(8500);
    expect(res.balance.pending_payouts_mzn).toBe(5000);
    // 19270.50 - 5000 = 14270.50
    expect(res.balance.available_mzn).toBe(14270.5);
  });

  it("KEEPS balance reduced when admin confirms payout (status: paid)", () => {
    // This directly fixes the user's reported bug where balance jumped back after transfer was confirmed!
    const confirmedPayout: RoyaltyPayout = {
      id: "req-1",
      amount: 5000,
      requested_at: "2026-05-01T10:00:00Z",
      paid_at: "2026-05-02T14:30:00Z",
      status: "paid",
      nib: "000100000000000000001",
      bank_name: "Millennium BIM",
      receipt_ref: "TRF-BIM-9831",
    };

    const res = calculateRoyaltyLedger({
      worksCount: 1,
      storedPayouts: [confirmedPayout],
    });

    // pending becomes 0 because it's no longer processing
    expect(res.balance.pending_payouts_mzn).toBe(0);
    // total paid increases by the 5000: 8500 + 5000 = 13500
    expect(res.balance.total_paid_mzn).toBe(13500);
    // available balance REMAINS 14270.50! It does NOT jump back to 19270.50!
    expect(res.balance.available_mzn).toBe(14270.5);
  });

  it("restores money to available balance when admin rejects payout (status: rejected)", () => {
    const rejectedPayout: RoyaltyPayout = {
      id: "req-1",
      amount: 5000,
      requested_at: "2026-05-01T10:00:00Z",
      rejected_at: "2026-05-02T12:00:00Z",
      status: "rejected",
      reject_reason: "NIB incorreto (faltam dígitos)",
      nib: "000100",
      bank_name: "BCI",
    };

    const res = calculateRoyaltyLedger({
      worksCount: 1,
      storedPayouts: [rejectedPayout],
    });

    expect(res.balance.pending_payouts_mzn).toBe(0);
    expect(res.balance.total_paid_mzn).toBe(8500);
    // Available balance restored so artist can fix NIB and request again
    expect(res.balance.available_mzn).toBe(19270.5);
  });

  it("handles multiple sequential payouts accurately", () => {
    const payouts: RoyaltyPayout[] = [
      {
        id: "req-1",
        amount: 5000,
        requested_at: "2026-04-01T10:00:00Z",
        paid_at: "2026-04-02T12:00:00Z",
        status: "paid",
        nib: "000100000000000000001",
        bank_name: "Millennium BIM",
      },
      {
        id: "req-2",
        amount: 3000,
        requested_at: "2026-04-10T10:00:00Z",
        paid_at: "2026-04-11T12:00:00Z",
        status: "paid",
        nib: "000100000000000000001",
        bank_name: "Millennium BIM",
      },
      {
        id: "req-3",
        amount: 4000,
        requested_at: "2026-05-01T10:00:00Z",
        status: "processing",
        nib: "000100000000000000001",
        bank_name: "Millennium BIM",
      },
    ];

    const res = calculateRoyaltyLedger({
      worksCount: 1,
      storedPayouts: payouts,
    });

    // 8500 + 5000 + 3000 = 16500
    expect(res.balance.total_paid_mzn).toBe(16500);
    // 4000 pending
    expect(res.balance.pending_payouts_mzn).toBe(4000);
    // 27770.50 - 16500 - 4000 = 7270.50
    expect(res.balance.available_mzn).toBe(7270.5);
  });

  it("credits audited live concert royalties to available balance", () => {
    const res = calculateRoyaltyLedger({
      worksCount: 1,
      livePerformances: [
        {
          id: "perf-1",
          event_name: "Festival de Marrabenta 2026",
          event_date: "2026-02-10",
          venue: "Centro Cultural Franco-Moçambicano",
          promoter: "Produções Maputo",
          city: "Maputo",
          status: "liquidated",
          estimated_royalties_mzn: 7500,
          submitted_at: "2026-02-12T00:00:00Z",
          reviewed_at: "2026-02-14T00:00:00Z",
          works_performed: [],
        },
        {
          id: "perf-2",
          event_name: "Concerto Acústico",
          event_date: "2026-03-01",
          venue: "Teatro Avenida",
          promoter: "Som & Luz",
          city: "Matola",
          status: "submitted", // not yet liquidated
          estimated_royalties_mzn: 3000,
          submitted_at: "2026-03-02T00:00:00Z",
          works_performed: [],
        },
      ],
    });

    // 27770.50 + 7500 = 35270.50
    expect(res.balance.total_earned_mzn).toBe(35270.5);
    // available = 35270.50 - 8500 = 26770.50
    expect(res.balance.available_mzn).toBe(26770.5);
  });
});
