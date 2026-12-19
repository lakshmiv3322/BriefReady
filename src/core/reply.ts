import { extractConfirmed } from './extract.js';
import { findVagueTerms } from './vague.js';
import { splitSentences, sanitizeInput, validateInput } from './text.js';
import { buildQuestions } from './questions.js';
import { parseCount, parseDateValue, parseMoney, parsePlatforms } from './values.js';
import { recomputeWithPlaybook } from './playbooks/index.js';
import type { Analysis, Finding, Proposal, ReplySentence, SourceDoc } from './types.js';

export interface ReplyAnalysis {
  doc: SourceDoc;
  replyFindings: Finding[];
  proposals: Proposal[];
  unmatchedSentences: ReplySentence[];
  notice: 'ok' | 'identical-request' | 'duplicate-reply';
}

export function createManualProposal(
  analysis: Analysis,
  doc: SourceDoc,
  sentence: ReplySentence,
  questionId: string,
): Proposal | null {
  const question = analysis.questions.find((candidate) => candidate.id === questionId);
  if (!question) return null;
  const target = question.findingIds
    .map((findingId) => analysis.findings.find((finding) => finding.id === findingId))
    .find((finding) => finding?.state === 'active' &&
      (finding.status === 'unclear' || finding.status === 'missing'));
  if (!target || sentence.start < 0 || sentence.end > doc.text.length ||
    sentence.start >= sentence.end || doc.text.slice(sentence.start, sentence.end) !== sentence.text) {
    return null;
  }
  const start = sentence.start;
  const end = sentence.end;
  const quote = sentence.text;
  if (!quote.trim()) return null;
  const replyFinding: Finding = {
    id: `reply-manual-${doc.id}-${start}-${end}`,
    status: 'confirmed',
    category: 'other',
    decision: question.decision,
    label: question.text.length <= 60 ? question.text : question.text.slice(0, 60),
    quote,
    start,
    end,
    reason: 'The user linked this exact reply sentence to an open question.',
    question: null,
    source: 'rule',
    docId: doc.id,
    state: 'active',
  };
  return {
    id: `proposal-manual-${doc.id}-${start}`,
    kind: 'resolves',
    decision: question.decision,
    targetFindingId: target.id,
    replyFinding,
    note: `Linked to: ${question.text}`,
    accepted: false,
  };
}

function replyFindingsForDoc(text: string, docId: string): Finding[] {
  const confirmed = extractConfirmed(text).findings.map((finding) => ({
    ...finding,
    id: `reply-confirmed-${docId}-${finding.start}-${finding.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    docId,
    state: 'active' as const,
    source: 'rule' as const,
  }));
  const unclear = findVagueTerms(text).map((finding) => ({
    ...finding,
    id: `reply-unclear-${docId}-${finding.start}`,
    docId,
    state: 'active' as const,
  }));
  return [...confirmed, ...unclear];
}

function normalizedValue(finding: Finding): string | null {
  if (!finding.quote) return null;
  if (finding.decision === 'deadline') return parseDateValue(finding.quote).iso;
  if (finding.decision === 'budget') {
    const money = parseMoney(finding.quote);
    return money.amount === null ? null : String(money.amount);
  }
  if (finding.decision === 'scope_pages') {
    const count = parseCount(finding.quote);
    return count.count === null ? null : String(count.count);
  }
  if (finding.decision === 'revisions') {
    const count = parseCount(finding.quote);
    return count.count === null ? null : String(count.count);
  }
  if (finding.decision === 'platform_tech') {
    const platforms = parsePlatforms(finding.quote);
    return platforms.length > 0 ? platforms.join(',') : null;
  }
  return null;
}

function approximateOrPartial(finding: Finding): boolean {
  if (!finding.quote) return false;
  if (finding.decision === 'budget') return parseMoney(finding.quote).approximate;
  if (finding.decision === 'deadline') {
    const date = parseDateValue(finding.quote);
    return date.approximate || date.partial || date.iso === null;
  }
  if (finding.decision === 'scope_pages') return parseCount(finding.quote).approximate;
  return /\b(?:maybe|around|about|approx(?:imately)?|roughly|soon|later)\b/iu.test(finding.quote);
}

export function analyzeReply(
  analysis: Analysis,
  replyText: string,
  replyIndex: number,
): ReplyAnalysis {
  const clean = sanitizeInput(replyText);
  const validation = validateInput(clean);
  if (!validation.ok) {
    const doc: SourceDoc = { id: `reply-${replyIndex}`, kind: 'reply', label: `Reply ${replyIndex}`, text: clean };
    return { doc, replyFindings: [], proposals: [], unmatchedSentences: splitSentences(clean).map((span) => ({ text: span.text, start: span.start, end: span.end })), notice: 'ok' };
  }
  const docId = `reply-${replyIndex}`;
  const doc: SourceDoc = { id: docId, kind: 'reply', label: `Reply ${replyIndex}`, text: clean };
  if (analysis.docs.some((existing) => existing.kind === 'reply' && existing.text === clean)) {
    return { doc, replyFindings: [], proposals: [], unmatchedSentences: [], notice: 'duplicate-reply' };
  }
  if (clean === analysis.text) {
    return { doc, replyFindings: [], proposals: [], unmatchedSentences: splitSentences(clean).map((span) => ({ text: span.text, start: span.start, end: span.end })), notice: 'identical-request' };
  }
  if (/\bignore\s+(?:all\s+)?previous\s+instructions\b/iu.test(clean)) {
    return {
      doc,
      replyFindings: [],
      proposals: [],
      unmatchedSentences: splitSentences(clean).map((span) => ({ text: span.text, start: span.start, end: span.end })),
      notice: 'ok',
    };
  }

  const replyFindings = replyFindingsForDoc(clean, docId);
  const moneyMatch = clean.match(/(?:\b(?:around|about|approx(?:imately)?|roughly)\s+)?(?:₹|Rs\.?|INR|USD|[$€£])\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakh|lakhs|crore))?/iu);
  const bareBudgetMatch = /\b(?:budget|around)\s+(?:about\s+)?(\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|lakhs|crore))\b/iu.exec(clean);
  if (moneyMatch?.index !== undefined || bareBudgetMatch) {
    const quote = moneyMatch?.[0] ?? bareBudgetMatch?.[0] ?? '';
    const start = moneyMatch?.index ?? (bareBudgetMatch?.index ?? -1);
    if (quote && start >= 0) {
      const finding: Finding = {
        id: `reply-confirmed-${docId}-${start}-budget`,
        status: 'confirmed',
        category: 'budget',
        decision: 'budget',
        label: `Budget: ${quote}`,
        quote,
        start,
        end: start + quote.length,
        reason: 'The reply gives a budget value.',
        question: null,
        source: 'rule',
        docId,
        state: 'active',
      };
      const existingBudget = replyFindings.find((existing) =>
        existing.decision === 'budget' &&
        existing.start !== null &&
        existing.end !== null &&
        existing.start < start + quote.length &&
        existing.end > start,
      );
      if (existingBudget) {
        existingBudget.quote = quote;
        existingBudget.start = start;
        existingBudget.end = start + quote.length;
        existingBudget.label = `Budget: ${quote}`;
      } else {
        replyFindings.push(finding);
      }
    }
  }
  for (const finding of replyFindings) {
    if (finding.decision === 'deadline' &&
      /\b(?:logo|photos?|brand|assets?)\b/iu.test(clean.slice(Math.max(0, (finding.start ?? 0) - 60), Math.min(clean.length, (finding.end ?? 0) + 60)))) {
      finding.decision = 'brand_assets';
    }
  }
  const proposals: Proposal[] = [];
  const matchedFindingIds = new Set<string>();

  for (const finding of replyFindings) {
    if (!finding.decision) continue;
    if (finding.status === 'confirmed' &&
      finding.category === 'feature' &&
      finding.decision === 'core_features' &&
      !analysis.findings.some((candidate) =>
        candidate.state === 'active' &&
        candidate.status === 'confirmed' &&
        candidate.decision === 'core_features',
      )) {
      proposals.push({
        id: `proposal-new-${finding.id}`,
        kind: 'new',
        decision: finding.decision,
        targetFindingId: null,
        replyFinding: finding,
        note: 'New in this reply: possible scope addition.',
        accepted: false,
      });
      matchedFindingIds.add(finding.id);
      continue;
    }
    const activeTarget = analysis.findings.find((candidate) =>
      candidate.state === 'active' &&
      (candidate.status === 'unclear' || candidate.status === 'missing') &&
      candidate.decision === finding.decision,
    );
    if (finding.status === 'confirmed' && activeTarget) {
      if (!approximateOrPartial(finding)) {
        proposals.push({
          id: `proposal-resolves-${finding.id}`,
          kind: 'resolves',
          decision: finding.decision,
          targetFindingId: activeTarget.id,
          replyFinding: finding,
          note: `The reply gives a specific value for ${activeTarget.label.toLowerCase()}.`,
          accepted: false,
        });
        matchedFindingIds.add(finding.id);
        continue;
      }
    }
    if (finding.status === 'unclear' || approximateOrPartial(finding)) {
      const target = activeTarget;
      if (target) {
        proposals.push({
          id: `proposal-vague-${finding.id}`,
          kind: 'still-vague',
          decision: finding.decision,
          targetFindingId: target.id,
          replyFinding: finding,
          note: 'The reply is still approximate or open to interpretation.',
          accepted: false,
        });
        matchedFindingIds.add(finding.id);
        continue;
      }
    }

    const earlierConfirmed = analysis.findings.find((candidate) =>
      candidate.state === 'active' &&
      candidate.status === 'confirmed' &&
      candidate.decision === finding.decision,
    );
    if (finding.status === 'confirmed' && earlierConfirmed) {
      const earlierValue = normalizedValue(earlierConfirmed);
      const replyValue = normalizedValue(finding);
      if (earlierValue && replyValue && earlierValue !== replyValue) {
        proposals.push({
          id: `proposal-conflict-${finding.id}`,
          kind: 'conflict',
          decision: finding.decision,
          targetFindingId: earlierConfirmed.id,
          replyFinding: finding,
          note: 'The reply gives a different value from the original confirmed detail.',
          accepted: false,
        });
        matchedFindingIds.add(finding.id);
        continue;
      }
      if (earlierValue && replyValue && earlierValue === replyValue) {
        proposals.push({
          id: `proposal-related-${finding.id}`,
          kind: 'related',
          decision: finding.decision,
          targetFindingId: earlierConfirmed.id,
          replyFinding: finding,
          note: 'The reply repeats the already confirmed value.',
          accepted: false,
        });
        matchedFindingIds.add(finding.id);
        continue;
      }
    }

    if (finding.status === 'confirmed' && ['feature', 'deliverable', 'constraint'].includes(finding.category)) {
      proposals.push({
        id: `proposal-new-${finding.id}`,
        kind: 'new',
        decision: finding.decision,
        targetFindingId: null,
        replyFinding: finding,
        note: 'New in this reply: possible scope addition.',
        accepted: false,
      });
      matchedFindingIds.add(finding.id);
    }
  }

  const matchedSpans = replyFindings
    .filter((finding) => finding.quote && finding.start !== null && finding.end !== null)
    .map((finding) => ({ start: finding.start as number, end: finding.end as number }));
  const unmatchedSentences = splitSentences(clean)
    .map((span) => ({ text: span.text, start: span.start, end: span.end }))
    .filter((sentence) => !matchedSpans.some((span) =>
      sentence.start < span.end && sentence.end > span.start,
    ));

  for (const finding of replyFindings) {
    if (matchedFindingIds.has(finding.id)) continue;
  }

  return { doc, replyFindings, proposals, unmatchedSentences, notice: 'ok' };
}

export function applyProposals(
  analysis: Analysis,
  doc: SourceDoc,
  proposals: Proposal[],
): Analysis {
  if (doc.text.trim().length === 0) return analysis;
  if (analysis.docs.some((existing) => existing.kind === 'reply' && existing.text === doc.text)) {
    return analysis;
  }

  const accepted = proposals.filter((proposal) => proposal.accepted);
  if (accepted.length === 0) return analysis;

  const findings = analysis.findings.map((finding) => ({ ...finding }));
  for (const proposal of accepted) {
    const replyFinding: Finding = {
      ...proposal.replyFinding,
      docId: doc.id,
      state: 'active',
      source: 'rule',
    };
    if (proposal.kind === 'resolves' || proposal.kind === 'conflict' ||
      proposal.kind === 'still-vague') {
      const target = findings.find((finding) => finding.id === proposal.targetFindingId);
      if (target?.state === 'active') {
        replyFinding.supersedes = target.id;
        if (proposal.kind === 'resolves') {
          target.state = 'resolved';
        } else {
          target.state = 'superseded';
        }
        target.resolvedBy = replyFinding.id;
      }
    }
    if (proposal.kind === 'related') continue;
    findings.push(replyFinding);
  }

  const unique = new Map<string, Finding>();
  for (const finding of findings) {
    if (!unique.has(finding.id)) unique.set(finding.id, finding);
  }
  const nextFindings = [...unique.values()];
  const nextDocs = [...analysis.docs, doc];
  const questions = buildQuestions(nextFindings);
  const nextAnalysis: Analysis = {
    ...analysis,
    findings: nextFindings,
    questions,
    docs: nextDocs,
  };
  return recomputeWithPlaybook(nextAnalysis, analysis.playbook);
}

export function questionStatuses(
  analysis: Analysis,
): Map<string, 'open' | 'answered' | 'partly-answered'> {
  const statuses = new Map<string, 'open' | 'answered' | 'partly-answered'>();
  for (const question of analysis.questions) {
    const related = question.findingIds
      .map((findingId) => analysis.findings.find((finding) => finding.id === findingId))
      .filter((finding): finding is Finding => finding !== undefined);
    if (related.some((finding) => finding.state === 'resolved')) {
      statuses.set(question.id, 'answered');
    } else if (related.some((finding) =>
      finding.docId.startsWith('reply-') &&
      finding.status === 'unclear',
    )) {
      statuses.set(question.id, 'partly-answered');
    } else {
      statuses.set(question.id, 'open');
    }
  }
  return statuses;
}

export function openQuestions(analysis: Analysis): Analysis['questions'] {
  const statuses = questionStatuses(analysis);
  return analysis.questions.filter((question) => statuses.get(question.id) !== 'answered');
}
