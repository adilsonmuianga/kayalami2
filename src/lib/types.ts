export type EditorialStatus = 'draft' | 'pending_review' | 'scheduled' | 'published' | 'unpublished' | 'archived' | 'disabled' | 'trashed';
export type StaffRole = 'super_admin' | 'admin' | 'editor' | 'publisher' | 'media_manager' | 'viewer';
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };
export interface ContentBase { id: string; slug: string; status: EditorialStatus; is_featured: boolean; published_at: string | null; created_at: string; updated_at: string; deleted_at: string | null; sort_order: number; is_demo: boolean }
export interface Artist extends ContentBase { owner_id: string | null; name: string; biography: string; specialty: string; location: string; image_url: string | null; cover_url: string | null; is_active: boolean; public_consent: boolean; categories?: ArtisticCategory[]; seo_title?: string | null; seo_description?: string | null }
export interface EditorialContent extends ContentBase { title: string; summary: string; body: string; image_url: string | null; seo_title?: string | null; seo_description?: string | null }
export interface Event extends EditorialContent { starts_at: string | null; ends_at: string | null; location: string; event_status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled'; participation_conditions?: string; participation_url?: string | null }
export interface Project extends EditorialContent { project_status: 'planned' | 'ongoing' | 'completed' }
export type Post = EditorialContent;
export interface Opportunity extends EditorialContent { deadline: string | null; promoter: string; application_url: string | null; location?: string; eligibility?: string; participation_method?: string; applications_closed?: boolean }
export interface ArtisticCategory { id: string; name: string; slug: string; sort_order: number }
export type PageBlockType = 'hero' | 'heading' | 'text' | 'image' | 'video' | 'gallery' | 'cards' | 'artists' | 'events' | 'projects' | 'posts' | 'opportunities' | 'partners' | 'cta' | 'faq' | 'statistics' | 'divider' | 'institutional';
export interface PageSection { id: string; page_id: string; type: PageBlockType; content: Record<string, Json>; sort_order: number; is_active: boolean }
export interface Page extends EditorialContent { sections?: PageSection[] }
export interface Partner { id: string; name: string; image_url: string | null; website_url: string | null; description: string; is_active: boolean; sort_order: number }
export interface Gallery { id: string; title: string; slug: string; description: string; image_url: string | null; status: EditorialStatus; items?: GalleryItem[] }
export interface GalleryItem { id: string; gallery_id: string; media_asset_id: string; caption: string; sort_order: number }
export interface NavigationItem { id: string; label: string; href: string; sort_order: number; parent_id: string | null; is_active: boolean }
export interface SiteSettings { name: string; tagline: string; description: string; logo_url: string; alternate_logo_url?: string; favicon_url?: string; default_image_url?: string; email?: string; phone?: string; address?: string; footer_text: string; seo_title?: string; seo_description?: string; maintenance_message?: string; colors?: Record<string,string>; social_links?: {label: string; url: string}[]; navigation?: NavigationItem[]; footer_navigation?: NavigationItem[]; demo_mode?: boolean }
export interface TeamMember { id: string; name: string; position: string; biography: string; image_url: string | null }
export interface PublicData { team: TeamMember[]; artists: Artist[]; events: Event[]; projects: Project[]; posts: Post[]; opportunities: Opportunity[]; categories: ArtisticCategory[]; settings: SiteSettings; pages: Page[]; partners: Partner[]; galleries: Gallery[]; demo: boolean }
