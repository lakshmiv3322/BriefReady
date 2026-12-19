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
