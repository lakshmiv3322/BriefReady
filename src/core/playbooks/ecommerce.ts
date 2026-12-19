import type { PlaybookDefinition } from './types.js';

const ecommerce: PlaybookDefinition = {
  id: 'ecommerce',
  label: 'E-commerce',
  description: 'An online store with catalogue, payments, fulfilment and policies.',
  signals: [
    { phrase: /\b(?:online\s+store|e-?commerce|marketplace)\b/iu, weight: 3, label: 'online store' },
    { phrase: /\b(?:checkout|shopping\s+cart|cart|payment\s+gateway|shipping)\b/iu, weight: 2, label: 'store operation' },
  ],
  decisions: [
    { id: 'catalogue', label: 'Product count and catalogue source', weight: 10, detector: /\b(?:products?|catalog(?:ue|log)|inventory)\b/iu, questionTemplate: 'How many products are in scope, and who provides the catalogue data?', checklistLabel: 'Confirm with client: Catalogue and product count' },
    { id: 'payment_gateway', label: 'Payment gateway', weight: 10, detector: /\b(?:stripe|razorpay|paypal|upi|payment|checkout)\b/iu, questionTemplate: 'Which payment provider should be used and which methods must it support?', checklistLabel: 'Confirm with client: Payment gateway' },
    { id: 'shipping', label: 'Shipping areas and charges', weight: 9, detector: /\b(?:shipping|delivery|cod|courier)\b/iu, questionTemplate: 'Which regions do you ship to, and how are delivery charges calculated?', checklistLabel: 'Confirm with client: Shipping areas and charges' },
    { id: 'tax_invoicing', label: 'Taxes and GST invoicing', weight: 8, detector: /\b(?:gst|tax|invoice|vat)\b/iu, questionTemplate: 'What tax and invoice details must appear on orders?', checklistLabel: 'Confirm with client: Taxes and invoicing' },
    { id: 'returns_policy', label: 'Returns policy', weight: 8, detector: /\b(?:return|refund|exchange|replacement)\b/iu, questionTemplate: 'What is the exact return, refund or exchange policy customers should see?', checklistLabel: 'Confirm with client: Returns policy' },
    { id: 'order_notifications', label: 'Order notifications', weight: 6, detector: /\b(?:order\s+email|notification|sms|whats app)\b/iu, questionTemplate: 'Which order notifications should go to customers and staff?', checklistLabel: 'Confirm with client: Order notifications' },
    { id: 'inventory_management', label: 'Inventory management', weight: 7, detector: /\b(?:inventory|stock)\b/iu, questionTemplate: 'How should inventory be tracked and updated?', checklistLabel: 'Confirm with client: Inventory management' },
  ],
};

export default ecommerce;
