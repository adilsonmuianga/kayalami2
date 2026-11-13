"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface ArtistRealtimeSyncProps {
  userId: string;
  artistId?: string;
  initialStatus?: string;
}

export function ArtistRealtimeSync({
  userId,
  artistId,
  initialStatus,
}: ArtistRealtimeSyncProps) {
  const router = useRouter();
  const lastStatusRef = useRef(initialStatus);

  useEffect(() => {
    lastStatusRef.current = initialStatus;
  }, [initialStatus]);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    // 1. Supabase Realtime Websocket Channel
    const channel = supabase
      .channel(`artist-realtime-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "artists",
          filter: `owner_id=eq.${userId}`,
        },
        () => {
          if (active) router.refresh();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "artist_private_details",
          ...(artistId ? { filter: `artist_id=eq.${artistId}` } : {}),
        },
        () => {
          if (active) router.refresh();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "system_notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          if (active) router.refresh();
        }
      )
      .subscribe();

    // 2. High-Frequency Realtime Heartbeat Poller (2.5s)
    // Ensures updates happen within ~2 seconds even if websocket is behind a proxy/firewall
    async function checkStatus() {
      if (!active || document.visibilityState === "hidden") return;

      try {
        const res = await fetch("/api/artist/membership", {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache" },
        });

        if (!res.ok) return;
        const data = await res.json();
        const currentStatus = data.membership?.status;
        const currentNotes = data.membership?.review_notes;

        // If status or review notes changed since last render, refresh page in real-time
        if (
          lastStatusRef.current !== undefined &&
          currentStatus !== undefined &&
          (currentStatus !== lastStatusRef.current || currentNotes !== undefined)
        ) {
          if (currentStatus !== lastStatusRef.current) {
            lastStatusRef.current = currentStatus;
            router.refresh();
          }
        }
      } catch {
        // Non-blocking
      }
    }

    const intervalId = setInterval(checkStatus, 2500);

    return () => {
      active = false;
      clearInterval(intervalId);
      supabase.removeChannel(channel);
    };
  }, [userId, artistId, router]);

  return null;
}
