## Examinly Codebase Index

### App Routes (Next.js App Router)
- **Root**: `app/page.tsx`
- **Auth**: `app/auth/layout.tsx`, `app/auth/login/page.tsx`, `app/auth/register/page.tsx`, `app/auth/error/page.tsx`, `app/auth/help/page.tsx`, `app/auth/admin-register/page.tsx`, `app/auth/register/success/page.tsx`
- **Unauthorized**: `app/unauthorized/page.tsx`
- **Admin**: `app/admin/layout.tsx`
  - **Dashboard**: `app/admin/dashboard/page.tsx`, `app/admin/dashboard/invitations/page.tsx`
  - **Billing**: `app/admin/billing/layout.tsx`, `app/admin/billing/page.tsx`
    - `app/admin/billing/invoices/page.tsx`
    - `app/admin/billing/payment-methods/page.tsx`
    - `app/admin/billing/subscriptions/page.tsx`
  - **Courses**: `app/admin/courses/page.tsx`
  - **Exams**: `app/admin/exams/page.tsx`, `app/admin/exams/create/page.tsx`
  - **Exam Builder**: `app/admin/exam-builder/page.tsx`
  - **Grades**: `app/admin/grades/page.tsx`
  - **Schedules**: `app/admin/schedules/page.tsx`
  - **Settings**: `app/admin/settings/page.tsx`
  - **Users**: `app/admin/users/page.tsx`
  - **Test Page**: `app/admin/test-page/page.tsx`
- **Institution**: `app/institution/layout.tsx`, `app/institution/dashboard/page.tsx`
- **Parent**: `app/parent/layout.tsx`, `app/parent/dashboard/page.tsx`, `app/parent/courses/page.tsx`, `app/parent/exams/page.tsx`, `app/parent/profile/page.tsx`, `app/parent/schedules/page.tsx`, `app/parent/settings/page.tsx`, `app/parent/students/page.tsx`
- **Student**: `app/student/layout.tsx`, `app/student/dashboard/page.tsx`, `app/student/courses/page.tsx`, `app/student/exams/page.tsx`, `app/student/profile/page.tsx`, `app/student/results/page.tsx`, `app/student/schedules/page.tsx`, `app/student/settings/page.tsx`
- **UI Library Showcase**: `app/ui-library/page.tsx`

### API Routes (under `app/api`)
- **Auth**
  - NextAuth: `app/api/auth/[...nextauth]/route.ts`
  - Verify invitation: `app/api/auth/verify-invitation/route.ts`, `app/api/auth/verify-invite/route.ts`
  - Registration: `app/api/auth/register/admin/route.ts`, `.../institution/route.ts`, `.../parent/route.ts`, `.../student/route.ts`
  - Classes: `app/api/auth/classes/route.ts`
- **Admin**
  - Dashboard stats: `app/api/admin/dashboard/stats/route.ts`, `.../exams/route.ts`, `.../users/route.ts`
  - Courses: `app/api/admin/courses/route.ts`, `app/api/admin/courses/[id]/route.ts`
  - Exams: `app/api/admin/exams/route.ts`, `app/api/admin/exams/[id]/route.ts`
  - Grades: `app/api/admin/grades/route.ts`, `app/api/admin/grades/[id]/route.ts`, `app/api/admin/grades/[id]/courses/route.ts`
  - Invitations: `app/api/admin/invitations/route.ts`, `app/api/admin/invitations/[id]/route.ts`, `.../[id]/resend/route.ts`
  - Schedules: `app/api/admin/schedules/route.ts`, `app/api/admin/schedules/[id]/route.ts`
  - Users: `app/api/admin/users/route.ts`, `app/api/admin/users/[userId]/route.ts`, `app/api/admin/users/bulk/route.ts`, `app/api/admin/users/stats/route.ts`
- **Parent**: `app/api/parent/courses/route.ts`, `.../exams/route.ts`, `.../grades/route.ts`, `.../schedules/route.ts`
- **Student**: `app/api/student/schedules/route.ts`

### Components
- **Admin**: user and exam management (`components/admin/*`): lists, forms, builders
- **Auth**: login/register flows (`components/auth/*`), plan/payment UI
- **Dashboard**: layout (`components/dashboard/dashboard-layout.tsx`)
- **Questions**: question types and media (`components/questions/*`)
- **Providers**: AntD and Auth providers, theme (`components/providers/*`, `components/theme-provider.tsx`)
- **UI**: design system primitives (`components/ui/*`), animations/effects (`components/ui-library/*`)
- **Layout**: conditional header/footer (`components/layout/conditional-header-footer.tsx`)
- **Shared**: icons, site header/footer, sidebar, etc.

### Libraries and Utils (`lib/*`)
- `api-client.ts`: API helper(s)
- `auth.ts`, `auth-utils.ts`: auth helpers
- `form-utils.ts`, `phone-utils.ts`, `utils.ts`: general utilities
- `prisma.ts`: Prisma client setup

### Hooks
- `hooks/use-mobile.tsx`, `hooks/use-scroll-position.tsx`, `hooks/use-toast.ts`

### Types
- `types/question.ts`, `types/next-auth.d.ts`

### Database (Prisma)
- Schema: `prisma/schema.prisma`
- Seeding: `prisma/seed.ts`
- Migrations: `prisma/migrations/*` (genesis, invitations, grades, exam_scheduling)

### Middleware and Config
- `middleware.ts`, `next.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, `postcss.config.mjs`

### Public Assets
- `public/*` placeholders

### Notes
- Additional draft or backup files (e.g., `*.new`, `*.bak`, `*.broken`, `*.fixed`) exist; treat them as references, not active pages.



