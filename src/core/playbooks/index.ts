import type {
  Analysis,
  DecisionId,
  Evidence,
  Finding,
  PlaybookId,
  PlaybookSelection,
  ProjectType,
} from '../types.js';
import { buildQuestions } from '../questions.js';
import { splitSentences } from '../text.js';
import website from './website.js';
import ecommerce from './ecommerce.js';
import mobileApp from './mobile_app.js';
import branding from './branding.js';
import video from './video.js';
import writing from './writing.js';
import dashboard from './dashboard.js';
import general from './general.js';
import type { PlaybookDefinition, PlaybookDetection } from './types.js';
import type { Question } from '../types.js';

export const PLAYBOOKS: Record<PlaybookId, PlaybookDefinition> = {
  general,
  website,
  ecommerce,
  mobile_app: mobileApp,
  branding,
  video,
  writing,
  dashboard,
};

export const PLAYBOOK_OPTIONS: Array<{ id: PlaybookId; label: string }> =
  (['general', 'website', 'ecommerce', 'mobile_app', 'branding', 'video', 'writing', 'dashboard'] as const)
    .map((id) => ({ id, label: PLAYBOOKS[id].label }));

export function mapProjectType(projectType: ProjectType | null): PlaybookId {
  if (projectType === 'ecommerce') return 'ecommerce';
  if (projectType === 'mobile_app') return 'mobile_app';
  if (projectType === 'logo_branding') return 'branding';
  if (projectType === 'video') return 'video';
  if (projectType === 'writing') return 'writing';
  if (projectType === 'dashboard') return 'dashboard';
  if (projectType === 'website' || projectType === 'landing_page') return 'website';
  return 'general';
}

export function detectPlaybook(text: string, projectType: ProjectType | null): PlaybookDetection {
  const fallback = mapProjectType(projectType);
  if (fallback !== 'general') {
    const definition = PLAYBOOKS[fallback];
    const triggers: Evidence[] = [];
    let score = 0;
    for (const signal of definition.signals) {
      const match = signal.phrase.exec(text);
      if (!match) continue;
      score += signal.weight;
      const start = match.index;
      triggers.push({
        docId: 'request',
        quote: match[0],
        start,
        end: start + match[0].length,
        findingId: `playbook-trigger-${fallback}-${start}`,
      });
    }
    return {
      id: fallback,
      origin: 'auto',
      confidence: triggers.length >= 2 || score >= 3 ? 'high' : triggers.length === 1 ? 'medium' : 'low',
      triggers,
    };
  }

  let best: { id: PlaybookId; score: number; triggers: Evidence[] } = {
    id: 'general',
    score: 0,
    triggers: [],
  };
  for (const id of ['ecommerce', 'mobile_app', 'branding', 'video', 'writing', 'dashboard', 'website'] as const) {
    const definition = PLAYBOOKS[id];
    let score = 0;
    const triggers: Evidence[] = [];
    for (const signal of definition.signals) {
      const match = signal.phrase.exec(text);
      if (!match) continue;
      score += signal.weight;
      triggers.push({
        docId: 'request',
        quote: match[0],
        start: match.index,
        end: match.index + match[0].length,
        findingId: `playbook-trigger-${id}-${match.index}`,
      });
    }
    if (score > best.score) best = { id, score, triggers };
  }
  if (best.score === 0) {
    return { id: 'general', origin: 'auto', confidence: 'none', triggers: [] };
  }
  return {
    id: best.id,
    origin: 'auto',
    confidence: best.score >= 3 ? 'high' : best.score >= 2 ? 'medium' : 'low',
    triggers: best.triggers.slice(0, 8),
  };
}

function hasCertainSignal(text: string, detector: RegExp): boolean {
  const flags = detector.flags.includes('g') ? detector.flags : `${detector.flags}g`;
  const matcher = new RegExp(detector.source, flags);
  const sentences = splitSentences(text);
  let match = matcher.exec(text);
  while (match) {
    const matchIndex = match.index;
    const matchLength = match[0].length;
    const sentence = sentences.find((span) =>
      span.start <= matchIndex && span.end >= matchIndex + matchLength,
    );
    if (sentence) {
      const sentenceText = text.slice(sentence.start, sentence.end);
      const relativeStart = matchIndex - sentence.start;
      const precedingClauses = sentenceText.slice(0, relativeStart).split(/[,;]|\bbut\b|\bhowever\b/iu);
      const followingClauses = sentenceText.slice(relativeStart + matchLength).split(/[,;]|\bbut\b|\bhowever\b/iu);
      const context = `${precedingClauses[precedingClauses.length - 1] ?? ''}${match[0]}${followingClauses[0] ?? ''}`;
      const uncertain = /\b(?:maybe|perhaps|possibly|might|could|not\s+sure|unsure|uncertain|not\s+certain|don't\s+know|do\s+not\s+know)\b/iu
        .test(context) || sentenceText.trimEnd().endsWith('?');
      if (!uncertain) return true;
    }
    if (match[0].length === 0) matcher.lastIndex += 1;
    match = matcher.exec(text);
  }
  return false;
}

export function recomputeWithPlaybook(analysis: Analysis, selection: PlaybookSelection): Analysis {
  const baseFindings = analysis.findings.filter((finding) =>
    !finding.id.startsWith('rule-playbook-'),
  );
  const existingDecisions = new Set<DecisionId>(
    baseFindings
      .filter((finding) => finding.state === 'active' || finding.state === 'dismissed')
      .map((finding) => finding.decision)
      .filter((decision): decision is DecisionId => decision !== null),
  );
  const definition = PLAYBOOKS[selection.id];
  const playbookFindings: Finding[] = [];

  for (const decision of definition.decisions) {
    if (existingDecisions.has(decision.id)) continue;
    const hasSignal = hasCertainSignal(analysis.text, decision.detector);
    if (hasSignal) continue;
    const finding: Finding = {
      id: `rule-playbook-${selection.id}-${decision.id}`,
      status: 'missing',
      category: decision.id === 'budget' || decision.id === 'payment_gateway' || decision.id === 'shipping'
        ? 'budget'
        : decision.id === 'page_sitemap' || decision.id === 'catalogue' || decision.id === 'platforms'
          ? 'scope'
          : decision.id === 'lead_handling'
            ? 'feature'
            : 'other',
      decision: decision.id,
      label: decision.label,
      quote: null,
      start: null,
      end: null,
      reason: `The ${definition.label} playbook leaves this detail open.`,
      question: decision.questionTemplate,
      source: 'rule',
      docId: 'request',
      state: 'active',
    };
    playbookFindings.push(finding);
  }

  const findings = [...baseFindings, ...playbookFindings];
  const scopeQuestions: Question[] = analysis.scopeRisks.map((risk) => ({
    id: `question-${risk.id}`,
    text: risk.question,
    priority: 'important',
    score: 8,
    decision: null,
    findingIds: [],
  }));
  const questions = [...buildQuestions(findings), ...scopeQuestions]
    .filter((question, index, all) => all.findIndex((candidate) => candidate.text === question.text) === index)
    .sort((a, b) => b.score - a.score || a.text.localeCompare(b.text));
  return {
    ...analysis,
    findings,
    questions,
    playbook: selection,
  };
}
