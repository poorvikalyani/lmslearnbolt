const createTable = `
  CREATE TABLE IF NOT EXISTS registration (
    id BIGSERIAL PRIMARY KEY,
    submission_id UUID NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL CHECK (btrim(full_name) <> ''),
    email VARCHAR(254) NOT NULL CHECK (btrim(email) <> ''),
    course VARCHAR(100) NOT NULL CHECK (btrim(course) <> ''),
    location VARCHAR(150) NOT NULL CHECK (btrim(location) <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;

const admissionsQuery = `
  SELECT
    (SELECT COUNT(*) FROM public.registration) AS total_admissions,
    COALESCE((
      SELECT json_agg(
        json_build_object('name', name, 'count', admissions)
        ORDER BY admissions DESC, name COLLATE "C" ASC
      )
      FROM (
        SELECT course AS name, COUNT(*) AS admissions
        FROM public.registration
        GROUP BY course
      ) course_counts
    ), '[]'::json) AS by_course,
    COALESCE((
      SELECT json_agg(
        json_build_object('name', name, 'count', admissions)
        ORDER BY admissions DESC, name COLLATE "C" ASC
      )
      FROM (
        SELECT location AS name, COUNT(*) AS admissions
        FROM public.registration
        GROUP BY location
      ) location_counts
    ), '[]'::json) AS by_location
`;

export function createRegistrationRepository(pool) {
  return {
    async initialize() {
      await pool.query(createTable);
    },

    async save(registration) {
      const { submissionId, fullName, email, course, location } = registration;
      const inserted = await pool.query(
        `INSERT INTO registration
           (submission_id, full_name, email, course, location)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (submission_id) DO NOTHING
         RETURNING id`,
        [submissionId, fullName, email, course, location],
      );

      if (inserted.rows.length > 0) {
        return { id: inserted.rows[0].id, created: true };
      }

      const existing = await pool.query(
        `SELECT id, full_name, email, course, location
         FROM registration
         WHERE submission_id = $1`,
        [submissionId],
      );
      const saved = existing.rows[0];
      if (!saved)
        throw new Error("Registration could not be read after saving.");

      const sameSubmission =
        saved.full_name === fullName &&
        saved.email === email &&
        saved.course === course &&
        saved.location === location;
      if (!sameSubmission) return { conflict: true };

      return { id: saved.id, created: false };
    },

    async summarizeAdmissions() {
      const { rows } = await pool.query(admissionsQuery);
      const result = rows[0];
      return {
        totalAdmissions: Number(result.total_admissions),
        byCourse: result.by_course.map(({ name, count }) => ({
          name,
          count: Number(count),
        })),
        byLocation: result.by_location.map(({ name, count }) => ({
          name,
          count: Number(count),
        })),
      };
    },
  };
}
