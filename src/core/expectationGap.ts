import type { Finding } from './types.js';

export interface PossibleReading {
  title: string;
  meaning: string;
  scopeImpact: string;
}

export interface ExpectationGap {
  findingId: string;
  quote: string;
  readings: PossibleReading[];
}

const readingCatalog: ReadonlyArray<{
  terms: readonly string[];
  readings: readonly PossibleReading[];
}> = [
  {
    terms: ['asap', 'a.s.a.p.', 'immediately', 'right away', 'urgent', 'urgently'],
    readings: [
      { title: 'Tomorrow', meaning: 'It means the work is needed by tomorrow.', scopeImpact: 'May require rush capacity and reduced review time.' },
      { title: 'This week', meaning: 'It means an exact date within the next few days.', scopeImpact: 'May limit the feature set or number of revisions.' },
      { title: 'Before a fixed event', meaning: 'It means the work must be ready before a separate event or deadline.', scopeImpact: 'Changes the delivery date but not the feature scope.' },
    ],
  },
  {
    terms: ['soon', 'quickly', 'quick', 'fast', 'before festival season', 'next week', 'next month'],
    readings: [
      { title: 'Short delivery window', meaning: 'It means a delivery in the next few days or weeks.', scopeImpact: 'May require a smaller launch scope.' },
      { title: 'Fixed external date', meaning: 'It refers to an event or date known to the client.', scopeImpact: 'Creates a hard delivery constraint.' },
      { title: 'Relative priority', meaning: 'It means priority, not a specific calendar date.', scopeImpact: 'Could allow ordinary planning with no hard deadline.' },
    ],
  },
  {
    terms: ['modern', 'clean', 'sleek', 'trendy', 'stylish', 'fresh'],
    readings: [
      { title: 'Minimal and spacious', meaning: 'A restrained layout with simple typography and strong spacing.', scopeImpact: 'May require fewer visual sections and animations.' },
      { title: 'Bold and animated', meaning: 'A high-energy visual style with motion and strong contrast.', scopeImpact: 'Could add animation and custom design work.' },
      { title: 'Editorial', meaning: 'Large imagery and a magazine-like content hierarchy.', scopeImpact: 'May change the page structure and image requirements.' },
    ],
  },
  {
    terms: ['simple', 'simple and clean', 'minimal', 'minimalist', 'basic'],
    readings: [
      { title: 'Fewer pages', meaning: 'The project should use a compact set of pages or sections.', scopeImpact: 'Reduces navigation and content scope.' },
      { title: 'Fewer features', meaning: 'The project should include only essential interactions.', scopeImpact: 'May remove secondary integrations or workflows.' },
      { title: 'Plain visual style', meaning: 'The design should avoid elaborate decoration.', scopeImpact: 'Changes visual effort but not functional requirements.' },
    ],
  },
  {
    terms: ['professional', 'premium', 'high quality', 'high-quality', 'polished'],
    readings: [
      { title: 'Business standard', meaning: 'The result should look established and be consistent.', scopeImpact: 'May need a consistent design system and copy review.' },
      { title: 'Luxury presentation', meaning: 'The result should feel distinctive and highly finished.', scopeImpact: 'Could require custom visuals or added quality checks.' },
      { title: 'Accessible and reliable', meaning: 'The work should meet robust usability and technical standards.', scopeImpact: 'May add accessibility, browser, or performance work.' },
    ],
  },
  {
    terms: ['user friendly', 'user-friendly', 'intuitive', 'easy to use'],
    readings: [
      { title: 'Clear for beginners', meaning: 'New users should understand the interface without training.', scopeImpact: 'May require onboarding or guided labels.' },
      { title: 'Fast for frequent users', meaning: 'Experienced users should complete tasks with few steps.', scopeImpact: 'May require shortcuts or workflow optimisation.' },
      { title: 'Accessible across devices', meaning: 'The experience should remain usable on phones and desktop.', scopeImpact: 'Adds responsive and accessibility testing.' },
    ],
  },
  {
    terms: ['scalable', 'robust', 'secure', 'advanced', 'complete'],
    readings: [
      { title: 'More users', meaning: 'The system should handle growth in traffic or accounts.', scopeImpact: 'May require infrastructure or performance work.' },
      { title: 'More features', meaning: 'The platform should support an expanding feature set.', scopeImpact: 'May require modular architecture.' },
      { title: 'Stronger reliability', meaning: 'The system should withstand failures and protect data.', scopeImpact: 'May require backup, monitoring, or security checks.' },
    ],
  },
  {
    terms: ['flexible', 'negotiable', 'reasonable', 'affordable', 'low budget', 'small budget', 'tight budget'],
    readings: [
      { title: 'A fixed range', meaning: 'The client has a range they have not yet shared.', scopeImpact: 'May change which features fit the budget.' },
      { title: 'Open pricing', meaning: 'The client is willing to discuss scope and cost together.', scopeImpact: 'Requires estimates tied to separate options.' },
      { title: 'No clear limit', meaning: 'The client has not decided how much the project can cost.', scopeImpact: 'Creates uncertainty around hours and scope.' },
    ],
  },
  {
    terms: ['later', 'eventually', 'when ready', 'at some point', 'sometime'],
    readings: [
      { title: 'After the first draft', meaning: 'The missing material will arrive after drafting starts.', scopeImpact: 'May delay content integration.' },
      { title: 'Before launch', meaning: 'The material is needed before the final handoff.', scopeImpact: 'Creates a content-review deadline.' },
      { title: 'No firm stage', meaning: 'The timing has not been decided yet.', scopeImpact: 'Leaves a dependency without a delivery date.' },
    ],
  },
  {
    terms: ['some', 'a few', 'several', 'many', 'a couple', 'a lot of', 'multiple', 'enough'],
    readings: [
      { title: 'A small number', meaning: 'The count is likely limited but unspecified.', scopeImpact: 'Could change page or item production effort.' },
      { title: 'A large number', meaning: 'The count is high or substantial.', scopeImpact: 'Could add design, content, or data work.' },
      { title: 'A flexible number', meaning: 'The client has not decided on an exact count.', scopeImpact: 'Prevents a reliable estimate until confirmed.' },
    ],
  },
  {
    terms: ['like', 'similar to', 'same as', 'inspired by', 'something like'],
    readings: [
      { title: 'Visual resemblance', meaning: 'The reference mainly defines look and feel.', scopeImpact: 'May require a design comparison.' },
      { title: 'Feature resemblance', meaning: 'The reference mainly defines a workflow or capability.', scopeImpact: 'Could expand the feature list.' },
      { title: 'Audience resemblance', meaning: 'The reference is about who uses the product.', scopeImpact: 'May change content and usability decisions.' },
    ],
  },
  {
    terms: ['whatever', 'up to you', 'you decide', 'as needed', 'maybe', 'probably', 'might'],
    readings: [
      { title: 'Full discretion', meaning: 'The freelancer may choose the detail.', scopeImpact: 'Creates a responsibility shift to the builder.' },
      { title: 'Client preference is optional', meaning: 'The detail is welcome but not required.', scopeImpact: 'May reduce scope if not confirmed.' },
      { title: 'Decision was deferred', meaning: 'The client has not made a final choice.', scopeImpact: 'Keeps the detail unresolved for planning.' },
    ],
  },
];

const phraseTerms = [
  'before festival season',
  'before the season',
  'simple and clean',
  'high quality',
  'high-quality',
  'user friendly',
  'user-friendly',
  'low budget',
  'small budget',
  'tight budget',
  'at some point',
  'a lot of',
  'and so on',
  'inspired by',
  'similar to',
  'same as',
  'something like',
];

export function getExpectationGaps(findings: Finding[]): ExpectationGap[] {
  const gaps: ExpectationGap[] = [];

  for (const finding of findings) {
    if (finding.status !== 'unclear' || finding.state !== 'active' || finding.quote === null) continue;
    const quote = finding.quote.trim();
    const normalised = quote.toLowerCase().replace(/[.\u2010-\u2015]/gu, (character) =>
      character === '.' ? '.' : '-',
    );
    const hasWord = (text: string, term: string): boolean => {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/gu, '\\s+');
      return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'iu').test(text);
    };
    const key = phraseTerms.find((term) => hasWord(normalised, term))
      ?? normalised;
    const catalogEntry = readingCatalog.find((entry) =>
      entry.terms.some((term) => {
        if (phraseTerms.includes(term)) return key === term || normalised === term;
        return normalised === term ||
          hasWord(normalised.replace(/\s+/gu, ' '), term);
      }),
    );
    if (!catalogEntry) continue;
    gaps.push({
      findingId: finding.id,
      quote,
      readings: catalogEntry.readings.map((reading) => ({ ...reading })),
    });
  }

  return gaps.filter((gap, index, current) =>
    current.findIndex((candidate) =>
      candidate.quote.toLowerCase() === gap.quote.toLowerCase(),
    ) === index,
  );
}
