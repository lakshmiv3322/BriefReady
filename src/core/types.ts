export type Status = 'confirmed' | 'unclear' | 'missing';
export type Source = 'rule' | 'model' | 'user';
export type FindingState = 'active' | 'resolved' | 'superseded' | 'dismissed';

export interface SourceDoc {
  id: string;
  kind: 'request' | 'reply';
  label: string;
  text: string;
}

export type PlaybookId =
  | 'general'
  | 'website'
  | 'ecommerce'
  | 'mobile_app'
  | 'branding'
  | 'video'
  | 'writing'
  | 'dashboard';

export interface Evidence {
  docId: string;
  quote: string;
  start: number;
  end: number;
  findingId: string;
}

export interface PlaybookSelection {
  id: PlaybookId;
  origin: 'auto' | 'manual';
  triggers: Evidence[];
  confidence: 'high' | 'medium' | 'low' | 'none';
}
export type Category =
  | 'project'
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'budget'
  | 'responsibility'
  | 'audience'
  | 'style'
  | 'scope'
  | 'other';

export type DecisionId =
  | 'scope_pages'
  | 'core_features'
  | 'deadline'
  | 'content_owner'
  | 'definition_of_done'
  | 'budget'
  | 'revisions'
  | 'design_direction'
  | 'brand_assets'
  | 'platform_tech'
  | 'hosting_domain'
  | 'payments'
  | 'audience'
  | 'approver'
  | 'post_launch'
  | 'page_sitemap'
  | 'cms_editing'
  | 'lead_handling'
  | 'seo_basics'
  | 'content_migration'
  | 'analytics'
  | 'catalogue'
  | 'payment_gateway'
  | 'shipping'
  | 'tax_invoicing'
  | 'returns_policy'
  | 'order_notifications'
  | 'inventory_management'
  | 'platforms'
  | 'accounts_login'
  | 'backend_api'
  | 'push_notifications'
  | 'store_accounts'
  | 'offline_needs'
  | 'concept_count'
  | 'file_formats'
  | 'usage_rights'
  | 'brand_guidelines'
  | 'naming_tagline'
  | 'inspiration'
  | 'video_duration'
  | 'video_format'
  | 'script_voiceover'
  | 'music_license'
  | 'footage'
  | 'subtitles'
  | 'word_count'
  | 'research_sources'
  | 'seo_keywords'
  | 'publishing_format'
  | 'ownership_credit'
  | 'data_sources'
  | 'refresh_frequency'
  | 'users_roles'
  | 'export_sharing'
  | 'filters'
  | 'other';

export type ProjectType =
  | 'website'
  | 'landing_page'
  | 'web_app'
  | 'mobile_app'
  | 'ecommerce'
  | 'logo_branding'
  | 'graphic_design'
  | 'video'
  | 'writing'
  | 'dashboard'
  | 'other';

export interface Finding {
  id: string;
  status: Status;
  category: Category;
  decision: DecisionId | null;
  label: string;
  quote: string | null;
  start: number | null;
  end: number | null;
  reason: string;
  question: string | null;
  source: Source;
  docId: string;
  state: FindingState;
  supersedes?: string;
  resolvedBy?: string;
}

export interface Question {
  id: string;
  text: string;
  priority: 'ask-first' | 'important' | 'nice-to-know';
  score: number;
  decision: DecisionId | null;
  findingIds: string[];
}

export interface Analysis {
  text: string;
  projectType: ProjectType | null;
  findings: Finding[];
  questions: Question[];
  scopeRisks: ScopeRisk[];
  mode: 'rules' | 'rules+ai';
  isProjectRequest: boolean;
  docs: SourceDoc[];
  playbook: PlaybookSelection;
}

export interface ScopeRisk {
  id: string;
  quote: string;
  start: number;
  end: number;
  reason: string;
  question: string;
}

export interface ModelFinding {
  status: Status;
  category: Category;
  decision: DecisionId | null;
  label: string;
  quote: string | null;
  reason: string;
  question: string | null;
}

export type ProposalKind = 'resolves' | 'still-vague' | 'conflict' | 'new' | 'related';

export interface Proposal {
  id: string;
  kind: ProposalKind;
  decision: DecisionId | null;
  targetFindingId: string | null;
  replyFinding: Finding;
  note: string;
  accepted: boolean;
}

export interface ReplySentence {
  text: string;
  start: number;
  end: number;
}

export interface BriefDiffLine {
  id: string;
  sectionKey: string;
  text: string;
  previousEvidence: Evidence[];
  evidence: Evidence[];
  kind: 'added' | 'changed' | 'unchanged' | 'still-tbc';
}

export interface BriefDiff {
  lines: BriefDiffLine[];
}
