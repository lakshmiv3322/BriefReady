import type { PlaybookDefinition } from './types.js';

const dashboard: PlaybookDefinition = {
  id: 'dashboard',
  label: 'Dashboard',
  description: 'A dashboard with data sources, metrics, roles and sharing decisions.',
  signals: [
    { phrase: /\b(?:dashboard|analytics\s+report)\b/iu, weight: 3, label: 'dashboard' },
    { phrase: /\b(?:data|metrics?|export|roles?|filters?)\b/iu, weight: 1, label: 'dashboard detail' },
  ],
  decisions: [
    { id: 'data_sources', label: 'Data sources and access', weight: 10, detector: /\b(?:data|database|postgresql|sheets?|api|source)\b/iu, questionTemplate: 'Which data sources are used, and who provides secure access?', checklistLabel: 'Confirm with client: Data sources and access' },
    { id: 'core_features', label: 'Key metrics', weight: 9, detector: /\b(?:metric|kpi|chart|graph|sales)\b/iu, questionTemplate: 'Which exact metrics, charts and numbers must appear?', checklistLabel: 'Confirm with client: Key metrics' },
    { id: 'refresh_frequency', label: 'Refresh frequency', weight: 8, detector: /\b(?:refresh|live|daily|weekly|realtime|real-time)\b/iu, questionTemplate: 'How often should dashboard data refresh?', checklistLabel: 'Confirm with client: Refresh frequency' },
    { id: 'users_roles', label: 'Users and roles', weight: 8, detector: /\b(?:users?|roles?|viewers?|admins?|permissions?)\b/iu, questionTemplate: 'Who will use it, and which roles or permissions should differ?', checklistLabel: 'Confirm with client: Users and roles' },
    { id: 'export_sharing', label: 'Export and sharing', weight: 7, detector: /\b(?:export|sharing|share|pdf|csv)\b/iu, questionTemplate: 'How should users export or share dashboard views?', checklistLabel: 'Confirm with client: Export and sharing' },
    { id: 'filters', label: 'Filters', weight: 7, detector: /\b(?:filter|date\s+range|segment)\b/iu, questionTemplate: 'Which filters or date ranges must be available?', checklistLabel: 'Confirm with client: Dashboard filters' },
  ],
};

export default dashboard;
