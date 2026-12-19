import { validateFinding } from './quotes.js';
import type { Category, DecisionId, Finding, ProjectType } from './types.js';

const projectPatterns: Array<{ pattern: RegExp; type: ProjectType; label: string }> = [
  { pattern: /\b(?:landing\s+page)\b/iu, type: 'landing_page', label: 'Landing page' },
  { pattern: /\b(?:mobile\s+app|i(?:os|android)\s+app)\b/iu, type: 'mobile_app', label: 'Mobile app' },
  { pattern: /\b(?:company\s+site|portfolio\s+website)\b/iu, type: 'website', label: 'Website' },
  { pattern: /\b(?:web\s+app|portal|saas|platform)\b/iu, type: 'web_app', label: 'Web app' },
  { pattern: /\b(?:online\s+store|e-?commerce|shop|marketplace)\b/iu, type: 'ecommerce', label: 'Online store' },
  { pattern: /\b(?:website|company\s+site)\b/iu, type: 'website', label: 'Website' },
  { pattern: /\b(?:brand\s+identity|logo|branding)\b/iu, type: 'logo_branding', label: 'Brand identity' },
  { pattern: /\b(?:poster|flyer|banner|social\s+media\s+graphics)\b/iu, type: 'graphic_design', label: 'Graphic design' },
  { pattern: /\b(?:video|reel|animation)\b/iu, type: 'video', label: 'Video' },
  { pattern: /\b(?:article|copywriting|script|blog\s+post)\b/iu, type: 'writing', label: 'Written content' },
  { pattern: /\b(?:blog)\b/iu, type: 'writing', label: 'Written content' },
  { pattern: /\b(?:content)\b/iu, type: 'writing', label: 'Written content' },
  { pattern: /\b(?:dashboard|analytics\s+report|report)\b/iu, type: 'dashboard', label: 'Dashboard' },
  { pattern: /\b(?:chatbot|API)\b/iu, type: 'web_app', label: 'Web app' },
  { pattern: /\b(?:presentation|slide\s+deck)\b/iu, type: 'graphic_design', label: 'Presentation' },
  { pattern: /\bapp\b/iu, type: 'mobile_app', label: 'App' },
];

const featurePatterns: Array<{ pattern: RegExp; label: string; decision: DecisionId | null }> = [
  { pattern: /\bonline\s+ordering\b/iu, label: 'Online ordering', decision: 'core_features' },
  { pattern: /\b(?:order\s+online)\b/iu, label: 'Online ordering', decision: 'core_features' },
  { pattern: /\b(?:payment\s+button|payment\s+gateway|pay\s+online|payments?)\b/iu, label: 'Payments', decision: 'core_features' },
  { pattern: /\b(?:checkout)\b/iu, label: 'Checkout', decision: 'core_features' },
  { pattern: /\b(?:shopping\s+cart|cart)\b/iu, label: 'Shopping cart', decision: 'core_features' },
  { pattern: /\b(?:log\s*in|sign\s+in|accounts?|user\s+accounts?)\b/iu, label: 'User accounts', decision: 'core_features' },
  { pattern: /\b(?:signup\s+form|sign\s+up|registration)\b/iu, label: 'Signup form', decision: 'core_features' },
  { pattern: /\b(?:booking|appointments?|reservations?|online\s+booking)\b/iu, label: 'Booking', decision: 'core_features' },
  { pattern: /\b(?:contact\s+form)\b/iu, label: 'Contact form', decision: 'core_features' },
  { pattern: /\b(?:newsletter)\b/iu, label: 'Newsletter', decision: 'core_features' },
  { pattern: /\b(?:search)\b/iu, label: 'Search', decision: 'core_features' },
  { pattern: /\b(?:admin\s+panel|CMS|dashboard\s+for\s+admins)\b/iu, label: 'Admin panel', decision: 'core_features' },
  { pattern: /\b(?:blog)\b/iu, label: 'Blog', decision: 'core_features' },
  { pattern: /\b(?:multilingual|multiple\s+languages)\b/iu, label: 'Multilingual', decision: 'core_features' },
  { pattern: /\b(?:analytics)\b/iu, label: 'Analytics', decision: 'core_features' },
  { pattern: /\b(?:live\s+chat|chatbot)\b/iu, label: 'Live chat', decision: 'core_features' },
  { pattern: /\b(?:reviews?|testimonials?)\b/iu, label: 'Reviews', decision: 'core_features' },
  { pattern: /\b(?:WhatsApp\s+button)\b/iu, label: 'WhatsApp button', decision: 'core_features' },
  { pattern: /\b(?:maps?|location)\b/iu, label: 'Map', decision: 'core_features' },
  { pattern: /\b(?:social\s+media\s+links?|social\s+links?)\b/iu, label: 'Social links', decision: 'core_features' },
  { pattern: /\b(?:SEO)\b/iu, label: 'SEO', decision: 'core_features' },
  { pattern: /\bnotifications?\b/iu, label: 'Notifications', decision: 'core_features' },
  { pattern: /\bfile\s+upload\b/iu, label: 'File upload', decision: 'core_features' },
  { pattern: /\be-?mail\s+integration\b/iu, label: 'E-mail integration', decision: 'core_features' },
  { pattern: /\breports?\s*(?:\/|and)?\s*exports?\b/iu, label: 'Reports and export', decision: 'core_features' },
  { pattern: /\bdark\s+mode\b/iu, label: 'Dark mode', decision: 'core_features' },
  { pattern: /\bdelivery\s+tracking\b/iu, label: 'Delivery tracking', decision: 'core_features' },
  { pattern: /\b(?:coupons?|discounts?)\b/iu, label: 'Coupons or discounts', decision: 'core_features' },
  { pattern: /\binventory\b/iu, label: 'Inventory', decision: 'core_features' },
];

const explicitGalleryPatterns: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(?:photo\s+gallery|image\s+gallery)\b/iu, label: 'Photo gallery' },
  { pattern: /\bportfolio\s+section\b/iu, label: 'Portfolio section' },
  { pattern: /\bportfolio\s+page\b/iu, label: 'Portfolio page' },
  { pattern: /\bshowcase\s+of\s+(?:my|our|the)\s+work\b/iu, label: 'Showcase of work' },
];

function isNegated(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 64), index).toLowerCase();
  return /\b(?:no|not|without)\b\s*$/.test(before) ||
    /\b(?:don't|dont|doesn't|doesnt|do\s+not|does\s+not)\s+(?:need|want|include)\b/.test(before);
}

function isQuestionSentence(text: string, index: number): boolean {
  const start = text.lastIndexOf('\n', index);
  const lineStart = start >= 0 ? start + 1 : 0;
  const periodStart = text.lastIndexOf('.', index);
  const sentenceStart = periodStart >= lineStart ? periodStart + 1 : lineStart;
  const newlineEnd = text.indexOf('\n', index);
  const periodEnd = text.indexOf('.', index);
  const questionEnd = text.indexOf('?', index);
  const possibleEnds = [newlineEnd, periodEnd, questionEnd].filter((end) => end >= 0);
  const sentenceEnd = possibleEnds.length > 0 ? Math.min(...possibleEnds) : text.length;
  return text.slice(sentenceStart, sentenceEnd + 1).includes('?');
}

function createFinding(
  text: string,
  start: number,
  end: number,
  label: string,
  category: Category,
  decision: DecisionId | null,
  reason: string,
  id: string,
): Finding | null {
  const quote = text.slice(start, end);
  const finding: Finding = {
    id,
    status: 'confirmed',
    category,
    decision,
    label,
    quote,
    start,
    end,
    reason,
    question: null,
    source: 'rule',
    docId: 'request',
    state: 'active',
  };
  return validateFinding(text, finding) === null ? finding : null;
}

export function extractConfirmed(text: string): { projectType: ProjectType | null; findings: Finding[] } {
  const findings: Finding[] = [];
  let projectType: ProjectType | null = null;
  for (const candidate of projectPatterns) {
    if (candidate.type === 'logo_branding' && /\b(?:website|landing\s+page|app|shop)\b/iu.test(text)) continue;
    const matchIndex = text.search(candidate.pattern);
    if (matchIndex < 0) continue;
    if (isQuestionSentence(text, matchIndex)) continue;
    const matchLength = text.slice(matchIndex).match(candidate.pattern)?.[0].length ?? candidate.label.length;
    const sentenceIndex = text.lastIndexOf('\n', matchIndex);
    const sentenceStart = sentenceIndex >= 0 ? sentenceIndex + 1 : 0;
    const prior = text.slice(sentenceStart, matchIndex).toLowerCase();
    if (/don't|dont|doesn't|doesnt|no\b|\bnot\b/.test(prior)) continue;

    projectType = candidate.type;
    let quoteStart = matchIndex;
    let quoteEnd = matchIndex + matchLength;
    const isPortfolioWebsite = candidate.type === 'website' &&
      /\bportfolio\s+website\b/iu.test(text.slice(matchIndex, matchIndex + matchLength));
    if (candidate.type !== 'logo_branding' && candidate.type !== 'graphic_design' && !isPortfolioWebsite) {
      const prefix = text.slice(Math.max(sentenceStart, matchIndex - 18), matchIndex);
      const prefixMatch = prefix.match(/(?:\b(?:need|want|build|create|design|make)\s+(?:an?|a|the)?\s*)$/iu);
      if (prefixMatch) {
        quoteStart = matchIndex - prefixMatch[0].length;
      }
    }

    if (candidate.type === 'website' && !isPortfolioWebsite) {
      const subjectStart = text.toLowerCase().indexOf(' for ', matchIndex);
      const subjectWith = text.toLowerCase().indexOf(' with ', matchIndex);
      if (subjectStart >= 0 && (subjectWith < 0 || subjectStart < subjectWith)) {
        const subjectEnd = subjectWith >= 0 ? subjectWith : text.search(/[,.!?]/u);
        if (subjectEnd > subjectStart) {
          quoteEnd = subjectEnd;
        }
        quoteStart = matchIndex;
      }
      if (/landing\s+page/iu.test(text)) projectType = 'landing_page';
    }

    const phrase = text.slice(quoteStart, quoteEnd).trim();
    const hasDeliverableNoun = /\b(?:website|landing\s+page|app|store|shop|dashboard|video|article|content|copywriting|script|blog(?:\s+post)?|company\s+site|brand\s+identity|logo|branding|poster|flyer|banner|social\s+media\s+graphics|presentation|slide\s+deck|e-?commerce|marketplace|platform|portal|saas)\b/iu.test(phrase);
    if (!hasDeliverableNoun) continue;
    const found = createFinding(
      text,
      quoteStart,
      quoteStart + phrase.length,
      candidate.label,
      'project',
      null,
      'The request explicitly names this deliverable.',
      `rule-confirmed-project-${projectType}`,
    );
    if (found) findings.push(found);
    break;
  }

  if (projectType === null) {
    const portfolioMatch = /\bportfolio\b/iu.exec(text);
    if (
      portfolioMatch?.index !== undefined &&
      /\b(?:build|create|make|design|develop|need|want|looking for)\b[^.!?\n]{0,40}\bportfolio\b/iu.test(text) &&
      !isQuestionSentence(text, portfolioMatch.index)
    ) {
      const start = portfolioMatch.index;
      const finding: Finding = {
        id: `rule-unclear-portfolio-${start}`,
        status: 'unclear',
        category: 'project',
        decision: 'other',
        label: 'Portfolio format',
        quote: portfolioMatch[0],
        start,
        end: start + portfolioMatch[0].length,
        reason: '“Portfolio” does not specify whether the deliverable is a website or another format.',
        question: 'Should this portfolio be a website, a PDF, or another format?',
        source: 'rule',
        docId: 'request',
        state: 'active',
      };
      if (validateFinding(text, finding) === null) findings.push(finding);
    }
  }

  for (const feature of featurePatterns) {
    const pattern = new RegExp(feature.pattern.source, `${feature.pattern.flags}g`);
    let match = pattern.exec(text);
    while (match !== null) {
      const matchIndex = match.index;
      const matchLength = match[0].length;
      if (!isQuestionSentence(text, matchIndex)) {
        if (isNegated(text, matchIndex)) {
          const before = text.slice(Math.max(0, matchIndex - 32), matchIndex);
          const negation = before.match(/(?:\bno\b|\bnot\b|\bwithout\b|\b(?:don't|dont|doesn't|doesnt|do\s+not|does\s+not)\s+(?:need|want))\s*$/iu);
          if (negation) {
            const decision = /\bpayments?\b/iu.test(feature.label) ? 'payments' : feature.decision;
            const start = matchIndex - negation[0].length;
            const found = createFinding(
              text,
              start,
              matchIndex + matchLength,
              `No ${feature.label.toLowerCase()}`,
              'constraint',
              decision,
              'The request explicitly rules this out.',
              `rule-confirmed-excluded-${matchIndex}`,
            );
            if (found) findings.push(found);
          }
        } else {
          const found = createFinding(
            text,
            matchIndex,
            matchIndex + matchLength,
            feature.label,
            'feature',
            feature.decision,
            'The request explicitly includes this feature.',
            `rule-confirmed-feature-${matchIndex}-${feature.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          );
          if (found) findings.push(found);
        }
      }
      if (match[0].length === 0) pattern.lastIndex += 1;
      match = pattern.exec(text);
    }
  }

  for (const gallery of explicitGalleryPatterns) {
    const match = gallery.pattern.exec(text);
    if (!match?.index && match?.index !== 0) continue;
    if (isQuestionSentence(text, match.index) || isNegated(text, match.index)) continue;
    const start = match.index;
    const quote = match[0];
    const found = createFinding(
      text,
      start,
      start + quote.length,
      gallery.label,
      'feature',
      'core_features',
      'The request explicitly asks for this gallery or showcase feature.',
      `rule-confirmed-gallery-${start}`,
    );
    if (found) findings.push(found);
  }

  const portfolioSectionMatch = /\b(?:add|include|build|create|need|want|feature)\b[^.!?\n]{0,30}\bportfolio\s+(?:section|page)\b/iu.exec(text);
  if (portfolioSectionMatch?.index !== undefined) {
    const quoteMatch = /\bportfolio\s+(?:section|page)\b/iu.exec(portfolioSectionMatch[0]);
    if (quoteMatch?.index !== undefined) {
      const start = portfolioSectionMatch.index + quoteMatch.index;
      const quote = quoteMatch[0];
      const label = /^portfolio\s+page$/iu.test(quote) ? 'Portfolio page' : 'Portfolio section';
      const found = createFinding(
        text,
        start,
        start + quote.length,
        label,
        'feature',
        'core_features',
        'The request explicitly asks for a portfolio feature.',
        `rule-confirmed-gallery-${start}`,
      );
      if (found) findings.push(found);
    }
  }

  const quantityPatterns: Array<{ pattern: RegExp; label: string; category: Category; decision: DecisionId }> = [
    { pattern: /\b(?:\d{1,6}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)(?:\s+(?:[\p{L}]+)){0,2}[-\s]+(?:pages?|screens?)\b/iu, label: '', category: 'scope', decision: 'scope_pages' },
    { pattern: /\b(?:\d{1,6}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\s+(?:[\p{L}]+(?:\s+[\p{L}]+){0,1}\s+)?rounds?\s+of\s+revisions?\b/iu, label: 'Revision rounds', category: 'constraint', decision: 'revisions' },
    { pattern: /\b(?:\d{1,6}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)(?:\s+(?:[\p{L}]+)){0,2}\s+(?:products?|videos?|posts?|items?)\b/iu, label: 'Explicit item count', category: 'scope', decision: 'other' },
  ];
  for (const quantity of quantityPatterns) {
    const matchIndex = text.search(quantity.pattern);
    if (matchIndex < 0) continue;
    const quote = text.slice(matchIndex).match(quantity.pattern)?.[0] ?? '';
    const label = quantity.decision === 'scope_pages'
      ? quote
      : quantity.decision === 'revisions'
        ? quote
        : quantity.label;
    const found = createFinding(text, matchIndex, matchIndex + quote.length, label, quantity.category, quantity.decision,
      'The request gives an explicit quantity.', `rule-confirmed-${quantity.decision}-${matchIndex}`);
    if (found) findings.push(found);
  }

  const namedPageMatch = text.match(/\(([^)]*(?:Home|Work|About|Services|Contact|Blog|Dashboard|Gallery)[^)]*)\)/iu);
  if (namedPageMatch?.index !== undefined) {
    const quote = namedPageMatch[1] ?? '';
    const start = namedPageMatch.index + 1;
    const found = createFinding(text, start, start + quote.length, `Named pages: ${quote}`, 'scope', 'scope_pages',
      'The request names the required pages or screens.', `rule-confirmed-pages-${start}`);
    if (found) findings.push(found);
  }

  const namedListMatch = text.match(/\b((?:Home|Work|About|Services|Contact|Blog|Dashboard|Gallery|Pricing|FAQ)(?:\s*(?:,|and|&)\s*(?:Home|Work|About|Services|Contact|Blog|Dashboard|Gallery|Pricing|FAQ))+)\s+(?:pages?|screens?)\b/iu);
  if (namedListMatch?.index !== undefined) {
    const quote = namedListMatch[1] ?? '';
    const start = namedListMatch.index;
    const found = createFinding(text, start, start + quote.length, `Named pages: ${quote}`, 'scope', 'scope_pages',
      'The request names the required pages or screens.', `rule-confirmed-pages-${start}`);
    if (found) findings.push(found);
  }

  const deadlineMatch = text.match(/\b(?:deadline\s+(?:is|of)?|by|before|due|launch(?:ed)?\s+(?:on|by)|live\s+by)\s*([^\n,.!?]{2,40})/iu);
  if (deadlineMatch?.index !== undefined) {
    const month = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
    const dateMatch = deadlineMatch[0].match(new RegExp(`\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+${month}(?:\\s+\\d{4})?|${month}\\s+\\d{1,2}(?:,?\\s+\\d{4})?|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\/\\d{1,2}\\/\\d{4})\\b`, 'iu'));
    if (dateMatch?.index !== undefined) {
      const date = dateMatch[0];
      const numericParts = date.match(/^(\d{1,2})\/(\d{1,2})\/\d{4}$/u);
      const ambiguousNumeric = numericParts !== null &&
        Number(numericParts[1]) <= 12 && Number(numericParts[2]) <= 12;
      if (!ambiguousNumeric) {
        const start = text.indexOf(date, deadlineMatch.index);
        const found = createFinding(text, start, start + date.length, `Deadline: ${date}`, 'date', 'deadline',
          'The request gives an explicit deadline date.', `rule-confirmed-deadline-${start}`);
        if (found) findings.push(found);
      }
    }
  }

  const durationMatch = text.match(/\bwithin\s+\d+\s+(?:days?|weeks?|months?)\b/iu);
  if (durationMatch?.index !== undefined && !isQuestionSentence(text, durationMatch.index)) {
    const found = createFinding(text, durationMatch.index, durationMatch.index + durationMatch[0].length,
      'Delivery duration', 'date', 'deadline', 'The request gives an explicit delivery duration.',
      `rule-confirmed-deadline-duration-${durationMatch.index}`);
    if (found) findings.push(found);
  }

  const amountPattern = /(?:₹|Rs\.?|INR|USD|[$€£])\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakh|lakhs|crore))?/iu;
  const budgetMatch = text.match(
    new RegExp(`(?:\\b(?:budget|cost|fee|price)\\b[^.!?\\n]{0,40}(${amountPattern.source})|(${amountPattern.source})[^.!?\\n]{0,40}\\b(?:budget|cost|fee|price)\\b)`, 'iu'),
  );
  if (budgetMatch?.index !== undefined) {
    const quote = budgetMatch[1] ?? budgetMatch[2] ?? '';
    const start = budgetMatch.index + budgetMatch[0].indexOf(quote);
    const found = createFinding(text, start, start + quote.length, `Budget: ${quote}`,
      'budget', 'budget', 'The request states an explicit amount.', `rule-confirmed-budget-${start}`);
    if (found) findings.push(found);
  }
  else {
    const bareBudgetMatch = /\b(?:budget|cost|fee|price)\b[^.!?\n]{0,40}\b(\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|lakhs|crore))\b/iu.exec(text);
    if (bareBudgetMatch?.index !== undefined) {
      const quote = bareBudgetMatch[1] ?? '';
      const start = bareBudgetMatch.index + bareBudgetMatch[0].indexOf(quote);
      const found = createFinding(text, start, start + quote.length, `Budget: ${quote}`,
        'budget', 'budget', 'The request states an explicit amount.', `rule-confirmed-budget-${start}`);
      if (found) findings.push(found);
    }
  }

  const responsibilityPhrases = [
    /\bI(?:'|’)ll\s+(?:send|provide|supply|share)\b[^.!?\n;]{0,100}/iu,
    /\bI\s+will\s+(?:send|provide|supply|share|write)\b[^.!?\n;]{0,100}/iu,
    /\bwe(?:'|’)ll\s+(?:send|provide|supply|share)\b[^.!?\n;]{0,100}/iu,
    /\bwe\s+will\s+(?:send|provide|supply|share)\b[^.!?\n;]{0,100}/iu,
    /\bclient\s+provides?\b[^.!?\n;]{0,100}/iu,
    /\bcontent\s+will\s+be\s+provided\s+by\s+(?:us|me|the\s+client)\b[^.!?\n;]{0,100}/iu,
    /\b(?:our|my)\s+(?:designer|team|writer|photographer|developer)\s+will\s+(?:send|provide|supply|share|write)\b[^.!?\n;]{0,100}/iu,
    /\b(?:you\s+(?:(?:will|should)\s+)?|builder\s+)(?:write|create|provide)\b[^.!?\n;]{0,100}/iu,
  ];
  for (const responsibility of responsibilityPhrases) {
    const match = text.match(responsibility);
    if (match?.index === undefined) continue;
    const matchIndex = match.index;
    const quote = (match[0].replace(/\s+(?:later|eventually|when\s+ready|at\s+some\s+point|sometime)\s*$/iu, '')).trimEnd();
    if (isQuestionSentence(text, matchIndex)) continue;
    const client = /\b(?:I'll|I’ll|I\s+will|we'll|we’ll|we\s+will|client\s+provides?|content\s+will\s+be\s+provided\s+by\s+(?:us|me|the\s+client)|(?:our|my)\s+(?:designer|team|writer|photographer|developer)\s+will)\b/iu.test(quote);
    const assetsOnly = /\b(?:logo|brand\s+colou?rs?|photos?|images?|assets)\b/iu.test(quote) &&
      !/\b(?:text|copy|content|write)\b/iu.test(quote);
    const decision: DecisionId = assetsOnly ? 'brand_assets' : 'content_owner';
    const found = createFinding(text, matchIndex, matchIndex + quote.length,
      assetsOnly ? 'Client provides brand assets' : client ? 'Client provides content' : 'Builder writes content',
      'responsibility', decision,
      'The request assigns responsibility for content or assets.',
      `rule-confirmed-responsibility-${matchIndex}`);
    if (found) findings.push(found);
  }

  const paymentMethodPattern = /\b(?:Stripe|Razorpay|PayPal|UPI|cash\s+on\s+delivery|credit\s+cards?|debit\s+cards?|(?:bank|payment|pay(?:ing)?\s+(?:by|with))\s+cards?)\b/giu;
  for (const paymentMethodMatch of text.matchAll(paymentMethodPattern)) {
    const start = paymentMethodMatch.index;
    if (isNegated(text, start) || isQuestionSentence(text, start)) continue;
    const found = createFinding(text, start, start + paymentMethodMatch[0].length,
      'Payment method or provider', 'feature', 'payments',
      'The request names a payment method or provider.',
      `rule-confirmed-payment-method-${start}`);
    if (found) findings.push(found);
  }

  const platformPattern = /\b(?:WordPress|Shopify|Wix|Webflow|React\s+Native|React|Figma|Flutter|Android|iOS)\b/giu;
  for (const platformMatch of text.matchAll(platformPattern)) {
    const start = platformMatch.index;
    if (isNegated(text, start) || isQuestionSentence(text, start)) continue;
    const found = createFinding(text, start, start + platformMatch[0].length,
      'Platform or tool', 'constraint', 'platform_tech',
      'The request names an explicit platform or tool.',
      `rule-confirmed-platform-${start}`);
    if (found) findings.push(found);
  }

  const audienceMatch = text.match(/\b(?:for\s+(?:our\s+|my\s+)?)(customers?|students?|kids|children|users?|patients?|dog\s+walkers?|photography\s+business)\b/iu);
  if (audienceMatch?.index !== undefined && !isQuestionSentence(text, audienceMatch.index)) {
    const found = createFinding(text, audienceMatch.index, audienceMatch.index + audienceMatch[0].length,
      'Target audience', 'audience', 'audience',
      'The request identifies an audience.',
      `rule-confirmed-audience-${audienceMatch.index}`);
    if (found) findings.push(found);
  }

  const doneMatch = text.match(/\b(?:done\s+when|approved\s+by|acceptance|sign-off|ready\s+when)[^\n.!?]+/iu);
  if (doneMatch?.index !== undefined && !isQuestionSentence(text, doneMatch.index)) {
    const found = createFinding(text, doneMatch.index, doneMatch.index + doneMatch[0].length,
      'Definition of done', 'scope', 'definition_of_done',
      'The request defines an acceptance condition.',
      `rule-confirmed-done-${doneMatch.index}`);
    if (found) findings.push(found);
  }

  const approverMatch = text.match(/\b(?:I|we|the\s+client|the\s+owner|the\s+team|the\s+manager)\s+(?:will\s+)?(?:approve|sign\s+off)\b|\bapproved\s+by\s+(?:me|us|the\s+client|the\s+owner|the\s+team|the\s+manager)\b/iu);
  const isApproverPartOfAcceptance = approverMatch?.index !== undefined &&
    doneMatch?.index !== undefined &&
    approverMatch.index >= doneMatch.index &&
    approverMatch.index < doneMatch.index + doneMatch[0].length;
  if (approverMatch?.index !== undefined && !isQuestionSentence(text, approverMatch.index) && !isApproverPartOfAcceptance) {
    const found = createFinding(text, approverMatch.index, approverMatch.index + approverMatch[0].length,
      'Approver', 'responsibility', 'approver',
      'The request names who will approve the work.',
      `rule-confirmed-approver-${approverMatch.index}`);
    if (found) findings.push(found);
  }

  const hostingMatch = text.match(/\b(?:domain|hosting|hosted\s+on|host\s+with)\b[^.!?\n]{0,60}/iu);
  if (hostingMatch?.index !== undefined && !isQuestionSentence(text, hostingMatch.index)) {
    const found = createFinding(text, hostingMatch.index, hostingMatch.index + hostingMatch[0].length,
      'Hosting or domain', 'constraint', 'hosting_domain',
      'The request mentions hosting or a domain.',
      `rule-confirmed-hosting-${hostingMatch.index}`);
    if (found) findings.push(found);
  }

  const postLaunchMatch = text.match(/\b(?:maintenance|support\s+after\s+launch|post[-\s]?launch\s+support|handover|hand-off|updates?\s+after\s+launch)\b[^.!?\n]{0,60}/iu);
  if (postLaunchMatch?.index !== undefined && !isQuestionSentence(text, postLaunchMatch.index)) {
    const found = createFinding(text, postLaunchMatch.index, postLaunchMatch.index + postLaunchMatch[0].length,
      'After-launch support', 'constraint', 'post_launch',
      'The request mentions work or support after launch.',
      `rule-confirmed-post-launch-${postLaunchMatch.index}`);
    if (found) findings.push(found);
  }

  const unique = new Map<string, Finding>();
  for (const finding of findings) {
    if (!unique.has(finding.id)) unique.set(finding.id, finding);
  }
  return { projectType, findings: [...unique.values()] };
}
