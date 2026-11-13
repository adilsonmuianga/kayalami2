import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { apiIdentity, apiFailure, checkOrigin, readJson, databaseFailure, ApiError } from '@/server/api';
import { hasPermission } from '@/server/resources';
import type { ArtistMembershipData } from '@/lib/membership';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { supabase } = await apiIdentity('content.edit');
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Math.min(1000, Number(params.get('page')) || 1));
    const pageSize = Math.max(1, Math.min(100, Number(params.get('pageSize')) || 20));
    const statusFilter = params.get('status') || 'submitted';
    const search = params.get('search')?.toLowerCase().trim() || '';

    // Query artists and their private details
    const result = await supabase
      .from('artists')
      .select('id, name, slug, specialty, location, status, owner_id, created_at, updated_at, private_details:artist_private_details(email, phone, consent_record, membership_notes, updated_at)')
      .is('deleted_at', null)
      .order('updated_at', { ascending: false });

    databaseFailure(result.error);

    const allRecords: Array<{
      artist: {
        id: string;
        name: string;
        slug: string;
        specialty: string;
        location: string;
        status: string;
        owner_id: string | null;
        created_at: string;
        updated_at: string;
      };
      email: string;
      phone: string;
      membership: ArtistMembershipData | null;
      status: string;
    }> = [];

    for (const item of (result.data || [])) {
      const priv = Array.isArray(item.private_details) ? item.private_details[0] : item.private_details;
      let parsedMembership: ArtistMembershipData | null = null;

      if (priv?.membership_notes) {
        try {
          parsedMembership = JSON.parse(priv.membership_notes);
        } catch {
          // ignore
        }
      }

      // If there is membership data or if artist is pending review
      const appStatus = parsedMembership?.status || (item.status === 'published' ? 'approved' : item.status === 'pending_review' ? 'submitted' : 'incomplete');

      allRecords.push({
        artist: {
          id: item.id,
          name: item.name,
          slug: item.slug,
          specialty: item.specialty,
          location: item.location,
          status: item.status,
          owner_id: item.owner_id,
          created_at: item.created_at,
          updated_at: item.updated_at,
        },
        email: priv?.email || '',
        phone: priv?.phone || parsedMembership?.phone || '',
        membership: parsedMembership,
        status: appStatus,
      });
    }

    // Compute counts
    const pendingCount = allRecords.filter((r) => r.status === 'submitted' || r.status === 'under_review').length;
    const approvedCount = allRecords.filter((r) => r.status === 'approved').length;
    const changesCount = allRecords.filter((r) => r.status === 'changes_requested').length;
    const totalCount = allRecords.filter((r) => r.membership !== null).length;

    // Filter by status
    let filtered = allRecords.filter((r) => {
      // Must have either membership or artist record
      if (statusFilter === 'all') return true;
      if (statusFilter === 'submitted') return r.status === 'submitted' || r.status === 'under_review';
      if (statusFilter === 'approved') return r.status === 'approved';
      if (statusFilter === 'changes_requested') return r.status === 'changes_requested';
      return r.status === statusFilter;
    });

    // Filter by search
    if (search) {
      filtered = filtered.filter((r) => {
        const mem = r.membership;
        return (
          r.artist.name.toLowerCase().includes(search) ||
          r.email.toLowerCase().includes(search) ||
          r.phone.toLowerCase().includes(search) ||
          mem?.first_name?.toLowerCase().includes(search) ||
          mem?.last_name?.toLowerCase().includes(search) ||
          mem?.stage_name?.toLowerCase().includes(search) ||
          mem?.nuit?.toLowerCase().includes(search) ||
          mem?.id_number?.toLowerCase().includes(search) ||
          mem?.bank_name?.toLowerCase().includes(search)
        );
      });
    }

    const count = filtered.length;
    const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

    return NextResponse.json({
      data: paginated,
      count,
      pendingCount,
      approvedCount,
      changesCount,
      totalCount,
      page,
      pageSize,
    });
  } catch (error) {
    return apiFailure(error);
  }
}

const decisionSchema = z.object({
  artist_id: z.string().uuid(),
  decision: z.enum(['approve', 'request_changes', 'reject']),
  comment: z.string().trim().max(4000).optional(),
}).strict();

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { supabase, roles, user } = await apiIdentity('content.edit', true);
    const body = decisionSchema.parse(await readJson(request));

    if (body.decision === 'request_changes' && (!body.comment || body.comment.length < 3)) {
      throw new ApiError(422, 'Explique ao artista o que precisa de alterar na ficha de inscrição.');
    }

    if (body.decision === 'approve' && !hasPermission(roles, 'content.publish')) {
      throw new ApiError(403, 'A aprovação oficial de membros exige permissão de publicação.');
    }

    // Fetch artist and current private details
    const { data: artist, error: artistErr } = await supabase
      .from('artists')
      .select('id, name, slug, owner_id, status')
      .eq('id', body.artist_id)
      .single();

    databaseFailure(artistErr);
    if (!artist) throw new ApiError(404, 'Registo de artista não encontrado.');

    const { data: priv } = await supabase
      .from('artist_private_details')
      .select('membership_notes, email, phone')
      .eq('artist_id', artist.id)
      .maybeSingle();

    let membership: Partial<ArtistMembershipData> = {};
    if (priv?.membership_notes) {
      try {
        membership = JSON.parse(priv.membership_notes);
      } catch {
        membership = {};
      }
    }

    const nowIso = new Date().toISOString();

    if (body.decision === 'approve') {
      membership.status = 'approved';
      membership.approved_at = nowIso;
      membership.review_notes = body.comment || 'Inscrição homologada pela Direcção da KAYALAMI.';

      // Publish artist
      await supabase
        .from('artists')
        .update({
          status: 'published',
          is_active: true,
          published_at: nowIso,
        })
        .eq('id', artist.id);

      // Save updated membership notes
      await supabase.from('artist_private_details').upsert({
        artist_id: artist.id,
        email: priv?.email || '',
        phone: priv?.phone || membership.phone || '',
        membership_notes: JSON.stringify(membership),
        updated_at: nowIso,
      });

      // Notify artist in-app
      if (artist.owner_id) {
        try {
          await supabase.from('system_notifications').insert({
            user_id: artist.owner_id,
            title: 'Filiação Musical Homologada!',
            message: 'A sua inscrição como Membro Musical da KAYALAMI foi Aprovada e Homologada. O seu painel de membro e ficha oficial já estão disponíveis.',
          });
        } catch {
          // notification fallback
        }
      }
    } else if (body.decision === 'request_changes') {
      membership.status = 'changes_requested';
      membership.review_notes = body.comment;

      // Revert artist to draft
      await supabase
        .from('artists')
        .update({
          status: 'draft',
        })
        .eq('id', artist.id);

      // Save updated membership notes
      await supabase.from('artist_private_details').upsert({
        artist_id: artist.id,
        email: priv?.email || '',
        phone: priv?.phone || membership.phone || '',
        membership_notes: JSON.stringify(membership),
        updated_at: nowIso,
      });

      // Notify artist in-app
      if (artist.owner_id) {
        try {
          await supabase.from('system_notifications').insert({
            user_id: artist.owner_id,
            title: 'Alterações necessárias na Ficha de Inscrição',
            message: body.comment || 'A equipa da KAYALAMI solicitou alterações aos dados da sua ficha de inscrição.',
          });
        } catch {
          // notification fallback
        }
      }
    }

    // Log in audit_logs
    try {
      await supabase.from('audit_logs').insert({
        actor_id: user.id,
        table_name: 'artist_private_details',
        record_id: artist.id,
        action: body.decision === 'approve' ? 'APPROVE_MEMBERSHIP' : 'REQUEST_CHANGES_MEMBERSHIP',
        changed_fields: ['membership_notes', 'status'],
      });
    } catch {
      // audit log fallback
    }

    revalidatePath('/artista');
    revalidatePath('/admin/inscricoes');

    return NextResponse.json({
      success: true,
      message: body.decision === 'approve'
        ? `Inscrição de ${artist.name} homologada com sucesso!`
        : `Pedido de correcções enviado a ${artist.name}.`,
    });
  } catch (error) {
    return apiFailure(error);
  }
}
