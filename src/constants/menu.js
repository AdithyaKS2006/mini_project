import {
  ListOrdered, ShieldAlert, BarChart3, MessageSquare, Users, Settings
} from 'lucide-react';

export const ALL_MENU_GROUPS = [
  {
    title: 'PRIORITIZATION',
    items: [
      {
        id: 'cve-prioritizer',
        label: 'Vuln Prioritizer',
        icon: ListOrdered,
        roles: ['Analyst', 'Validator', 'Administrator', 'Operator'],
        badge: 'MAIN',
      },
      {
        id: 'priority-queue',
        label: 'Risk Queue',
        icon: ShieldAlert,
        roles: ['Analyst', 'Validator', 'Administrator', 'Operator'],
      },
    ],
  },
  {
    title: 'INTELLIGENCE',
    items: [
      {
        id: 'pattern-analysis',
        label: 'Analytics',
        icon: BarChart3,
        roles: ['Analyst', 'Validator', 'Administrator', 'Operator'],
      },
      {
        id: 'ai-assist',
        label: 'AI Assistant',
        icon: MessageSquare,
        roles: ['Analyst', 'Validator', 'Administrator', 'Operator'],
      },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      {
        id: 'admin-users',
        label: 'Team',
        icon: Users,
        roles: ['Administrator'],
      },
      {
        id: 'profile',
        label: 'My Profile',
        icon: Settings,
        roles: ['Analyst', 'Validator', 'Administrator', 'Operator'],
      },
    ],
  },
];
