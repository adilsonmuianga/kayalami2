import { z } from "zod";

export type MusicalWorkType = "original" | "arrangement" | "soundtrack" | "jingle";

export type MusicalWorkStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "registered"
  | "changes_requested";

export type SplitRole = "author" | "composer" | "arranger" | "publisher" | "sub_publisher";

export interface WorkSplitItem {
  id: string;
  name: string;
  role: SplitRole;
  role_label?: string;
  ipi_number?: string; // CAE / IPI
  society?: string; // KAYALAMI, SAMRO, SPA, BMI, etc.
  share_percentage: number; // e.g. 50
  email?: string; // Co-author email for digital split sheet confirmation
  signature_status?: "pending" | "signed" | "rejected";
  signed_at?: string;
}

export interface WorkMusicianItem {
  id: string;
  name: string;
  instrument: string;
  is_guest?: boolean;
}

export interface MusicalWorkMetadata {
  kind: "musical_work";
  version: 1;
  id?: string;
  title: string;
  alternative_title?: string;
  genre: string;
  work_type: MusicalWorkType;
  duration: string; // MM:SS
  creation_year: number;
  isrc?: string; // International Standard Recording Code
  iswc?: string; // International Standard Musical Work Code
  registration_code?: string; // ex: KYL-OBR-2026-0042

  // Split sheet (Total = 100%)
  splits: WorkSplitItem[];

  // Neighboring rights & technical sheet
  main_artist: string;
  featured_artists?: string;
  producer?: string;
  recording_studio?: string;
  musicians?: WorkMusicianItem[];

  // Audio, lyrics & documentation
  audio_url?: string | null;
  audio_asset_id?: string | null;
  lyrics_text?: string;
  sheet_music_url?: string | null;

  // Status & timestamps
  status: MusicalWorkStatus;
  review_notes?: string;
  submitted_at?: string;
  registered_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LivePerformanceItem {
  id: string;
  event_name: string;
  event_date: string;
  venue: string;
  city: string;
  promoter: string;
  works_performed: Array<{
    title: string;
    work_id?: string;
    is_own_work: boolean;
  }>;
  proof_document_url?: string | null;
  notes?: string;
  status: "submitted" | "in_audit" | "approved" | "liquidated";
  estimated_royalties_mzn: number;
  submitted_at: string;
  reviewed_at?: string;
}

export interface RoyaltyStatementRecord {
  id: string;
  period: string; // ex: "2026 - 1º Semestre"
  category: "radio_tv" | "public_performance" | "live_concerts" | "digital_streaming" | "mechanical" | "international";
  category_label: string;
  work_title: string;
  work_code: string;
  amount_mzn: number;
  source: string;
  date: string;
  status: "available" | "paid" | "processing";
}

export const MUSIC_GENRES = [
  "Marrabenta",
  "Pandza",
  "Afro-Pop",
  "Kizomba",
  "Amapiano",
  "Afrobeat",
  "Hip-Hop / Rap",
  "R&B / Soul",
  "Jazz Moçambicano",
  "Gospel",
  "Tradicional / Timbila / Chopi",
  "Reggae",
  "Zouk",
  "Instrumental / Fusão",
  "Outro",
] as const;

export const WORK_TYPES: Array<{ id: MusicalWorkType; label: string; description: string }> = [
  {
    id: "original",
    label: "Obra Original",
    description: "Composição inédita de melodia e/ou letra original.",
  },
  {
    id: "arrangement",
    label: "Arranjo / Adaptação",
    description: "Versão ou arranjo de domínio público ou obra previamente autorizada.",
  },
  {
    id: "soundtrack",
    label: "Banda Sonora / Trilha",
    description: "Música composta especificamente para filme, série, documentário ou teatro.",
  },
  {
    id: "jingle",
    label: "Jingle / Obra Publicitária",
    description: "Obra musical criada para campanha institucional ou comercial.",
  },
];

export const SPLIT_ROLES: Array<{ id: SplitRole; label: string }> = [
  { id: "author", label: "Autor da Letra (Lyricist / Writer)" },
  { id: "composer", label: "Compositor Musical (Composer / Melody)" },
  { id: "arranger", label: "Arranjador Musical (Arranger)" },
  { id: "publisher", label: "Editora Musical (Publisher / Label)" },
  { id: "sub_publisher", label: "Subeditor (Sub-Publisher)" },
];

export function calculateSplitSum(splits: WorkSplitItem[]): number {
  return splits.reduce((acc, curr) => acc + (Number(curr.share_percentage) || 0), 0);
}

export function generateWorkRegistrationCode(refOrSeq: number | string): string {
  const year = new Date().getFullYear();
  if (typeof refOrSeq === "number") {
    const seq = String(refOrSeq).padStart(4, "0");
    return `KYL-OBR-${year}-${seq}`;
  }
  const clean = String(refOrSeq).replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const token = clean.length >= 10 ? `${clean.slice(0, 4)}${clean.slice(-6)}` : clean.slice(0, 8);
  return `KYL-OBR-${year}-${token}`;
}

export function parseWorkMetadata(rawDescription: string | null | undefined): MusicalWorkMetadata | null {
  if (!rawDescription) return null;
  try {
    const trimmed = rawDescription.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      const parsed = JSON.parse(trimmed);
      if (parsed.kind === "musical_work") {
        return parsed as MusicalWorkMetadata;
      }
    }
  } catch {
    // Non-JSON legacy description
  }
  return null;
}

export function serializeWorkMetadata(meta: MusicalWorkMetadata): string {
  return JSON.stringify(meta);
}

export function formatMZN(amount: number): string {
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
