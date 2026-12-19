import type { PlaybookDefinition } from './types.js';

const website: PlaybookDefinition = {
  id: 'website',
  label: 'Website',
  description: 'A website with pages, content, SEO and launch support decisions.',
  signals: [
    { phrase: /\b(?:portfolio\s+)?website\b/iu, weight: 3, label: 'website' },
    { phrase: /\blanding\s+page\b/iu, weight: 3, label: 'landing page' },
    { phrase: /\b(?:sitemap|contact\s+form|pages?|seo)\b/iu, weight: 1, label: 'website detail' },
  ],
  decisions: [
    { id: 'page_sitemap', label: 'Page list or sitemap', weight: 10, detector: /\b(?:home|about|contact|services|sitemap|pages?)\b/iu, questionTemplate: 'Which pages should the site include, and should I provide a sitemap?', checklistLabel: 'Confirm with client: Page list or sitemap' },
    { id: 'cms_editing', label: 'Later content editing', weight: 7, detector: /\b(?:cms|wordpress|content\s+management|edit\s+later)\b/iu, questionTemplate: 'Who will edit website content later, and do they need a CMS?', checklistLabel: 'Confirm with client: Who edits content later' },
    { id: 'lead_handling', label: 'Contact and lead handling', weight: 7, detector: /\b(?:contact|lead|booking|signup|email)\b/iu, questionTemplate: 'Where should contact or booking submissions go, and who responds?', checklistLabel: 'Confirm with client: Contact and lead handling' },
    { id: 'seo_basics', label: 'SEO basics', weight: 5, detector: /\b(?:seo|search|indexing|keywords)\b/iu, questionTemplate: 'Do you need basic SEO, and should I set titles, descriptions and sitemap indexing?', checklistLabel: 'Confirm with client: SEO basics' },
    { id: 'content_migration', label: 'Existing content migration', weight: 5, detector: /\b(?:migration|migrate|existing\s+content|old\s+website)\b/iu, questionTemplate: 'Which existing pages or content need to be moved to the new site?', checklistLabel: 'Confirm with client: Content migration' },
    { id: 'analytics', label: 'Analytics', weight: 5, detector: /\b(?:analytics|tracking|google\s+analytics)\b/iu, questionTemplate: 'Which analytics or tracking setup should be included?', checklistLabel: 'Confirm with client: Analytics setup' },
  ],
};

export default website;
