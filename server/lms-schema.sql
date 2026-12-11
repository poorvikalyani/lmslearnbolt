CREATE TABLE IF NOT EXISTS public.profile (
  id UUID PRIMARY KEY,
  display_name VARCHAR(100) NOT NULL CHECK (btrim(display_name) <> ''),
  email VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
  role TEXT NOT NULL CHECK (role IN ('student', 'faculty', 'admin')),
  password_hash TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  temporary_password_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(2000) NOT NULL,
  category VARCHAR(80) NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  currency VARCHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.faculty_students (
  faculty_id UUID NOT NULL REFERENCES public.profile(id),
  student_id UUID NOT NULL REFERENCES public.profile(id),
  linked_by UUID NOT NULL REFERENCES public.profile(id),
  linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (faculty_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.faculty_courses (
  faculty_id UUID NOT NULL REFERENCES public.profile(id),
  course_id UUID NOT NULL REFERENCES public.courses(id),
  linked_by UUID NOT NULL REFERENCES public.profile(id),
  linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (faculty_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.course_assignments (
  student_id UUID NOT NULL REFERENCES public.profile(id),
  course_id UUID NOT NULL REFERENCES public.courses(id),
  assigned_by UUID NOT NULL REFERENCES public.profile(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.course_enrollments (
  student_id UUID NOT NULL REFERENCES public.profile(id),
  course_id UUID NOT NULL REFERENCES public.courses(id),
  source TEXT NOT NULL CHECK (source IN ('self', 'assignment', 'paid_grant')),
  granted_by UUID NOT NULL REFERENCES public.profile(id),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.sessions (
  token_hash TEXT PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES public.profile(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS lms_sessions_profile_idx ON public.sessions(profile_id);
CREATE INDEX IF NOT EXISTS lms_sessions_expiry_idx ON public.sessions(expires_at);
