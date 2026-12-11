import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

const profileFields = `id, display_name AS "displayName", email, role`;
const courseFields = `id, slug, title, description, category, price, currency, published`;
const temporaryExpiry = "NOW() + INTERVAL '24 hours'";

async function transact(pool, work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function insertProfile(
  client,
  { displayName, email, role, passwordHash },
) {
  const { rows } = await client.query(
    `INSERT INTO public.profile (id, display_name, email, role, password_hash, temporary_password_expires_at)
     VALUES ($1, $2, $3, $4, $5, ${temporaryExpiry})
     ON CONFLICT (email) DO NOTHING RETURNING ${profileFields}`,
    [randomUUID(), displayName, email, role, passwordHash],
  );
  return rows[0];
}

async function grantAccess(client, studentId, courseId, source, actorId) {
  const { rowCount } = await client.query(
    `INSERT INTO public.course_enrollments (student_id, course_id, source, granted_by)
     VALUES ($1, $2, $3, $4) ON CONFLICT (student_id, course_id) DO NOTHING`,
    [studentId, courseId, source, actorId],
  );
  return rowCount > 0;
}

async function lockCourse(client, courseId, publishedOnly = true) {
  const { rows } = await client.query(
    `SELECT price FROM public.courses WHERE id = $1 AND (published OR NOT $2) FOR SHARE`,
    [courseId, publishedOnly],
  );
  return rows[0];
}

export function createLmsRepository(pool) {
  return {
    async initialize() {
      const schema = await readFile(
        new URL("./lms-schema.sql", import.meta.url),
        "utf8",
      );
      await transact(pool, async (client) => {
        await client.query("SELECT pg_advisory_xact_lock(847601)");
        await client.query(schema);
      });
    },

    async firstAdmin(account) {
      return transact(pool, async (client) => {
        await client.query("SELECT pg_advisory_xact_lock(847602)");
        const { rowCount } = await client.query(
          "SELECT 1 FROM public.profile WHERE role = 'admin' LIMIT 1",
        );
        return rowCount
          ? null
          : insertProfile(client, { ...account, role: "admin" });
      });
    },

    async credential(email) {
      const { rows } = await pool.query(
        `SELECT ${profileFields}, password_hash AS "passwordHash",
           active AND COALESCE(temporary_password_expires_at > NOW(), TRUE) AS allowed,
           temporary_password_expires_at IS NOT NULL AS "mustChangePassword"
         FROM public.profile WHERE email = $1`,
        [email],
      );
      return rows[0];
    },

    async startSession(account, tokenHash, expiresAt, previousTokenHash) {
      return transact(pool, async (client) => {
        const { rowCount } = await client.query(
          `SELECT 1 FROM public.profile WHERE id = $1 AND password_hash = $2 AND active
           AND COALESCE(temporary_password_expires_at > NOW(), TRUE) FOR UPDATE`,
          [account.id, account.passwordHash],
        );
        if (!rowCount) return false;
        await client.query(
          "DELETE FROM public.sessions WHERE expires_at <= NOW() OR token_hash = $1",
          [previousTokenHash],
        );
        await client.query("INSERT INTO public.sessions VALUES ($1, $2, $3)", [
          tokenHash,
          account.id,
          expiresAt,
        ]);
        return true;
      });
    },

    async session(tokenHash) {
      const { rows } = await pool.query(
        `SELECT p.id, p.display_name AS "displayName", p.email, p.role,
                p.temporary_password_expires_at IS NOT NULL AS "mustChangePassword"
         FROM public.sessions s JOIN public.profile p ON p.id = s.profile_id
         WHERE s.token_hash = $1 AND s.expires_at > NOW() AND p.active
           AND COALESCE(p.temporary_password_expires_at > NOW(), TRUE)`,
        [tokenHash],
      );
      return rows[0];
    },

    async revokeSession(tokenHash) {
      await pool.query("DELETE FROM public.sessions WHERE token_hash = $1", [
        tokenHash,
      ]);
    },

    async changeTemporaryPassword(
      account,
      currentToken,
      passwordHash,
      newToken,
      expiresAt,
    ) {
      return transact(pool, async (client) => {
        const current = await client.query(
          `SELECT 1 FROM public.profile WHERE id = $1 AND password_hash = $2 AND active
           AND temporary_password_expires_at > NOW() FOR UPDATE`,
          [account.id, account.passwordHash],
        );
        if (!current.rowCount) return false;
        const session = await client.query(
          "SELECT 1 FROM public.sessions WHERE token_hash = $1 AND profile_id = $2 AND expires_at > NOW() FOR UPDATE",
          [currentToken, account.id],
        );
        if (!session.rowCount) return false;
        await client.query(
          "UPDATE public.profile SET password_hash = $2, temporary_password_expires_at = NULL, updated_at = NOW() WHERE id = $1",
          [account.id, passwordHash],
        );
        await client.query(
          "DELETE FROM public.sessions WHERE profile_id = $1",
          [account.id],
        );
        await client.query("INSERT INTO public.sessions VALUES ($1, $2, $3)", [
          newToken,
          account.id,
          expiresAt,
        ]);
        return true;
      });
    },

    async provision(account, facultyId) {
      return transact(pool, async (client) => {
        const profile = await insertProfile(client, account);
        if (profile && facultyId) {
          await client.query(
            "INSERT INTO public.faculty_students (faculty_id, student_id, linked_by) VALUES ($1, $2, $1)",
            [facultyId, profile.id],
          );
        }
        return profile;
      });
    },

    async resetPassword(profileId, passwordHash) {
      return transact(pool, async (client) => {
        const { rows } = await client.query(
          `UPDATE public.profile SET password_hash = $2, temporary_password_expires_at = ${temporaryExpiry}, updated_at = NOW()
           WHERE id = $1 AND active RETURNING ${profileFields}`,
          [profileId, passwordHash],
        );
        if (rows[0])
          await client.query(
            "DELETE FROM public.sessions WHERE profile_id = $1",
            [profileId],
          );
        return rows[0];
      });
    },

    async catalog() {
      const { rows } = await pool.query(
        `SELECT ${courseFields} FROM public.courses WHERE published ORDER BY title, id`,
      );
      return rows;
    },

    async studentDashboard(studentId) {
      const { rows } = await pool.query(
        `SELECT c.id, c.title, a.assigned_at AS "assignedAt", p.display_name AS "assignedBy",
                e.source AS "accessSource", COALESCE(a.assigned_at, e.granted_at) AS "addedAt"
         FROM public.courses c
         LEFT JOIN public.course_assignments a ON a.course_id = c.id AND a.student_id = $1
         LEFT JOIN public.course_enrollments e ON e.course_id = c.id AND e.student_id = $1
         LEFT JOIN public.profile p ON p.id = a.assigned_by
         WHERE a.student_id IS NOT NULL OR e.student_id IS NOT NULL ORDER BY c.title, c.id`,
        [studentId],
      );
      return { courses: rows };
    },

    async facultyDashboard(facultyId) {
      const [students, courses] = await Promise.all([
        pool.query(
          `SELECT p.id, p.display_name AS "displayName", p.email FROM public.faculty_students f
                    JOIN public.profile p ON p.id = f.student_id WHERE f.faculty_id = $1 AND p.active ORDER BY p.display_name, p.id`,
          [facultyId],
        ),
        pool.query(
          `SELECT c.id, c.title, c.price, c.currency FROM public.faculty_courses f
                    JOIN public.courses c ON c.id = f.course_id WHERE f.faculty_id = $1 AND c.published ORDER BY c.title, c.id`,
          [facultyId],
        ),
      ]);
      return { students: students.rows, courses: courses.rows };
    },

    async adminDashboard(currencies) {
      const [accounts, courses] = await Promise.all([
        pool.query(
          `SELECT ${profileFields} FROM public.profile WHERE active ORDER BY display_name, id`,
        ),
        pool.query(
          `SELECT ${courseFields} FROM public.courses ORDER BY title, id`,
        ),
      ]);
      return { accounts: accounts.rows, courses: courses.rows, currencies };
    },

    async createCourse({
      slug,
      title,
      description,
      category,
      price,
      currency,
      published,
    }) {
      const { rows } = await pool.query(
        `INSERT INTO public.courses (id, slug, title, description, category, price, currency, published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (slug) DO NOTHING RETURNING ${courseFields}`,
        [
          randomUUID(),
          slug,
          title,
          description,
          category,
          price,
          currency,
          published,
        ],
      );
      return rows[0];
    },

    async setAvailability(courseId, published) {
      const { rows } = await pool.query(
        `UPDATE public.courses SET published = $2, updated_at = NOW() WHERE id = $1 RETURNING ${courseFields}`,
        [courseId, published],
      );
      return rows[0];
    },

    async linkStudent(facultyId, studentId, adminId) {
      const { rows } = await pool.query(
        `WITH targets AS (
           SELECT f.id AS faculty_id, s.id AS student_id FROM public.profile f CROSS JOIN public.profile s
           WHERE f.id = $1 AND f.role = 'faculty' AND f.active AND s.id = $2 AND s.role = 'student' AND s.active
         ), linked AS (
           INSERT INTO public.faculty_students (faculty_id, student_id, linked_by)
           SELECT faculty_id, student_id, $3 FROM targets ON CONFLICT DO NOTHING RETURNING 1
         ) SELECT EXISTS (SELECT 1 FROM targets) AS valid, EXISTS (SELECT 1 FROM linked) AS created`,
        [facultyId, studentId, adminId],
      );
      return rows[0];
    },

    async linkCourse(facultyId, courseId, adminId) {
      const { rows } = await pool.query(
        `WITH targets AS (
           SELECT f.id AS faculty_id, c.id AS course_id FROM public.profile f CROSS JOIN public.courses c
           WHERE f.id = $1 AND f.role = 'faculty' AND f.active AND c.id = $2
         ), linked AS (
           INSERT INTO public.faculty_courses (faculty_id, course_id, linked_by)
           SELECT faculty_id, course_id, $3 FROM targets ON CONFLICT DO NOTHING RETURNING 1
         ) SELECT EXISTS (SELECT 1 FROM targets) AS valid, EXISTS (SELECT 1 FROM linked) AS created`,
        [facultyId, courseId, adminId],
      );
      return rows[0];
    },

    async enroll(studentId, courseId) {
      return transact(pool, async (client) => {
        const course = await lockCourse(client, courseId);
        if (!course) return "unavailable";
        if (Number(course.price) !== 0) return "paid";
        return (await grantAccess(
          client,
          studentId,
          courseId,
          "self",
          studentId,
        ))
          ? "created"
          : "existing";
      });
    },

    async assign(facultyId, studentId, courseId) {
      return transact(pool, async (client) => {
        const course = await lockCourse(client, courseId);
        if (!course) return "unavailable";
        const { rows } = await client.query(
          `WITH authorized AS (
             SELECT 1 FROM public.faculty_students fs JOIN public.profile p ON p.id = fs.student_id
             JOIN public.faculty_courses fc ON fc.faculty_id = fs.faculty_id
             WHERE fs.faculty_id = $3 AND fs.student_id = $1 AND fc.course_id = $2 AND p.role = 'student' AND p.active
           ), assigned AS (
             INSERT INTO public.course_assignments (student_id, course_id, assigned_by)
             SELECT $1, $2, $3 FROM authorized ON CONFLICT DO NOTHING RETURNING 1
           ) SELECT EXISTS (SELECT 1 FROM authorized) AS valid, EXISTS (SELECT 1 FROM assigned) AS created`,
          [studentId, courseId, facultyId],
        );
        if (!rows[0].valid) return "forbidden";
        if (Number(course.price) === 0)
          await grantAccess(
            client,
            studentId,
            courseId,
            "assignment",
            facultyId,
          );
        return rows[0].created ? "created" : "existing";
      });
    },

    async grantPaidAccess(adminId, studentId, courseId) {
      return transact(pool, async (client) => {
        const course = await lockCourse(client, courseId, false);
        if (!course || Number(course.price) === 0) return "unavailable";
        const { rowCount } = await client.query(
          "SELECT 1 FROM public.profile WHERE id = $1 AND role = 'student' AND active",
          [studentId],
        );
        if (!rowCount) return "unavailable";
        return (await grantAccess(
          client,
          studentId,
          courseId,
          "paid_grant",
          adminId,
        ))
          ? "created"
          : "existing";
      });
    },
  };
}
