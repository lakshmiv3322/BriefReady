import type { DecisionId, Finding, ProjectType } from './types.js';

export interface DecisionDefinition {
  id: DecisionId;
  label: string;
  weight: number;
  appliesTo: ProjectType[] | 'all';
  questionTemplate: string;
  checklistLabel: string;
}

export const DECISION_CATALOG: DecisionDefinition[] = [
  { id: 'deadline', label: 'Exact deadline', weight: 10, appliesTo: 'all', questionTemplate: 'What is the exact date this must be delivered, and is it fixed?', checklistLabel: 'Confirm with client: Exact deadline' },
  { id: 'scope_pages', label: 'Number of pages or screens', weight: 10, appliesTo: ['website', 'web_app', 'mobile_app', 'ecommerce', 'dashboard'], questionTemplate: 'Which pages (or screens) are needed? A list like Home, About, Contact is ideal.', checklistLabel: 'Confirm with client: Number of pages or screens' },
  { id: 'core_features', label: 'What it must do', weight: 9, appliesTo: 'all', questionTemplate: 'What must the thing be able to do? Please list the must-haves.', checklistLabel: 'Confirm with client: What it must do' },
  { id: 'definition_of_done', label: 'What "done" means', weight: 9, appliesTo: 'all', questionTemplate: 'What would make this finished and accepted, and who signs it off?', checklistLabel: 'Confirm with client: What "done" means' },
  { id: 'content_owner', label: 'Who provides text, photos, logo', weight: 8, appliesTo: 'all', questionTemplate: 'Who writes the text and who provides photos and other content?', checklistLabel: 'Confirm with client: Content and asset ownership' },
  { id: 'budget', label: 'Budget', weight: 8, appliesTo: 'all', questionTemplate: 'What budget range should I work within?', checklistLabel: 'Confirm with client: Budget' },
  { id: 'payments', label: 'Payment details', weight: 7, appliesTo: ['ecommerce', 'web_app', 'mobile_app', 'website', 'landing_page'], questionTemplate: 'How should customers pay (for example UPI, cards, cash on delivery) and which provider?', checklistLabel: 'Confirm with client: Payment details' },
  { id: 'design_direction', label: 'Visual style and references', weight: 6, appliesTo: ['website', 'landing_page', 'web_app', 'mobile_app', 'ecommerce', 'logo_branding', 'graphic_design', 'video'], questionTemplate: 'Can you share two or three examples you like, or colours and fonts to use?', checklistLabel: 'Confirm with client: Visual style and references' },
  { id: 'brand_assets', label: 'Logo and brand assets', weight: 6, appliesTo: ['website', 'landing_page', 'ecommerce', 'graphic_design', 'video'], questionTemplate: 'Do you already have a logo, brand colours and fonts, and when can I get them?', checklistLabel: 'Confirm with client: Logo and brand assets' },
  { id: 'platform_tech', label: 'Platform or technology', weight: 5, appliesTo: ['website', 'web_app', 'mobile_app', 'ecommerce', 'dashboard'], questionTemplate: 'Do you need a specific platform or tool (for example WordPress, Shopify, iOS/Android)?', checklistLabel: 'Confirm with client: Platform or technology' },
  { id: 'revisions', label: 'Revisions', weight: 5, appliesTo: 'all', questionTemplate: 'How many rounds of changes are included, and who gives feedback?', checklistLabel: 'Confirm with client: Revisions' },
  { id: 'audience', label: 'Target audience', weight: 5, appliesTo: 'all', questionTemplate: 'Who is this for (customers, age group, location)?', checklistLabel: 'Confirm with client: Target audience' },
  { id: 'approver', label: 'Who approves', weight: 5, appliesTo: 'all', questionTemplate: 'Who gives final approval, and is it one person?', checklistLabel: 'Confirm with client: Who approves' },
  { id: 'hosting_domain', label: 'Hosting and domain', weight: 4, appliesTo: ['website', 'landing_page', 'web_app', 'ecommerce'], questionTemplate: 'Do you already have a domain and hosting, or should I arrange them?', checklistLabel: 'Confirm with client: Hosting and domain' },
  { id: 'post_launch', label: 'After launch', weight: 3, appliesTo: ['website', 'landing_page', 'web_app', 'mobile_app', 'ecommerce', 'dashboard'], questionTemplate: 'Do you need support or updates after launch?', checklistLabel: 'Confirm with client: After launch support' },
];

export function evaluateDecisions(
  text: string,
  projectType: ProjectType | null,
  confirmed: Finding[],
  unclear: Finding[],
): Finding[] {
  const confirmedDecisions = new Set(
    confirmed.map((finding) => finding.decision).filter((decision): decision is DecisionId => decision !== null),
  );
  const unclearDecisions = new Set(
    unclear.map((finding) => finding.decision).filter((decision): decision is DecisionId => decision !== null),
  );

  const generic = new Set<DecisionId>([
    'deadline',
    'core_features',
    'definition_of_done',
    'content_owner',
    'budget',
    'revisions',
    'approver',
  ]);
  const applicable = DECISION_CATALOG.filter((decision) => {
    if (projectType === null) return generic.has(decision.id);
    if (decision.id === 'content_owner' && projectType === 'logo_branding') return false;
    return decision.appliesTo === 'all' || decision.appliesTo.includes(projectType);
  });

  const missing: Finding[] = [];
  for (const decision of applicable) {
    if (confirmedDecisions.has(decision.id) || unclearDecisions.has(decision.id)) continue;

    if (
      decision.id === 'scope_pages' &&
      projectType === 'landing_page'
    ) continue;

    if (
      decision.id === 'payments' &&
      projectType !== 'ecommerce' &&
      !/\b(?:ordering|payment|checkout|shop|sell|selling|cart|purchase|transaction|ride[-\s]?hailing|marketplace|like\s+Uber)\b/iu.test(text)
    ) continue;

    missing.push({
      id: `rule-missing-${decision.id}`,
      status: 'missing',
      category: decision.id === 'budget'
        ? 'budget'
        : decision.id === 'scope_pages'
          ? 'scope'
          : decision.id === 'deadline'
            ? 'date'
            : decision.id === 'payments'
              ? 'feature'
              : 'other',
      decision: decision.id,
      label: decision.label,
      quote: null,
      start: null,
      end: null,
      reason: 'The request does not settle this detail.',
      question: decision.questionTemplate,
      source: 'rule',
      docId: 'request',
      state: 'active',
    });
  }

  if (
    projectType === 'mobile_app' &&
    !/\b(?:log\s*in|sign\s*in|accounts?)\b/iu.test(text)
  ) {
    missing.push({
      id: 'rule-missing-accounts-login',
      status: 'missing',
      category: 'feature',
      decision: null,
      label: 'Accounts and login',
      quote: null,
      start: null,
      end: null,
      reason: 'The request does not say whether users need accounts or sign-in.',
      question: 'Will people need accounts or sign-in? If so, what should that include?',
      source: 'rule',
      docId: 'request',
      state: 'active',
    });
  }

  return missing
    .sort((a, b) => {
      const aWeight = a.id === 'rule-missing-accounts-login'
        ? DECISION_CATALOG.find((item) => item.id === 'core_features')?.weight ?? 0
        : DECISION_CATALOG.find((item) => item.id === a.decision)?.weight ?? 0;
      const bWeight = b.id === 'rule-missing-accounts-login'
        ? DECISION_CATALOG.find((item) => item.id === 'core_features')?.weight ?? 0
        : DECISION_CATALOG.find((item) => item.id === b.decision)?.weight ?? 0;
      return bWeight - aWeight;
    })
    .slice(0, 10);
}
