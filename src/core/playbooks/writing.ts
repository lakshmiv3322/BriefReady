import type { PlaybookDefinition } from './types.js';

const writing: PlaybookDefinition = {
  id: 'writing',
  label: 'Writing',
  description: 'Written content with length, voice, research and publishing decisions.',
  signals: [
    { phrase: /\b(?:article|copywriting|script|blog\s+post|content|writing)\b/iu, weight: 3, label: 'written content' },
    { phrase: /\b(?:tone|word\s+count|audience|seo|publish)\b/iu, weight: 1, label: 'writing detail' },
  ],
  decisions: [
    { id: 'word_count', label: 'Word count or length', weight: 9, detector: /\b(?:word|words|length|characters?|articles?|pages?)\b/iu, questionTemplate: 'What exact word count or length range should each piece use?', checklistLabel: 'Confirm with client: Word count or length' },
    { id: 'design_direction', label: 'Tone and voice', weight: 8, detector: /\b(?:tone|voice|formal|friendly|casual)\b/iu, questionTemplate: 'What tone and voice should the writing use?', checklistLabel: 'Confirm with client: Tone and voice' },
    { id: 'audience', label: 'Target audience', weight: 8, detector: /\b(?:audience|readers?|customers?|buyers)\b/iu, questionTemplate: 'Who is the primary audience, and what should they already know?', checklistLabel: 'Confirm with client: Target audience' },
    { id: 'research_sources', label: 'Research and sources', weight: 8, detector: /\b(?:research|sources?|links?|references?|citations?)\b/iu, questionTemplate: 'Who provides research and sources, and may I research independently?', checklistLabel: 'Confirm with client: Research and sources' },
    { id: 'seo_keywords', label: 'SEO keywords', weight: 6, detector: /\b(?:seo|keyword|search)\b/iu, questionTemplate: 'Which keywords or search topics must the writing target?', checklistLabel: 'Confirm with client: SEO keywords' },
    { id: 'publishing_format', label: 'Publishing format', weight: 7, detector: /\b(?:publish|format|newsletter|blog|web|pdf|doc)\b/iu, questionTemplate: 'What final format and publishing channel will be used?', checklistLabel: 'Confirm with client: Publishing format' },
    { id: 'ownership_credit', label: 'Ownership and credit', weight: 6, detector: /\b(?:ownership|credit|byline|copyright)\b/iu, questionTemplate: 'Who owns the final text and how will the author be credited?', checklistLabel: 'Confirm with client: Ownership and credit' },
  ],
};

export default writing;
