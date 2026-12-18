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
