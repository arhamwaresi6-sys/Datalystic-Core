/**
 * Organisation copy that is not member data. Edit freely.
 * Anything about real people, teams, activities or articles comes from the database.
 */
export const site = {
  name: 'Datalystic Core',
  tagline: 'A community where data science is practised, reviewed and taught in the open.',
  description:
    'Datalystic Core is a data science community for students, practitioners and researchers. Members work in teams on real projects, review each other’s work and earn recognition for what they contribute.',
  email: 'hello@datalystic.org',
  mission:
    'Make rigorous data science accessible by giving people real problems to work on, peers who review their work honestly, and a record of what they have contributed.',
  vision:
    'A global network of data scientists who learn by doing, share what they find, and hold each other to a high standard of method and integrity.',
  values: [
    { title: 'Method over hype', body: 'We care how a result was reached. Assumptions are stated, code is shared, and uncertainty is reported.' },
    { title: 'Learning in public', body: 'Drafts, reviews and mistakes are part of the record. Feedback is specific and kind.' },
    { title: 'Earned recognition', body: 'Points and badges reflect reviewed work. Nobody approves their own contributions.' },
    { title: 'Open by default', body: 'Teaching material, governance and decisions are published so anyone can follow how the community runs.' },
  ],
  process: [
    { title: 'Create an account', body: 'Register with your email and confirm the verification link.' },
    { title: 'Apply for membership', body: 'Tell us your background, interests and what you want to work on.' },
    { title: 'Council review', body: 'The Executive Council reviews applications, usually within a week.' },
    { title: 'Join a team', body: 'Once approved, your portal unlocks: take on tasks and start contributing.' },
  ],
}

export type NavItem = { label: string; href: string; description?: string }
export type NavGroup = { label: string; href: string; items?: NavItem[] }

export const publicNav: NavGroup[] = [
  {
    label: 'About',
    href: '/about',
    items: [
      { label: 'About us', href: '/about', description: 'Who we are and how we work' },
      { label: 'Mission & vision', href: '/mission', description: 'What we are building toward' },
      { label: 'Governance', href: '/governance', description: 'Constitution, policies and decisions' },
    ],
  },
  {
    label: 'People',
    href: '/people',
    items: [
      { label: 'Members', href: '/people', description: 'Our public member directory' },
      { label: 'Executive Council', href: '/council', description: 'The people who govern the community' },
      { label: 'Teams', href: '/teams', description: 'Where project work happens' },
    ],
  },
  { label: 'Activities', href: '/activities' },
  {
    label: 'Research & Learning',
    href: '/research',
    items: [
      { label: 'Overview', href: '/research', description: 'Research output and learning resources' },
      { label: 'Articles', href: '/articles', description: 'Writing from our members' },
    ],
  },
  { label: 'Contact', href: '/contact' },
]
