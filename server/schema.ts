import { z } from 'zod';

export const RequestSchema = z.object({
  text: z.string().min(1).max(8000),
});

const statuses = z.enum(['confirmed', 'unclear', 'missing']);
const categories = z.enum([
  'project', 'deliverable', 'feature', 'constraint', 'date', 'budget',
  'responsibility', 'audience', 'style', 'scope', 'other',
]);
const decisions = z.enum([
  'scope_pages', 'core_features', 'deadline', 'content_owner',
  'definition_of_done', 'budget', 'revisions', 'design_direction',
  'brand_assets', 'platform_tech', 'hosting_domain', 'payments',
  'audience', 'approver', 'post_launch', 'other',
  'page_sitemap', 'cms_editing', 'lead_handling', 'seo_basics', 'content_migration',
  'analytics', 'catalogue', 'payment_gateway', 'shipping', 'tax_invoicing', 'returns_policy',
  'order_notifications', 'inventory_management', 'platforms', 'accounts_login', 'backend_api',
  'push_notifications', 'store_accounts', 'offline_needs', 'concept_count', 'file_formats',
  'usage_rights', 'brand_guidelines', 'naming_tagline', 'inspiration', 'video_duration',
  'video_format', 'script_voiceover', 'music_license', 'footage', 'subtitles', 'word_count',
  'research_sources', 'seo_keywords', 'publishing_format', 'ownership_credit', 'data_sources',
  'refresh_frequency', 'users_roles', 'export_sharing', 'filters',
]).nullable();

export const ModelFindingSchema = z.object({
  status: statuses,
  category: categories,
  decision: decisions.optional().default(null),
  label: z.string().min(1).max(60),
  quote: z.string().max(160).nullable().optional().default(null),
  reason: z.string().min(1).max(160),
  question: z.string().max(140).nullable().optional().default(null),
});

export const ModelOutputSchema = z.object({
  findings: z.array(ModelFindingSchema).max(12),
});
