import type { PlaybookDefinition } from './types.js';

const mobileApp: PlaybookDefinition = {
  id: 'mobile_app',
  label: 'Mobile app',
  description: 'A native or cross-platform app with accounts, backend and publishing decisions.',
  signals: [
    { phrase: /\b(?:mobile\s+app|i(?:os|android)\s+app)\b/iu, weight: 3, label: 'mobile app' },
    { phrase: /\b(?:flutter|android|ios|push\s+notifications)\b/iu, weight: 2, label: 'mobile platform' },
  ],
  decisions: [
    { id: 'platforms', label: 'iOS, Android or both', weight: 10, detector: /\b(?:ios|android|both|flutter)\b/iu, questionTemplate: 'Which platforms are in scope: iOS, Android or both?', checklistLabel: 'Confirm with client: App platforms' },
    { id: 'accounts_login', label: 'Accounts and login', weight: 9, detector: /\b(?:login|sign\s*in|account|auth)\b/iu, questionTemplate: 'Do users need accounts, and which sign-in methods should be supported?', checklistLabel: 'Confirm with client: Accounts and login' },
    { id: 'backend_api', label: 'Backend and API', weight: 8, detector: /\b(?:backend|api|database|server)\b/iu, questionTemplate: 'Should I build or connect the backend and API, and what endpoints are known?', checklistLabel: 'Confirm with client: Backend and API' },
    { id: 'push_notifications', label: 'Push notifications', weight: 7, detector: /\b(?:push|notification)\b/iu, questionTemplate: 'Which events should trigger push notifications?', checklistLabel: 'Confirm with client: Push notifications' },
    { id: 'store_accounts', label: 'Store publishing accounts', weight: 7, detector: /\b(?:app\s+store|play\s+store|publishing)\b/iu, questionTemplate: 'Who owns the App Store and Play Store accounts for publishing?', checklistLabel: 'Confirm with client: Store publishing accounts' },
    { id: 'offline_needs', label: 'Offline behavior', weight: 6, detector: /\b(?:offline|without\s+internet)\b/iu, questionTemplate: 'What must remain available offline, and how should sync work?', checklistLabel: 'Confirm with client: Offline behavior' },
    { id: 'analytics', label: 'App analytics', weight: 5, detector: /\b(?:analytics|tracking)\b/iu, questionTemplate: 'Which app events and analytics should be tracked?', checklistLabel: 'Confirm with client: App analytics' },
  ],
};

export default mobileApp;
