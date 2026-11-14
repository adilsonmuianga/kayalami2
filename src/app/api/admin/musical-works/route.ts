import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getIdentity } from "@/lib/auth";
import {
  parseWorkMetadata,
  serializeWorkMetadata,
  generateWorkRegistrationCode,
  formatMZN,
  type MusicalWorkMetadata,
} from "@/lib/musical-works";

const reviewActionSchema = z.object({
  workId: z.string().optional(),
  action: z.enum([
    "approve",
    "request_changes",
    "archive",
    "liquidate_concert",
    "request_concert_changes",
    "confirm_payout",
    "reject_payout",
    "distribute_royalties",
    "sign_split_sheet",
  ]),
  iswc: z.string().trim().optional(),
  registrationCode: z.string().trim().optional(),
  reviewNotes: z.string().trim().max(2000).optional(),
  artistId: z.string().optional(),
  performanceId: z.string().optional(),
  payoutId: z.string().optional(),
  royaltiesAmount: z.number().optional(),
  receiptRef: z.string().trim().optional(),
  rejectReason: z.string().trim().max(500).optional(),
  distributionTitle: z.string().trim().optional(),
  distributionPeriod: z.string().trim().optional(),
  distributionCategory: z.string().trim().optional(),
  distributionSource: z.string().trim().optional(),
  splitId: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const identity = await getIdentity();
  if (!identity) {
    return NextResponse.json({ error: "Sessão não autorizada." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "works";
  const statusFilter = searchParams.get("status") || "all";
  const search = (searchParams.get("search") || "").trim().toLowerCase();

  const supabase = await createClient();

  if (type === "concerts") {
    // Read all live performance cue sheets across artists
    const { data: privRows, error: privError } = await supabase
      .from("artist_private_details")
      .select("artist_id, membership_notes, artist:artists(id, name, owner_id)");

    if (privError) {
      return NextResponse.json({ error: "Erro ao consultar concertos." }, { status: 500 });
    }

    type ArtistSub = { id: string; name: string; owner_id: string | null } | null;
    const allPerformances: Array<Record<string, unknown>> = [];

    (privRows || []).forEach((row) => {
      if (!row.membership_notes) return;
      try {
        const parsed = JSON.parse(row.membership_notes);
        if (Array.isArray(parsed.live_performances)) {
          const artist = row.artist as unknown as ArtistSub;
          parsed.live_performances.forEach((item: Record<string, unknown>) => {
            allPerformances.push({
              ...item,
              artistId: row.artist_id,
              artistName: artist?.name || "Artista",
              ownerId: artist?.owner_id,
            });
          });
        }
      } catch {
        // Skip invalid
      }
    });

    const filtered = allPerformances.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (search) {
        const str = JSON.stringify(p).toLowerCase();
        return str.includes(search);
      }
      return true;
    });

    return NextResponse.json({ data: filtered });
  }

  if (type === "payouts") {
    // Read all payout requests across artists
    const { data: privRows, error: privError } = await supabase
      .from("artist_private_details")
      .select("artist_id, membership_notes, artist:artists(id, name, owner_id)");

    if (privError) {
      return NextResponse.json({ error: "Erro ao consultar liquidações." }, { status: 500 });
    }

    type ArtistSub = { id: string; name: string; owner_id: string | null } | null;
    const allPayouts: Array<Record<string, unknown>> = [];

    (privRows || []).forEach((row) => {
      if (!row.membership_notes) return;
      try {
        const parsed = JSON.parse(row.membership_notes);
        if (Array.isArray(parsed.royalty_payouts)) {
          const artist = row.artist as unknown as ArtistSub;
          parsed.royalty_payouts.forEach((item: Record<string, unknown>) => {
            allPayouts.push({
              ...item,
              artistId: row.artist_id,
              artistName: artist?.name || "Artista",
              ownerId: artist?.owner_id,
            });
          });
        }
      } catch {
        // Skip invalid
      }
    });

    return NextResponse.json({ data: allPayouts });
  }

  if (type === "artists") {
    const { data: artists } = await supabase
      .from("artists")
      .select("id, name, slug, owner_id")
      .order("name", { ascending: true });
    return NextResponse.json({ data: artists || [] });
  }

  const { data: rows, error } = await supabase
    .from("artist_works")
    .select("id, title, description, external_url, media_asset_id, is_approved, pending_removal, created_at, artist:artists(id, name, slug, owner_id)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Erro ao consultar obras." }, { status: 500 });
  }

  type ArtistJoin = { id: string; name: string; slug: string; owner_id: string | null } | null;

  const allWorks = (rows || []).map((row, index) => {
    const meta = parseWorkMetadata(row.description);
    const artist = row.artist as unknown as ArtistJoin;

    if (meta) {
      return {
        ...meta,
        id: row.id,
        artistName: artist?.name || meta.main_artist,
        artistId: artist?.id,
        ownerId: artist?.owner_id,
        is_approved: row.is_approved,
        pending_removal: row.pending_removal,
        created_at: row.created_at,
        external_url: row.external_url || meta.audio_url,
      };
    }

    // Wrap unmigrated work
    return {
      kind: "musical_work" as const,
      version: 1 as const,
      id: row.id,
      title: row.title,
      alternative_title: "",
      genre: "Marrabenta",
      work_type: "original" as const,
      duration: "03:30",
      creation_year: new Date(row.created_at || Date.now()).getFullYear(),
      splits: [
        {
          id: "1",
          name: artist?.name || "Artista",
          role: "composer" as const,
          role_label: "Compositor",
          share_percentage: 100,
          society: "KAYALAMI",
        },
      ],
      main_artist: artist?.name || "Artista",
      audio_url: row.external_url,
      lyrics_text: row.description || "",
      status: row.is_approved ? ("registered" as const) : ("submitted" as const),
      registration_code: row.is_approved ? generateWorkRegistrationCode(index + 1) : undefined,
      artistName: artist?.name || "Artista",
      artistId: artist?.id,
      ownerId: artist?.owner_id,
      is_approved: row.is_approved,
      pending_removal: row.pending_removal,
      created_at: row.created_at,
    };
  });

  // Filter by status & search
  const filtered = allWorks.filter((w) => {
    if (statusFilter !== "all" && w.status !== statusFilter) {
      return false;
    }
    if (search) {
      const matchTitle = w.title.toLowerCase().includes(search);
      const matchArtist = (w.artistName || "").toLowerCase().includes(search);
      const matchGenre = (w.genre || "").toLowerCase().includes(search);
      const matchCode = (w.registration_code || "").toLowerCase().includes(search);
      return matchTitle || matchArtist || matchGenre || matchCode;
    }
    return true;
  });

  const submittedCount = allWorks.filter((w) => w.status === "submitted" || w.status === "under_review").length;
  const registeredCount = allWorks.filter((w) => w.status === "registered").length;
  const changesCount = allWorks.filter((w) => w.status === "changes_requested").length;

  return NextResponse.json({
    data: filtered,
    totalCount: allWorks.length,
    submittedCount,
    registeredCount,
    changesCount,
  });
}

export async function POST(request: NextRequest) {
  const identity = await getIdentity();
  if (!identity) {
    return NextResponse.json({ error: "Sessão não autorizada." }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = reviewActionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Ação inválida." }, { status: 422 });
  }

  const { workId, action, iswc, registrationCode, reviewNotes, artistId, performanceId, payoutId, royaltiesAmount } = parsed.data;
  const supabase = await createClient();

  if (action === "liquidate_concert") {
    if (!artistId || !performanceId) {
      return NextResponse.json({ error: "Identificadores do concerto em falta." }, { status: 400 });
    }

    const { data: priv } = await supabase
      .from("artist_private_details")
      .select("membership_notes")
      .eq("artist_id", artistId)
      .maybeSingle();

    if (!priv?.membership_notes) {
      return NextResponse.json({ error: "Registo não encontrado." }, { status: 404 });
    }

    const notesObj = JSON.parse(priv.membership_notes);
    if (Array.isArray(notesObj.live_performances)) {
      notesObj.live_performances = notesObj.live_performances.map((p: Record<string, unknown>) => {
        if (p.id === performanceId) {
          return {
            ...p,
            status: "liquidated",
            estimated_royalties_mzn: royaltiesAmount || p.estimated_royalties_mzn || 5000,
            liquidated_at: new Date().toISOString(),
          };
        }
        return p;
      });

      await supabase
        .from("artist_private_details")
        .update({ membership_notes: JSON.stringify(notesObj) })
        .eq("artist_id", artistId);

      const { data: art } = await supabase.from("artists").select("owner_id").eq("id", artistId).single();
      if (art?.owner_id) {
        await supabase.from("system_notifications").insert({
          user_id: art.owner_id,
          title: "Royalties de Concerto Liquidados!",
          message: `A sua folha de execução ao vivo foi auditada e os direitos de execução pública foram liquidados e creditados no seu saldo.`,
        });
      }

      revalidatePath("/artista/concertos");
      revalidatePath("/artista/royalties");
      return NextResponse.json({ message: "Concerto auditado e direitos liquidados com sucesso!" });
    }
  }

  if (action === "request_concert_changes") {
    if (!artistId || !performanceId) {
      return NextResponse.json({ error: "Identificadores do concerto em falta." }, { status: 400 });
    }

    const { data: priv } = await supabase
      .from("artist_private_details")
      .select("membership_notes")
      .eq("artist_id", artistId)
      .maybeSingle();

    if (!priv?.membership_notes) {
      return NextResponse.json({ error: "Registo não encontrado." }, { status: 404 });
    }

    const notesObj = JSON.parse(priv.membership_notes);
    if (Array.isArray(notesObj.live_performances)) {
      const noteMsg = reviewNotes || "Por favor reveja as obras tocadas ou anexe o comprovativo do concerto.";
      notesObj.live_performances = notesObj.live_performances.map((p: Record<string, unknown>) => {
        if (p.id === performanceId) {
          return {
            ...p,
            status: "changes_requested",
            review_notes: noteMsg,
            reviewed_at: new Date().toISOString(),
          };
        }
        return p;
      });

      await supabase
        .from("artist_private_details")
        .update({ membership_notes: JSON.stringify(notesObj) })
        .eq("artist_id", artistId);

      const { data: art } = await supabase.from("artists").select("owner_id").eq("id", artistId).single();
      if (art?.owner_id) {
        await supabase.from("system_notifications").insert({
          user_id: art.owner_id,
          title: "Revisão Solicitada na Folha de Concerto",
          message: `A administração solicitou alterações no concerto submetido: "${noteMsg}". Pode retificar o alinhamento no seu painel.`,
        });
      }

      revalidatePath("/artista/concertos");
      return NextResponse.json({ message: "Pedido de revisão enviado ao artista com sucesso!" });
    }
  }

  if (action === "confirm_payout") {
    if (!artistId || !payoutId) {
      return NextResponse.json({ error: "Identificadores de liquidação em falta." }, { status: 400 });
    }

    const { data: priv, error: privError } = await supabase
      .from("artist_private_details")
      .select("membership_notes")
      .eq("artist_id", artistId)
      .maybeSingle();

    if (privError) {
      return NextResponse.json({ error: `Erro ao obter registo: ${privError.message}` }, { status: 500 });
    }

    if (!priv?.membership_notes) {
      return NextResponse.json({ error: "Registo do artista ou ficha de inscrição não encontrada." }, { status: 404 });
    }

    let notesObj: Record<string, unknown> = {};
    try {
      notesObj = JSON.parse(priv.membership_notes);
    } catch {
      return NextResponse.json({ error: "Ficha de inscrição com formato inválido." }, { status: 400 });
    }

    if (!Array.isArray(notesObj.royalty_payouts)) {
      return NextResponse.json({ error: "Nenhum pedido de liquidação registado para este artista." }, { status: 404 });
    }

    let paidPayout: Record<string, unknown> | null = null;
    const ref = parsed.data.receiptRef?.trim() || `TRF-KYL-${Date.now().toString(36).toUpperCase()}`;

    notesObj.royalty_payouts = notesObj.royalty_payouts.map((p: Record<string, unknown>) => {
      if (String(p.id) === String(payoutId)) {
        paidPayout = {
          ...p,
          status: "paid",
          paid_at: new Date().toISOString(),
          receipt_ref: ref,
        };
        return paidPayout;
      }
      return p;
    });

    if (!paidPayout) {
      return NextResponse.json({ error: `Pedido de liquidação [${payoutId}] não encontrado no registo do artista.` }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("artist_private_details")
      .update({
        membership_notes: JSON.stringify(notesObj),
        updated_at: nowIso,
      })
      .eq("artist_id", artistId);

    if (updateError) {
      console.error("[confirm_payout] Error updating artist_private_details:", updateError);
      return NextResponse.json({ error: `Falha ao gravar na base de dados: ${updateError.message}` }, { status: 500 });
    }

    try {
      const { data: art } = await supabase.from("artists").select("owner_id").eq("id", artistId).maybeSingle();
      if (art?.owner_id) {
        const amountStr = formatMZN(Number((paidPayout as any).amount) || 0);
        const method = (paidPayout as any)?.payout_method || "bank_transfer";
        const mobile = (paidPayout as any)?.mobile_number || "";
        const nibStr = (paidPayout as any)?.nib || "";
        const destDesc =
          method === "mpesa"
            ? `carteira M-Pesa (${mobile})`
            : method === "emola"
            ? `carteira E-Mola (${mobile})`
            : `conta NIB ${nibStr}`;

        await supabase.from("system_notifications").insert({
          user_id: art.owner_id,
          title: "Transferência de Royalties Confirmada!",
          message: `A sua transferência de royalties no valor de ${amountStr} foi executada para a sua ${destDesc}. Referência da operação: ${ref}. O seu saldo foi devidamente liquidado.`,
        });
      }
    } catch (notifErr) {
      console.warn("[confirm_payout] Notification insertion skipped:", notifErr);
    }

    revalidatePath("/artista/royalties");
    revalidatePath("/admin/obras-musicais");
    return NextResponse.json({
      success: true,
      message: `Transferência confirmada com sucesso! O valor de ${formatMZN(Number((paidPayout as any).amount) || 0)} foi liquidado.`,
      payout: paidPayout,
    });
  }

  if (action === "reject_payout") {
    if (!artistId || !payoutId) {
      return NextResponse.json({ error: "Identificadores de liquidação em falta." }, { status: 400 });
    }

    const { data: priv, error: privError } = await supabase
      .from("artist_private_details")
      .select("membership_notes")
      .eq("artist_id", artistId)
      .maybeSingle();

    if (privError) {
      return NextResponse.json({ error: `Erro ao obter registo: ${privError.message}` }, { status: 500 });
    }

    if (!priv?.membership_notes) {
      return NextResponse.json({ error: "Registo do artista ou ficha de inscrição não encontrada." }, { status: 404 });
    }

    let notesObj: Record<string, unknown> = {};
    try {
      notesObj = JSON.parse(priv.membership_notes);
    } catch {
      return NextResponse.json({ error: "Ficha de inscrição com formato inválido." }, { status: 400 });
    }

    if (!Array.isArray(notesObj.royalty_payouts)) {
      return NextResponse.json({ error: "Nenhum pedido de liquidação registado para este artista." }, { status: 404 });
    }

    let rejectedPayout: Record<string, unknown> | null = null;
    const reason = parsed.data.rejectReason?.trim() || "Dados bancários ou de carteira móvel inválidos / insuficientes.";

    notesObj.royalty_payouts = notesObj.royalty_payouts.map((p: Record<string, unknown>) => {
      if (String(p.id) === String(payoutId)) {
        rejectedPayout = {
          ...p,
          status: "rejected",
          rejected_at: new Date().toISOString(),
          reject_reason: reason,
        };
        return rejectedPayout;
      }
      return p;
    });

    if (!rejectedPayout) {
      return NextResponse.json({ error: `Pedido de liquidação [${payoutId}] não encontrado para recusa.` }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("artist_private_details")
      .update({
        membership_notes: JSON.stringify(notesObj),
        updated_at: nowIso,
      })
      .eq("artist_id", artistId);

    if (updateError) {
      console.error("[reject_payout] Error updating artist_private_details:", updateError);
      return NextResponse.json({ error: `Falha ao gravar na base de dados: ${updateError.message}` }, { status: 500 });
    }

    try {
      const { data: art } = await supabase.from("artists").select("owner_id").eq("id", artistId).maybeSingle();
      if (art?.owner_id) {
        const amountStr = formatMZN(Number((rejectedPayout as any).amount) || 0);
        await supabase.from("system_notifications").insert({
          user_id: art.owner_id,
          title: "Transferência de Royalties Devolvida ao Saldo",
          message: `O seu pedido de levantamento de ${amountStr} não pôde ser transferido (${reason}). O montante foi totalmente reposto no seu saldo disponível para nova solicitação.`,
        });
      }
    } catch (notifErr) {
      console.warn("[reject_payout] Notification insertion skipped:", notifErr);
    }

    revalidatePath("/artista/royalties");
    revalidatePath("/admin/obras-musicais");
    return NextResponse.json({
      success: true,
      message: `Transferência recusada e montante de ${formatMZN(Number((rejectedPayout as any).amount) || 0)} devolvido ao saldo disponível do artista.`,
      payout: rejectedPayout,
    });
  }

  if (action === "distribute_royalties") {
    const amount = parsed.data.royaltiesAmount;
    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Indique um valor válido de royalties a creditar." }, { status: 400 });
    }

    const targetArtistId = parsed.data.artistId;
    if (!targetArtistId) {
      return NextResponse.json({ error: "Selecione o artista destinatário da distribuição." }, { status: 400 });
    }

    const { data: priv } = await supabase
      .from("artist_private_details")
      .select("membership_notes")
      .eq("artist_id", targetArtistId)
      .maybeSingle();

    if (!priv) {
      return NextResponse.json({ error: "Registo privado do artista não encontrado." }, { status: 404 });
    }

    let notesObj: Record<string, unknown> = {};
    if (priv.membership_notes) {
      try {
        notesObj = JSON.parse(priv.membership_notes);
      } catch {
        notesObj = {};
      }
    }

    const currentDists = Array.isArray(notesObj.royalty_distributions) ? notesObj.royalty_distributions : [];
    const cat = parsed.data.distributionCategory || "radio_tv";
    const catLabels: Record<string, string> = {
      radio_tv: "Radiodifusão (Rádio & Televisão)",
      digital_streaming: "Direitos Digitais & Streaming",
      live_concerts: "Execução Pública em Concertos",
      public_performance: "Execução Pública Comercial (Hotéis, Bares)",
      mechanical: "Direitos Fonomecânicos",
      international: "Cobrança Internacional",
    };

    const newDist = {
      id: `dist-${Date.now()}`,
      title: parsed.data.distributionTitle || "Distribuição Ordinária de Direitos",
      period: parsed.data.distributionPeriod || `${new Date().getFullYear()} - Distribuição Semestral`,
      category: cat,
      category_label: catLabels[cat] || "Distribuição de Direitos",
      amount_mzn: amount,
      source: parsed.data.distributionSource || "KAYALAMI Cobrança Nacional",
      date: new Date().toISOString(),
      notes: reviewNotes || undefined,
    };

    notesObj.royalty_distributions = [newDist, ...currentDists];

    await supabase
      .from("artist_private_details")
      .update({ membership_notes: JSON.stringify(notesObj) })
      .eq("artist_id", targetArtistId);

    const { data: art } = await supabase.from("artists").select("owner_id, name").eq("id", targetArtistId).single();
    if (art?.owner_id) {
      await supabase.from("system_notifications").insert({
        user_id: art.owner_id,
        title: "Nova Distribuição de Royalties Creditada!",
        message: `Foram creditados ${formatMZN(amount)} no seu saldo disponível relativos a "${newDist.title}" (${newDist.source}). Consulte o seu extrato no portal.`,
      });
    }

    revalidatePath("/artista/royalties");
    return NextResponse.json({
      message: `Distribuição de ${formatMZN(amount)} creditada com sucesso no saldo de ${art?.name || "Artista"}!`,
    });
  }

  if (action === "sign_split_sheet") {
    if (!workId) {
      return NextResponse.json({ error: "Identificador da obra em falta." }, { status: 400 });
    }

    const { data: workRow } = await supabase
      .from("artist_works")
      .select("id, description, artist:artists(owner_id, name)")
      .eq("id", workId)
      .maybeSingle();

    if (!workRow) {
      return NextResponse.json({ error: "Obra não encontrada." }, { status: 404 });
    }

    const meta = parseWorkMetadata(workRow.description);
    if (!meta) {
      return NextResponse.json({ error: "Metadados da obra inválidos." }, { status: 400 });
    }

    const splitId = parsed.data.splitId;
    let signedName = "";
    meta.splits = meta.splits.map((s) => {
      if (!splitId || s.id === splitId || s.signature_status !== "signed") {
        signedName = s.name;
        return {
          ...s,
          signature_status: "signed",
          signed_at: new Date().toISOString(),
        };
      }
      return s;
    });

    await supabase
      .from("artist_works")
      .update({ description: serializeWorkMetadata(meta) })
      .eq("id", workId);

    const artistObj = workRow.artist as any;
    if (artistObj?.owner_id) {
      await supabase.from("system_notifications").insert({
        user_id: artistObj.owner_id,
        title: "Split Sheet Digital Homologado!",
        message: `A divisão de direitos da obra "${meta.title}" foi ratificada e homologada administrativamente para ${signedName}.`,
      });
    }

    revalidatePath("/artista/obras");
    revalidatePath("/admin/obras-musicais");
    return NextResponse.json({ message: "Split sheet homologado digitalmente com sucesso!" });
  }

  if (!workId) {
    return NextResponse.json({ error: "Identificador da obra em falta." }, { status: 400 });
  }

  const { data: work, error: workError } = await supabase
    .from("artist_works")
    .select("id, title, description, artist:artists(id, name, owner_id)")
    .eq("id", workId)
    .single();

  if (workError || !work) {
    return NextResponse.json({ error: "Obra não encontrada." }, { status: 404 });
  }

  type ArtistJoin = { id: string; name: string; owner_id: string | null } | null;
  const artist = work.artist as unknown as ArtistJoin;

  let meta = parseWorkMetadata(work.description);
  if (!meta) {
    meta = {
      kind: "musical_work",
      version: 1,
      id: work.id,
      title: work.title,
      alternative_title: "",
      genre: "Marrabenta",
      work_type: "original",
      duration: "03:30",
      creation_year: new Date().getFullYear(),
      splits: [
        {
          id: "1",
          name: artist?.name || "Autor",
          role: "composer",
          share_percentage: 100,
          society: "KAYALAMI",
        },
      ],
      main_artist: artist?.name || "Artista",
      status: "submitted",
    };
  }

  const now = new Date().toISOString();

  if (action === "approve") {
    const finalCode =
      registrationCode ||
      meta.registration_code ||
      generateWorkRegistrationCode(Math.floor(1000 + Math.random() * 9000));

    meta.status = "registered";
    meta.registration_code = finalCode;
    meta.iswc = iswc || meta.iswc || undefined;
    meta.registered_at = now;
    meta.review_notes = undefined;

    const updatedDesc = serializeWorkMetadata(meta);

    const { error: updateError } = await supabase
      .from("artist_works")
      .update({
        description: updatedDesc,
        is_approved: true,
      })
      .eq("id", workId);

    if (updateError) {
      return NextResponse.json({ error: "Erro ao registar a obra no catálogo oficial." }, { status: 500 });
    }

    // Send notification to artist owner
    if (artist?.owner_id) {
      await supabase.from("system_notifications").insert({
        user_id: artist.owner_id,
        title: "Obra Homologada Oficialmente!",
        message: `Parabéns! A sua obra "${work.title}" foi homologada e registada com sucesso na KAYALAMI. Código Oficial: ${finalCode}. O certificado oficial está pronto para download.`,
      });
    }

    revalidatePath("/artista/obras");
    revalidatePath("/artista/declaracoes");
    revalidatePath("/admin/obras");

    return NextResponse.json({
      message: `Obra "${work.title}" homologada e registada com sucesso! Código: ${finalCode}`,
      registrationCode: finalCode,
    });
  } else if (action === "request_changes") {
    meta.status = "changes_requested";
    meta.review_notes = reviewNotes || "Por favor, reveja as quotas de titularidade e a ficha técnica da obra.";

    const updatedDesc = serializeWorkMetadata(meta);

    const { error: updateError } = await supabase
      .from("artist_works")
      .update({
        description: updatedDesc,
        is_approved: false,
      })
      .eq("id", workId);

    if (updateError) {
      return NextResponse.json({ error: "Erro ao actualizar o estado da obra." }, { status: 500 });
    }

    if (artist?.owner_id) {
      await supabase.from("system_notifications").insert({
        user_id: artist.owner_id,
        title: "Revisão Necessária na Obra Musical",
        message: `A equipa de análise solicitou correcções na obra "${work.title}": ${reviewNotes || "Reveja a ficha técnica e split sheet."}`,
      });
    }

    revalidatePath("/artista/obras");
    revalidatePath("/artista/declaracoes");
    revalidatePath("/admin/obras");

    return NextResponse.json({
      message: `Parecer técnico enviado ao artista com sucesso.`,
    });
  }

  return NextResponse.json({ error: "Ação não suportada." }, { status: 400 });
}
