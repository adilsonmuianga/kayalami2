import { z } from "zod";

export type MemberType = "writer" | "publisher";
export type MembershipStatus = "incomplete" | "submitted" | "under_review" | "approved" | "changes_requested";

export interface ArtistMembershipData {
  member_type: MemberType;
  status: MembershipStatus;
  title: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  stage_name: string;
  date_of_birth: string;
  nationality: string;
  id_type: "bi" | "passaporte" | "dire";
  id_number: string;
  id_issue_date?: string;
  id_expiry_date?: string;
  nuit: string;
  phone: string;
  address: string;
  postal_code?: string;
  city: string;
  province: string;

  // Musical Rights
  professional_categories: string[];
  rights_category: string;
  territory: "mocambique" | "mundial";
  other_society_enrolled: boolean;
  other_society_name?: string;
  other_society_territory?: string;

  // Banking & Mobile Wallets
  bank_name: string;
  account_holder: string;
  account_number: string;
  nib: string;
  iban: string;
  swift_bic?: string;
  payout_method?: "bank_transfer" | "mpesa" | "emola";
  mobile_wallet_provider?: "mpesa" | "emola" | "other";
  mobile_wallet_number?: string;
  mobile_wallet_holder?: string;

  // Documents
  id_document_url?: string | null;
  bank_proof_url?: string | null;
  nuit_proof_url?: string | null;
  photo_url?: string | null;

  // Declaration
  terms_accepted: boolean;
  submitted_at?: string;
  approved_at?: string;
  updated_at?: string;
  review_notes?: string;
  is_draft?: boolean;
}

export const membershipFormSchema = z.object({
  member_type: z.enum(["writer", "publisher"]).default("writer"),
  title: z.string().min(1, "Selecione o título."),
  first_name: z.string().trim().min(2, "Introduza o primeiro nome."),
  middle_name: z.string().trim().optional(),
  last_name: z.string().trim().min(2, "Introduza os apelidos."),
  stage_name: z.string().trim().min(2, "Introduza o nome artístico / pseudónimo."),
  date_of_birth: z.string().min(8, "Introduza a data de nascimento."),
  nationality: z.string().trim().min(2, "Introduza a nacionalidade.").default("Moçambicana"),
  id_type: z.enum(["bi", "passaporte", "dire"]).default("bi"),
  id_number: z.string().trim().min(5, "Introduza o número do documento."),
  id_issue_date: z.string().optional(),
  id_expiry_date: z.string().optional(),
  nuit: z.string().trim().min(9, "O NUIT deve ter pelo menos 9 dígitos."),
  phone: z.string().trim().min(8, "Introduza um contacto telefónico válido."),
  address: z.string().trim().min(3, "Introduza a morada."),
  postal_code: z.string().trim().optional(),
  city: z.string().trim().min(2, "Introduza a cidade."),
  province: z.string().trim().min(2, "Introduza a província."),

  professional_categories: z.array(z.string()).min(1, "Selecione pelo menos uma categoria profissional."),
  rights_category: z.string().min(1, "Selecione a categoria de titular de direitos."),
  territory: z.enum(["mocambique", "mundial"]).default("mundial"),
  other_society_enrolled: z.boolean().default(false),
  other_society_name: z.string().trim().optional(),
  other_society_territory: z.string().trim().optional(),

  bank_name: z.string().trim().min(2, "Selecione ou introduza o nome do banco."),
  account_holder: z.string().trim().min(2, "Introduza o nome do titular da conta."),
  account_number: z.string().trim().min(4, "Introduza o número de conta bancária."),
  nib: z.string().trim().min(10, "Introduza o NIB (Número de Identificação Bancária)."),
  iban: z.string().trim().min(10, "Introduza o IBAN (ex: MZ59...)."),
  swift_bic: z.string().trim().optional(),
  payout_method: z.enum(["bank_transfer", "mpesa", "emola"]).optional(),
  mobile_wallet_provider: z.enum(["mpesa", "emola", "other"]).optional(),
  mobile_wallet_number: z.string().trim().optional(),
  mobile_wallet_holder: z.string().trim().optional(),

  id_document_url: z.string().optional().nullable(),
  bank_proof_url: z.string().optional().nullable(),
  nuit_proof_url: z.string().optional().nullable(),
  photo_url: z.string().optional().nullable(),

  terms_accepted: z.boolean().refine((val) => val === true, "Deve aceitar os termos da declaração para continuar."),
  is_draft: z.boolean().optional(),
});

export function isMembershipComplete(userMetadata?: Record<string, unknown> | null): boolean {
  if (!userMetadata) return false;
  const membership = userMetadata.membership as Partial<ArtistMembershipData> | undefined;
  if (!membership) {
    // If the account has an explicit legacy flag or already has submitted data:
    return Boolean(userMetadata.is_verified_artist);
  }
  return membership.status === "submitted" || membership.status === "under_review" || membership.status === "approved";
}

export function getMembershipData(userMetadata?: Record<string, unknown> | null): Partial<ArtistMembershipData> | null {
  if (!userMetadata?.membership) return null;
  return userMetadata.membership as Partial<ArtistMembershipData>;
}

export const MOZAMBIQUE_BANKS = [
  "Millennium BIM (Banco Internacional de Moçambique)",
  "BCI (Banco Comercial e de Investimentos)",
  "Standard Bank Moçambique",
  "Moza Banco",
  "Absa Bank Moçambique",
  "Nedbank Moçambique",
  "Banco Nacional de Investimento (BNI)",
  "First Capital Bank Moçambique",
  "Access Bank Moçambique",
  "Société Générale Moçambique",
  "Ecobank Moçambique",
  "Outro Banco"
];

export const PROVINCES_MZ = [
  "Maputo Cidade",
  "Maputo Província",
  "Gaza",
  "Inhambane",
  "Sofala",
  "Manica",
  "Tete",
  "Zambézia",
  "Nampula",
  "Cabo Delgado",
  "Niassa"
];

export const PROFESSIONAL_CATEGORIES = [
  { id: "letra", label: "Letrista (Lyrics / Author)" },
  { id: "musica", label: "Compositor (Music / Composer)" },
  { id: "interprete", label: "Cantor / Intérprete (Performer / Vocalist)" },
  { id: "produtor", label: "Produtor Fonográfico (Music Producer / Beatmaker)" },
  { id: "instrumentista", label: "Músico Instrumentista" },
  { id: "arranjador", label: "Arranjador Musical" },
  { id: "audiovisual", label: "Produtor Audiovisual" }
];

export const RIGHTS_CATEGORIES = [
  { id: "autor_compositor", label: "Autor / Compositor (Writer / Composer)" },
  { id: "publisher", label: "Publisher (Editor Musical)" },
  { id: "sub_publisher", label: "Sub-Publisher (Subeditor)" },
  { id: "interprete", label: "Artista / Intérprete Executante" },
  { id: "produtor_fonografico", label: "Produtor Fonográfico (Master Owner)" },
  { id: "herdeiro", label: "Herdeiro / Sucessor Legal" }
];

export function generateMemberRef(artistId: string, year?: number): string {
  if (!artistId) return `KYL-MEM-${year || new Date().getFullYear()}-0001`;
  const clean = artistId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const yr = year || new Date().getFullYear();
  const token = clean.length >= 10 ? `${clean.slice(0, 4)}${clean.slice(-6)}` : clean.slice(0, 8);
  return `KYL-MEM-${token}-${yr}`;
}

export function generateTaxStatementRef(artistId: string, year?: number): string {
  if (!artistId) return `KYL-AT-${year || new Date().getFullYear()}-0001`;
  const clean = artistId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const yr = year || new Date().getFullYear();
  const token = clean.length >= 10 ? `${clean.slice(0, 4)}${clean.slice(-6)}` : clean.slice(0, 8);
  return `KYL-AT-${token}-${yr}`;
}
