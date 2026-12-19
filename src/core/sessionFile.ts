import { z } from 'zod';
import type { Analysis, PlaybookSelection } from './types.js';

const evidenceSchema = z.object({
  docId: z.string(),
  quote: z.string(),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
  findingId: z.string(),
});

const findingSchema = z.object({
  id: z.string(),
  status: z.enum(['confirmed', 'unclear', 'missing']),
  category: z.enum(['project', 'deliverable', 'feature', 'constraint', 'date', 'budget', 'responsibility', 'audience', 'style', 'scope', 'other']),
  decision: z.string().nullable(),
  label: z.string(),
  quote: z.string().nullable(),
  start: z.number().int().nullable(),
  end: z.number().int().nullable(),
  reason: z.string(),
  question: z.string().nullable(),
  source: z.enum(['rule', 'model', 'user']),
  docId: z.string(),
  state: z.enum(['active', 'resolved', 'superseded', 'dismissed']),
  supersedes: z.string().optional(),
  resolvedBy: z.string().optional(),
});

const sourceDocSchema = z.object({
  id: z.string(),
  kind: z.enum(['request', 'reply']),
  label: z.string(),
  text: z.string().max(8000),
});

const scopeRiskSchema = z.object({
  id: z.string(),
  quote: z.string(),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
  reason: z.string(),
  question: z.string(),
});

const questionSchema = z.object({
  id: z.string(),
  text: z.string(),
  priority: z.enum(['ask-first', 'important', 'nice-to-know']),
  score: z.number(),
  decision: z.string().nullable(),
  findingIds: z.array(z.string()),
});

export const BriefReadySessionSchema = z.object({
  version: z.literal(1),
  text: z.string().max(8000),
  analysis: z.object({
    text: z.string().max(8000),
    projectType: z.enum(['website', 'landing_page', 'web_app', 'mobile_app', 'ecommerce', 'logo_branding', 'graphic_design', 'video', 'writing', 'dashboard', 'other']).nullable(),
    findings: z.array(findingSchema),
    questions: z.array(questionSchema),
    scopeRisks: z.array(scopeRiskSchema),
    mode: z.enum(['rules', 'rules+ai']),
    isProjectRequest: z.boolean(),
    docs: z.array(sourceDocSchema),
    playbook: z.object({
      id: z.enum(['general', 'website', 'ecommerce', 'mobile_app', 'branding', 'video', 'writing', 'dashboard']),
      origin: z.enum(['auto', 'manual']),
      triggers: z.array(evidenceSchema),
      confidence: z.enum(['high', 'medium', 'low', 'none']),
    }),
  }).passthrough(),
  playbook: z.object({
    id: z.enum(['general', 'website', 'ecommerce', 'mobile_app', 'branding', 'video', 'writing', 'dashboard']),
  }).passthrough(),
  briefEdits: z.record(z.string(), z.unknown()).optional(),
  kickoffStatuses: z.record(z.string(), z.enum(['not-asked', 'waiting', 'answered', 'approved'])).optional(),
}).strict();

export type BriefReadySession = z.infer<typeof BriefReadySessionSchema>;

export function downloadBriefReadySession(text: string, analysis: Analysis, playbook: PlaybookSelection): void {
  const payload = BriefReadySessionSchema.parse({
    version: 1,
    text,
    analysis,
    playbook: { id: playbook.id },
  });
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'briefready-session.briefready.json';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function parseBriefReadySession(contents: string): BriefReadySession {
  if (contents.length > 2_000_000) throw new Error('The selected file is too large.');
  let decoded: unknown;
  try {
    decoded = JSON.parse(contents);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  const result = BriefReadySessionSchema.safeParse(decoded);
  if (!result.success) throw new Error('This file is not a valid BriefReady session.');
  if (result.data.analysis.docs.some((doc) =>
    doc.kind === 'reply' && doc.text.length > 8000,
  )) throw new Error('One of the reply documents is too long.');
  for (const finding of result.data.analysis.findings) {
    if (finding.quote && finding.start !== null && finding.end !== null) {
      const doc = result.data.analysis.docs.find((candidate) => candidate.id === finding.docId);
      if (!doc || doc.text.slice(finding.start, finding.end) !== finding.quote) {
        throw new Error('This file contains invalid source quote offsets.');
      }
    }
  }
  return result.data;
}
