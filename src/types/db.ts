// Row types mirroring supabase/migrations. Regenerate full types with `npm run db:types`.

export type MemberStatus = 'pending' | 'active' | 'suspended' | 'alumni'
export type MembershipCategory = 'student' | 'professional' | 'researcher' | 'honorary'
export type RoleKey = 'member' | 'reviewer' | 'team_coordinator' | 'executive_council' | 'administrator'
export type Permission =
  | 'members.view_all' | 'members.manage' | 'roles.manage' | 'applications.review' | 'teams.manage'
  | 'tasks.manage' | 'points.award' | 'points.review' | 'activities.manage' | 'content.manage'
  | 'governance.manage' | 'submissions.review' | 'badges.award' | 'messages.view' | 'analytics.view'
  | 'audit.view' | 'settings.manage'
export type TeamRole = 'member' | 'coordinator'
export type ActivityKind = 'workshop' | 'project' | 'seminar' | 'competition' | 'study_group' | 'hackathon' | 'event'
export type ActivityStatus = 'draft' | 'planned' | 'active' | 'completed' | 'archived'
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical'
export type TaskStatus = 'open' | 'in_progress' | 'completed' | 'cancelled'
export type AssignmentStatus = 'assigned' | 'in_progress' | 'submitted' | 'changes_requested' | 'approved'
export type LedgerStatus = 'pending' | 'approved' | 'rejected'
export type LedgerSource = 'task' | 'activity' | 'claim' | 'manual' | 'adjustment' | 'appeal'
export type ContentStatus = 'draft' | 'published' | 'archived'
export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'waitlisted'

export interface Profile {
  id: string
  email: string
  full_name: string
  handle: string | null
  headline: string
  bio: string
  avatar_path: string | null
  location: string
  expertise: string[]
  website_url: string | null
  github_url: string | null
  linkedin_url: string | null
  status: MemberStatus
  membership_category: MembershipCategory
  is_public: boolean
  joined_at: string | null
  created_at: string
  updated_at: string
}

export interface DirectoryMember {
  id: string
  full_name: string
  handle: string | null
  headline: string
  bio: string
  avatar_path: string | null
  location: string
  expertise: string[]
  website_url: string | null
  github_url: string | null
  linkedin_url: string | null
  membership_category: MembershipCategory
  joined_at: string | null
  is_public: boolean
  roles: RoleKey[]
  points: number
}

export interface Team {
  id: string
  slug: string
  name: string
  summary: string
  description: string
  focus_area: string
  is_active: boolean
  created_at: string
  member_count?: number
  coordinators?: string[]
}

export interface Activity {
  id: string
  slug: string
  title: string
  summary: string
  body: string
  kind: ActivityKind
  status: ActivityStatus
  team_id: string | null
  starts_at: string | null
  ends_at: string | null
  location: string
  is_public: boolean
  created_at: string
}

export interface Milestone {
  id: string
  activity_id: string
  title: string
  description: string
  due_date: string | null
  completed_at: string | null
  position: number
}

export interface Task {
  id: string
  title: string
  description: string
  team_id: string | null
  activity_id: string | null
  priority: TaskPriority
  status: TaskStatus
  points: number
  due_at: string | null
  created_by: string | null
  created_at: string
}

export interface TaskAssignment {
  id: string
  task_id: string
  member_id: string
  status: AssignmentStatus
  assigned_at: string
  started_at: string | null
  submitted_at: string | null
  reviewed_at: string | null
  review_note: string | null
  member_note: string | null
}

export interface LedgerEntry {
  id: string
  member_id: string
  points: number
  source: LedgerSource
  category: string
  reason: string
  evidence_url: string | null
  task_id: string | null
  parent_entry_id: string | null
  status: LedgerStatus
  requested_by: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  review_note: string | null
  created_at: string
}

export interface Article {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  category: 'article' | 'research' | 'tutorial' | 'news' | 'resource'
  tags: string[]
  cover_path: string | null
  status: ContentStatus
  author_id: string | null
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface GovernanceDocument {
  id: string
  slug: string
  title: string
  summary: string
  body: string
  category: 'constitution' | 'policy' | 'code_of_conduct' | 'procedure' | 'report' | 'minutes'
  version: string
  effective_date: string | null
  status: ContentStatus
  updated_at: string
}

export interface MembershipApplication {
  id: string
  applicant_id: string
  full_name: string
  affiliation: string
  membership_category: MembershipCategory
  experience_level: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  interests: string[]
  motivation: string
  portfolio_url: string | null
  status: ApplicationStatus
  reviewed_at: string | null
  review_note: string | null
  created_at: string
}

export interface Notification {
  id: string
  kind: string
  title: string
  body: string
  link: string | null
  read_at: string | null
  created_at: string
}

export interface AuditLog {
  id: number
  actor_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  details: Record<string, unknown>
  created_at: string
}

export interface ContactMessage {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: 'new' | 'read' | 'archived'
  created_at: string
}
