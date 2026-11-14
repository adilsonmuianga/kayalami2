import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";
import { z } from "zod";

export async function GET() {
  const identity = await getIdentity();
  if (!identity) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { data, error } = await identity.supabase
    .from("system_notifications")
    .select("id, title, message, read_at, created_at")
    .eq("user_id", identity.user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const notifications = (data || []).map((n) => ({
    id: n.id,
    title: n.title,
    body: n.message,
    link: null,
    read_at: n.read_at,
    created_at: n.created_at,
  }));

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return NextResponse.json({ notifications, unreadCount });
}

const patchSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const identity = await getIdentity();
  if (!identity) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const json = await request.json();
    const { id, markAll } = patchSchema.parse(json);

    const now = new Date().toISOString();

    if (markAll) {
      const { error } = await identity.supabase
        .from("system_notifications")
        .update({ read_at: now })
        .eq("user_id", identity.user.id)
        .is("read_at", null);

      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (id) {
      const { error } = await identity.supabase
        .from("system_notifications")
        .update({ read_at: now })
        .eq("id", id)
        .eq("user_id", identity.user.id);

      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Identificador ou acção em falta" }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao actualizar notificações";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

const postSchema = z.object({
  user_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
  link: z.string().max(500).optional().nullable(),
});

export async function POST(request: NextRequest) {
  const identity = await getIdentity();
  if (!identity || !identity.isStaff) {
    return NextResponse.json({ error: "Apenas a equipa técnica pode emitir notificações" }, { status: 403 });
  }

  try {
    const json = await request.json();
    const data = postSchema.parse(json);

    const { error } = await identity.supabase.from("system_notifications").insert({
      user_id: data.user_id,
      title: data.title,
      message: data.body,
      read_at: null,
    });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao emitir notificação";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
