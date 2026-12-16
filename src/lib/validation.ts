import { z } from 'zod'

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Enter a full link starting with https://')
  .transform((v) => (v === '' ? null : v))

export const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens')
  .max(80)

export const list = (max: number) =>
  z
    .string()
    .default('')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean))
    .refine((a) => a.length <= max, `Add at most ${max} items`)

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address').max(254)
export const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(72, 'Use at most 72 characters')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/[0-9]/, 'Include at least one number')

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Enter your password') })

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Enter your name').max(120),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    terms: z.literal('on', { errorMap: () => ({ message: 'Accept the code of conduct to continue' }) }),
  })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter your name').max(120),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === '' || /^[a-z0-9][a-z0-9_-]{2,31}$/.test(v), '3–32 characters: letters, numbers, - or _')
    .transform((v) => (v === '' ? null : v)),
  headline: z.string().trim().max(160),
  bio: z.string().trim().max(4000),
  location: z.string().trim().max(120),
  expertise: list(12),
  website_url: optionalUrl,
  github_url: optionalUrl,
  linkedin_url: optionalUrl,
  is_public: z.preprocess((v) => v === 'on', z.boolean()),
})

export const categories = ['student', 'professional', 'researcher', 'honorary'] as const
export const experienceLevels = ['beginner', 'intermediate', 'advanced', 'expert'] as const

export const applicationSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter your name').max(120),
  affiliation: z.string().trim().max(160),
  membership_category: z.enum(['student', 'professional', 'researcher']),
  experience_level: z.enum(experienceLevels),
  interests: list(12),
  motivation: z.string().trim().min(50, 'Tell us a little more — at least 50 characters').max(3000),
  portfolio_url: optionalUrl,
})

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(120),
  email: emailSchema,
  subject: z.string().trim().min(3, 'Add a subject').max(200),
  message: z.string().trim().min(10, 'Write at least 10 characters').max(5000),
  website: z.string().max(0).optional(), // honeypot
})

export const teamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug,
  summary: z.string().trim().max(280),
  description: z.string().trim().max(4000),
  focus_area: z.string().trim().max(80),
  is_active: z.preprocess((v) => v === 'on', z.boolean()),
})

const optionalDate = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : new Date(v).toISOString()))
  .refine((v) => v === null || !Number.isNaN(Date.parse(v)), 'Enter a valid date')

export const taskSchema = z.object({
  title: z.string().trim().min(3, 'Give the task a title').max(160),
  description: z.string().trim().max(10000),
  team_id: z.string().uuid().or(z.literal('')).transform((v) => v || null),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  points: z.coerce.number().int().min(0).max(1000),
  due_at: optionalDate,
})

export const activitySchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    slug,
    summary: z.string().trim().max(400),
    body: z.string().trim().max(20000),
    kind: z.enum(['workshop', 'project', 'seminar', 'competition', 'study_group', 'hackathon', 'event']),
    status: z.enum(['draft', 'planned', 'active', 'completed', 'archived']),
    team_id: z.string().uuid().or(z.literal('')).transform((v) => v || null),
    starts_at: optionalDate,
    ends_at: optionalDate,
    location: z.string().trim().max(200),
    is_public: z.preprocess((v) => v === 'on', z.boolean()),
  })
  .refine((d) => !d.starts_at || !d.ends_at || d.ends_at >= d.starts_at, { path: ['ends_at'], message: 'End must be after start' })

export const articleSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug,
  excerpt: z.string().trim().max(400),
  body: z.string().max(100000),
  category: z.enum(['article', 'research', 'tutorial', 'news', 'resource']),
  tags: list(10),
})

export const claimSchema = z.object({
  points: z.coerce.number().int().min(1, 'At least 1 point').max(1000),
  category: z.string().trim().regex(/^[a-z_]{2,40}$/, 'Pick a category'),
  reason: z.string().trim().min(5, 'Describe the contribution').max(1000),
  evidence_url: optionalUrl,
})
