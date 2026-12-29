-- EduNexa PostgreSQL Row-Level Security (RLS) Policies
-- Defense-in-depth multi-tenant isolation.
-- Application transactions set transaction-local config:
--   SELECT set_config('app.current_tenant_id', '<tenant-uuid>', true);
-- Platform Super Admin operations set:
--   SELECT set_config('app.is_platform_admin', 'true', true);
-- Note: Table owner (used for migrations/seed) bypasses RLS unless FORCE RLS is enabled.
-- Use a dedicated non-owner app role in production so RLS is strictly enforced.

DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'subscriptions',
    'user_memberships',
    'institutions',
    'campuses',
    'academic_years',
    'class_levels',
    'sections',
    'subjects',
    'class_subjects',
    'hifz_progress',
    'admission_circulars',
    'admission_applications',
    'students',
    'guardians',
    'guardian_links',
    'enrollments',
    'routine_entries',
    'attendance_records',
    'exams',
    'exam_subjects',
    'marks',
    'exam_results',
    'fee_structures',
    'invoices',
    'invoice_lines',
    'payments',
    'accounts',
    'journal_entries',
    'journal_lines',
    'employees',
    'leave_requests',
    'payroll_runs',
    'payslips',
    'homeworks',
    'notices',
    'notification_queue',
    'library_books',
    'library_loans',
    'certificate_records'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I
       USING (
         current_setting(''app.is_platform_admin'', true) = ''true''
         OR tenant_id::text = NULLIF(current_setting(''app.current_tenant_id'', true), '''')
       )
       WITH CHECK (
         current_setting(''app.is_platform_admin'', true) = ''true''
         OR tenant_id::text = NULLIF(current_setting(''app.current_tenant_id'', true), '''')
       );',
      tbl, tbl
    );
  END LOOP;
END $$;
