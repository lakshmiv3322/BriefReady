import type { DecisionId, ProjectType, Status } from './types.js';

export const MAX_INPUT_CHARS = 8000;
export const MIN_INPUT_CHARS = 12;
export const TBC = 'To be confirmed';

export const STATUS_LABELS: Record<Status, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};

export const PRIORITY_LABELS = {
  'ask-first': 'Ask first',
  important: 'Important',
  'nice-to-know': 'Nice to know',
} as const;

export const DECISION_LABELS: Record<DecisionId, string> = {
  scope_pages: 'Number of pages or screens',
  core_features: 'What it must do',
  deadline: 'Exact deadline',
  content_owner: 'Who provides text, photos, logo',
  definition_of_done: 'What "done" means',
  budget: 'Budget',
  revisions: 'Revisions',
  design_direction: 'Visual style and references',
  brand_assets: 'Logo and brand assets',
  platform_tech: 'Platform or technology',
  hosting_domain: 'Hosting and domain',
  payments: 'Payment details',
  audience: 'Target audience',
  approver: 'Who approves',
  post_launch: 'After launch',
  other: 'Other detail',
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: 'Website',
  landing_page: 'Landing page',
  web_app: 'Web app',
  mobile_app: 'Mobile app',
  ecommerce: 'E-commerce',
  logo_branding: 'Logo and branding',
  graphic_design: 'Graphic design',
  video: 'Video',
  writing: 'Writing',
  dashboard: 'Dashboard',
  other: 'Project',
};
