import type { PlaybookDefinition } from './types.js';

const branding: PlaybookDefinition = {
  id: 'branding',
  label: 'Branding',
  description: 'A logo or identity package with concepts, formats and usage rights.',
  signals: [
    { phrase: /\b(?:brand\s+identity|logo|branding)\b/iu, weight: 3, label: 'brand identity' },
    { phrase: /\b(?:brand\s+guide|color|colour|typography|concept)\b/iu, weight: 1, label: 'brand detail' },
  ],
  decisions: [
    { id: 'concept_count', label: 'Number of logo concepts', weight: 9, detector: /\b(?:concept|option|variation)\b/iu, questionTemplate: 'How many distinct logo concepts should be presented?', checklistLabel: 'Confirm with client: Logo concept count' },
    { id: 'file_formats', label: 'Deliverable file formats', weight: 9, detector: /\b(?:svg|eps|png|pdf|jpg|ai|formats?)\b/iu, questionTemplate: 'Which final file formats and color modes are required?', checklistLabel: 'Confirm with client: File formats' },
    { id: 'usage_rights', label: 'Ownership and usage rights', weight: 9, detector: /\b(?:rights?|ownership|commercial|usage)\b/iu, questionTemplate: 'What usage rights and ownership should be transferred?', checklistLabel: 'Confirm with client: Usage rights' },
    { id: 'brand_guidelines', label: 'Brand guidelines document', weight: 7, detector: /\b(?:guideline|brand\s+book|style\s+guide)\b/iu, questionTemplate: 'Should the package include a brand guidelines document?', checklistLabel: 'Confirm with client: Brand guidelines' },
    { id: 'naming_tagline', label: 'Naming or tagline scope', weight: 6, detector: /\b(?:name|tagline|slogan)\b/iu, questionTemplate: 'Does the scope include naming or tagline work, or only identity design?', checklistLabel: 'Confirm with client: Naming and tagline' },
    { id: 'inspiration', label: 'Inspiration and competitors', weight: 6, detector: /\b(?:inspiration|reference|competitor|example)\b/iu, questionTemplate: 'Which references and competitors should guide the direction?', checklistLabel: 'Confirm with client: Inspiration and competitors' },
  ],
};

export default branding;
