import { TBC } from './constants.js';
import { PROJECT_TYPE_LABELS } from './constants.js';
import { DECISION_CATALOG } from './decisions.js';
import type { Analysis, Evidence, Finding } from './types.js';

export interface BriefItem {
  id: string;
  text: string;
  evidence: Evidence[];
  tbc: boolean;
  userEdited?: boolean;
}

export type SectionKey =
  | 'summary'
  | 'deliverables'
  | 'features'
  | 'pages'
  | 'content_assets'
  | 'timeline'
  | 'budget'
  | 'constraints'
  | 'responsibilities'
  | 'done';

export interface BriefSection {
  key: SectionKey;
  title: string;
  items: BriefItem[];
}

export interface Brief {
  sections: BriefSection[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  kind: 'deliverable' | 'client' | 'confirm';
  evidence: Evidence[];
  userEdited?: boolean;
}

const sectionTitles: Record<SectionKey, string> = {
  summary: 'Summary',
  deliverables: 'Deliverables',
  features: 'Features',
  pages: 'Pages or screens',
  content_assets: 'Content and assets',
  timeline: 'Timeline',
  budget: 'Budget',
  constraints: 'Constraints',
  responsibilities: 'Responsibilities',
  done: 'Definition of done',
};

function confirmed(a: Analysis): Finding[] {
  return a.findings.filter((finding) => finding.status === 'confirmed' && finding.state === 'active');
}

function item(finding: Finding, text?: string): BriefItem {
  const evidence = finding.quote && finding.start !== null && finding.end !== null
    ? [{ docId: finding.docId, quote: finding.quote, start: finding.start, end: finding.end, findingId: finding.id }]
    : [];
  return {
    id: finding.id,
    text: text ?? finding.label,
    evidence,
    tbc: false,
  };
}

function evidenceForFinding(finding: Finding): Evidence[] {
  return finding.quote && finding.start !== null && finding.end !== null
    ? [{ docId: finding.docId, quote: finding.quote, start: finding.start, end: finding.end, findingId: finding.id }]
    : [];
}

function addSection(
  sections: BriefSection[],
  key: SectionKey,
  items: BriefItem[],
): void {
  sections.push({
    key,
    title: sectionTitles[key],
    items: items.length > 0 ? items : [{ id: `${key}-tbc`, text: TBC, evidence: [], tbc: true }],
  });
}

export function generateBrief(a: Analysis): Brief {
  const findings = confirmed(a);
  const sections: BriefSection[] = [];
  const project = findings.find((finding) => finding.category === 'project');

  if (a.projectType) {
    const subject = project?.quote?.match(
      /(?:website|landing page|app|store|shop|dashboard|portfolio|video)\s+for\s+([^,.!?]+)/iu,
    )?.[1]?.trim();
    const label = PROJECT_TYPE_LABELS[a.projectType];
    const summary = subject ? `${label} for ${subject}` : label;
    const projectEvidence = project?.quote && project.start !== null && project.end !== null
      ? [{ docId: project.docId, quote: project.quote, start: project.start, end: project.end, findingId: project.id }]
      : [];
    const summaryItem: BriefItem = projectEvidence.length > 0
      ? {
          id: 'summary-project',
          text: summary,
          evidence: projectEvidence,
          tbc: false,
        }
      : {
          id: 'summary-tbc',
          text: TBC,
          evidence: [],
          tbc: true,
        };
    addSection(sections, 'summary', [summaryItem]);
  } else {
    addSection(sections, 'summary', []);
  }

  const deliverables = findings.filter(
    (finding) => finding.category === 'project' || finding.category === 'deliverable',
  );
  addSection(
    sections,
    'deliverables',
    deliverables.map((finding) => item(finding)),
  );

  const features = findings.filter((finding) => finding.category === 'feature');
  addSection(
    sections,
    'features',
    features.map((finding) => item(finding)),
  );

  const pages = findings.filter(
    (finding) => finding.category === 'scope' || finding.decision === 'scope_pages',
  );
  addSection(
    sections,
    'pages',
    pages.map((finding) => item(finding, finding.quote ?? finding.label)),
  );

  const contentAssets = findings.filter(
    (finding) =>
      finding.decision === 'brand_assets' ||
      finding.decision === 'content_owner',
  );
  addSection(
    sections,
    'content_assets',
    contentAssets.map((finding) => item(finding, finding.quote ?? finding.label)),
  );

  const timeline = findings.filter(
    (finding) => finding.category === 'date' || finding.decision === 'deadline',
  );
  addSection(
    sections,
    'timeline',
    timeline.map((finding) => item(finding, finding.quote ?? finding.label)),
  );

  const budget = findings.filter(
    (finding) => finding.category === 'budget' || finding.decision === 'budget',
  );
  addSection(
    sections,
    'budget',
    budget.map((finding) => item(finding, finding.quote ?? finding.label)),
  );

  const constraints = findings.filter(
    (finding) =>
      finding.category === 'constraint' ||
      finding.decision === 'platform_tech' ||
      finding.decision === 'revisions',
  );
  addSection(
    sections,
    'constraints',
    constraints.map((finding) => item(finding, finding.quote ?? finding.label)),
  );

  const responsibilities = findings.filter(
    (finding) =>
      finding.category === 'responsibility' &&
      finding.decision !== 'brand_assets' &&
      finding.decision !== 'content_owner',
  );
  addSection(
    sections,
    'responsibilities',
    responsibilities.map((finding) => item(finding, finding.quote ?? finding.label)),
  );

  const done = findings.filter(
    (finding) =>
      finding.decision === 'definition_of_done' ||
      finding.label.toLowerCase().includes('definition of done'),
  );
  addSection(
    sections,
    'done',
    done.map((finding) => item(finding, finding.quote ?? finding.label)),
  );

  return { sections };
}

export function generateChecklist(a: Analysis): ChecklistItem[] {
  const confirmedFindings = confirmed(a);
  const items: ChecklistItem[] = [];

  for (const finding of confirmedFindings) {
    if (finding.category === 'project' || finding.category === 'deliverable') {
      items.push({
        id: `deliverable-${finding.id}`,
        text: `Build: ${finding.label}`,
        checked: false,
        kind: 'deliverable',
        evidence: evidenceForFinding(finding),
      });
    }
    if (finding.category === 'feature') {
      items.push({
        id: `deliverable-${finding.id}`,
        text: `Build: ${finding.label}`,
        checked: false,
        kind: 'deliverable',
        evidence: evidenceForFinding(finding),
      });
    }
    if (finding.category === 'responsibility') {
      const builderOwned = finding.label.toLowerCase().startsWith('builder');
      items.push({
        id: `client-${finding.id}`,
        text: builderOwned
          ? `Builder to write: ${finding.quote ?? finding.label}`
          : `Client to provide: ${finding.quote ?? finding.label}`,
        checked: false,
        kind: 'client',
        evidence: evidenceForFinding(finding),
      });
    }
  }

  const seenDecisions = new Set<string>();
  for (const finding of a.findings) {
    if (finding.status === 'confirmed' || finding.state !== 'active') continue;
    if (finding.decision && seenDecisions.has(finding.decision)) continue;
    if (finding.decision) seenDecisions.add(finding.decision);
    const checklistLabel = DECISION_CATALOG.find((decision) => decision.id === finding.decision)?.checklistLabel;
    items.push({
      id: `confirm-${finding.id}`,
      text: checklistLabel ?? `Confirm with client: ${finding.label}`,
      checked: false,
      kind: 'confirm',
      evidence: evidenceForFinding(finding),
    });
  }

  return items;
}
