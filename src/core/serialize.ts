import type { Brief } from './brief.js';
import type { ChecklistItem } from './brief.js';
import type { Question } from './types.js';

export function briefToMarkdown(
  brief: Brief,
  opts: { includeQuotes: boolean },
): string {
  const lines: string[] = ['# Project brief', ''];
  for (const section of brief.sections) {
    lines.push(`## ${section.title}`);
    for (const item of section.items) {
      if (!item.text.trim()) continue;
      lines.push(`- ${item.text}`);
      if (opts.includeQuotes && item.evidence[0]) {
        const source = item.evidence[0].docId === 'request'
          ? 'Request'
          : item.evidence[0].docId.replace('reply-', 'Reply ');
        lines.push(`  - Source: ${source}: "${item.evidence[0].quote}"`);
      }
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd() + '\n';
}

export function briefToPlainText(
  brief: Brief,
  opts: { includeQuotes: boolean },
): string {
  const lines: string[] = ['Project brief', ''];
  for (const section of brief.sections) {
    lines.push(section.title);
    for (const item of section.items) {
      if (!item.text.trim()) continue;
      lines.push(`- ${item.text}`);
      if (opts.includeQuotes && item.evidence[0]) {
        const source = item.evidence[0].docId === 'request'
          ? 'Request'
          : item.evidence[0].docId.replace('reply-', 'Reply ');
        lines.push(`  Source: ${source}: "${item.evidence[0].quote}"`);
      }
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd() + '\n';
}

export function checklistToMarkdown(checklist: ChecklistItem[]): string {
  const lines: string[] = ['# Deliverables checklist', ''];
  for (const item of checklist) {
    if (!item.text.trim()) continue;
    lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
  }
  return lines.join('\n').trimEnd() + '\n';
}

export function questionsToText(
  questions: Question[],
  opts: { numbered: true; includeGreeting: boolean },
): string {
  const lines: string[] = [];
  if (opts.includeGreeting) {
    lines.push('Hi, before I start, a few quick questions so we are aligned:');
  }
  questions.forEach((question, index) => {
    if (!question.text.trim()) return;
    lines.push(opts.numbered ? `${index + 1}. ${question.text}` : question.text);
  });
  if (opts.includeGreeting) {
    lines.push('', 'Thanks!');
  }
  return lines.join('\n').trimEnd() + '\n';
}
