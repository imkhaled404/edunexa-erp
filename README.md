# EduNexa — Complete Education ERP

**Tagline:** Manage Education. Simplify Everything.

A multi-tenant, cloud-hosted, bilingual (Bangla + English) Education ERP & SaaS platform for **Schools, Colleges, Madrasas, Kindergartens & Coaching Centres** in Bangladesh — built with **Next.js App Router + TypeScript**, **Tailwind CSS**, **Prisma ORM**, and **PostgreSQL (Neon) with Row-Level Security (RLS)**.

## Architecture Decisions
1. **Database:** PostgreSQL 17 (Neon — `aws-ap-southeast-1`)
2. **Backend:** Next.js Route Handlers (`/api/v1/*`) + Zod v4 validation + standardized envelopes
3. **Multi-Tenant Isolation:** Shared database with `tenant_id` on all tenant-owned tables, transaction-local `set_config('app.current_tenant_id', ...)` helper ([`withTenant`](src/lib/db.ts)), and PostgreSQL RLS policies ([`prisma/rls.sql`](prisma/rls.sql))
4. **Deployment:** Central Cloud SaaS (Vercel + Neon PostgreSQL)
5. **Application Platform:** Responsive Web ERP + Installable PWA

## Included Core Modules (Phases 1–6)
- **SaaS Multi-Tenant Core (`/saas`, `/login`)**: Tenant onboarding with 14-day trial, Starter (৳300/mo) / Standard / Professional / Madrasa / Enterprise plans, MRR/ARR analytics, Activate/Suspend controls
- **Institution, RBAC & Audit (`/settings`)**: School/College/Madrasa profile (EIIN, MPO), campuses, 19-role RBAC matrix, immutable security audit log
- **Admissions & Public Portal (`/admissions`, `/apply`)**: Public online admission form, verification, merit list, one-click enroll into SIS, and public QR certificate verification
- **Student Information System (`/students`)**: Search, class filters, CSV export, printable Digital QR ID Cards
- **Dynamic Academic & Madrasa Structure (`/academics`)**: Non-hardcoded Classes, Sections, Subjects + **Madrasa Hifz/Nazera Para/Surah/Tajweed tracker**
- **Class Routine (`/routine`)**: Weekly schedule builder with live Teacher & Room conflict detection
- **Attendance (`/attendance`)**: Daily student & staff bulk attendance, QR quick check-in, low attendance alert, absent guardian SMS queue
- **Examination & Results (`/exams`)**: Written/MCQ/Practical marks entry, **Bangladesh GPA 5.0 + 4th optional subject bonus**, merit list, publish toggle, printable bilingual marksheet
- **Fees & Billing (`/fees`)**: Bulk invoice generation, Cash/bKash/Nagad/Rocket/Bank payments, auto double-entry journal posting, printable bilingual money receipts
- **Accounting & Finance (`/accounting`)**: Chart of Accounts, General Ledger, balanced Receipt/Payment/Journal/Contra vouchers
- **HR & Payroll (`/hr`)**: Employee/teacher directory, leave approval workflow, payroll generation with festival bonus, printable payslips
- **Portals (`/portal/parent`, `/portal/student`, `/portal/teacher`)**: Scoped views for multi-child Guardians, Students, and Teachers
- **Homework, Notices & SMS (`/homework`, `/communications`)**: Assignments, notice board, Bangla SMS notification queue
- **32-Module Hub (`/modules`)**: Full 32-module roadmap explorer, live **Library** (catalog, issue/return w/ late fine), and printable **QR Certificates**
- **AI Education Assistant (`/ai-assistant`)**: Human-in-the-loop live DB query chat, **At-Risk Student Detection**, MCQ/CQ Question Paper draft, Lesson Plan generator, and Bangla Notice drafter

## Demo Accounts (Password: `EduNexa@2026`)
| Role | Email | Institution |
|---|---|---|
| Institution Owner | `admin@adarsha.edunexa.bd` | আদর্শ উচ্চ বিদ্যালয় ও কলেজ |
| Teacher | `teacher@adarsha.edunexa.bd` | আদর্শ উচ্চ বিদ্যালয় ও কলেজ |
| Accountant | `accountant@adarsha.edunexa.bd` | আদর্শ উচ্চ বিদ্যালয় ও কলেজ |
| Parent / Guardian | `parent@adarsha.edunexa.bd` | আদর্শ উচ্চ বিদ্যালয় ও কলেজ |
| Student | `student@adarsha.edunexa.bd` | আদর্শ উচ্চ বিদ্যালয় ও কলেজ |
| Madrasa Tenant Owner | `principal@noormadrasa.edunexa.bd` | দারুল উলুম নূরানী ও দাখিল মাদ্রাসা |
| SaaS Super Admin | `superadmin@edunexa.com` | Platform Admin Console |

## Local Setup
```bash
npm install
# Configure DATABASE_URL, DIRECT_URL, AUTH_SECRET in .env
npx prisma generate
npx prisma db push
npx prisma db execute --file prisma/rls.sql --schema prisma/schema.prisma
npx tsx prisma/seed.ts
npm run dev
```

## Production Notes
- Set a strong unique `AUTH_SECRET` environment variable on Vercel.
- For strict RLS enforcement at runtime, connect using a non-owner PostgreSQL application role (table owners bypass RLS unless `FORCE ROW LEVEL SECURITY` is enabled).
- External SMS, bKash/Nagad/Rocket merchant APIs, and biometric devices are integration-ready via clean service boundaries.
