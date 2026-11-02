import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";

export function rejectCrossOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const normalize = (url: string) => url.replace("0.0.0.0", "localhost").replace("127.0.0.1", "localhost");
  if (normalize(origin) !== normalize(request.nextUrl.origin)) return NextResponse.json({ error: "Origem não autorizada." }, { status: 403 });
  return null;
}

export async function artistIdentity() {
  const identity = await getIdentity();
  if (!identity) return null;
  return identity;
}

export function apiError(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }
