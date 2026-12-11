import { useEffect, useState } from "react";
import { BookOpen, GraduationCap, Shield, Users } from "lucide-react";
import { useAuth, dashboardPath } from "./auth-context.js";
import { ActionForm } from "./Forms.jsx";
import { Redirect, SignOutButton } from "./Login.jsx";
import { lmsRequest, useLmsData } from "./api.js";

const dashboardNames = {
  student: "Student Dashboard",
  faculty: "Faculty Dashboard",
  admin: "Admin Dashboard",
};
const dashboardIcons = {
  student: GraduationCap,
  faculty: Users,
  admin: Shield,
};
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

const accountFields = [
  {
    label: "Display name",
    name: "displayName",
    maxLength: 100,
    required: true,
  },
  {
    label: "Email",
    name: "email",
    type: "email",
    maxLength: 254,
    required: true,
  },
];

function renderPrice(course) {
  return Number(course.price) === 0
    ? "Free"
    : new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: course.currency,
        currencyDisplay: "code",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(course.price));
}

function optionField(label, name, items) {
  return {
    label,
    name,
    required: true,
    options: items.map((item) => ({
      value: item.id,
      label: item.email ? `${item.displayName} (${item.email})` : item.title,
    })),
  };
}

function Status({ result, loading }) {
  if (result.error)
    return (
      <div className="lms-data-status">
        <p role="alert" className="lms-error">
          {result.error.message}
        </p>
        <button
          className="button button-light"
          type="button"
          onClick={result.reload}
        >
          Retry
        </button>
      </div>
    );
  if (result.pending)
    return (
      <p role="status" className="lms-data-status">
        {result.data ? "Refreshing…" : loading}
      </p>
    );
  return null;
}

export function PublishedCatalog({ enrolledCourses, afterEnroll }) {
  const result = useLmsData("/catalog");
  const { account, setAccount } = useAuth();
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState({});

  async function enroll(courseId) {
    setBusy(courseId);
    setNotice({});
    try {
      const { message } = await lmsRequest("/student/enrollments", {
        body: { courseId },
      });
      setNotice({ message });
      afterEnroll();
    } catch (error) {
      if (error.status === 401) setAccount(null);
      setNotice({ error: error.message });
      if (error.status === 404) result.reload();
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="lms-catalog" aria-labelledby="published-courses">
      <h2 id="published-courses">Published courses</h2>
      <Status result={result} loading="Loading courses…" />
      <div role="status" className="lms-notice">
        {notice.message}
      </div>
      {notice.error && (
        <p role="alert" className="lms-error">
          {notice.error}
        </p>
      )}
      {result.data?.courses.length === 0 && (
        <p>No courses are published yet.</p>
      )}
      <div className="lms-catalog-grid">
        {result.data?.courses.map((course) => {
          const enrolled = enrolledCourses?.some(
            (item) => item.id === course.id && item.accessSource,
          );
          const free = Number(course.price) === 0;
          return (
            <article className="module-card lms-course" key={course.id}>
              <div className="lms-course-meta">
                <span>{course.category}</span>
                <strong>{renderPrice(course)}</strong>
              </div>
              <h3>{course.title}</h3>
              <p>{course.description}</p>
              {enrolled ? (
                <span className="lms-status-tag">Enrolled</span>
              ) : enrolledCourses && free ? (
                <button
                  type="button"
                  className="button button-dark"
                  aria-label={`Enroll in ${course.title}`}
                  disabled={busy !== null}
                  onClick={() => enroll(course.id)}
                >
                  {busy === course.id ? "Enrolling…" : "Enroll"}
                </button>
              ) : !free ? (
                <a className="text-action" href="#/contact">
                  Request paid access
                </a>
              ) : account?.role === "student" && !account.mustChangePassword ? (
                <a className="text-action" href={dashboardPath("student")}>
                  Open Student Dashboard to enroll
                </a>
              ) : !account || account.mustChangePassword ? (
                <a className="text-action" href="#/login">
                  Log in to enroll
                </a>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Table({ label, columns, children }) {
  return (
    <div
      className="lms-table-wrap"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table aria-label={label} className="lms-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function StudentCourses({ result }) {
  return (
    <section
      className="module-card lms-panel"
      aria-labelledby="my-courses-heading"
    >
      <h2 id="my-courses-heading">My courses</h2>
      <Status result={result} loading="Loading your courses…" />
      {result.data?.courses.length === 0 && (
        <p>
          You haven’t enrolled in any courses or received an assignment yet.
        </p>
      )}
      {result.data?.courses.length > 0 && (
        <Table
          label="My courses and assignments"
          columns={[
            "Course",
            "Added via",
            "Assigned by",
            "Date added",
            "Access",
          ]}
        >
          {result.data.courses.map((course) => (
            <tr key={course.id}>
              <th scope="row">{course.title}</th>
              <td>
                {course.assignedAt
                  ? course.accessSource === "self"
                    ? "Self-enrolled and assigned"
                    : "Faculty assignment"
                  : course.accessSource === "paid_grant"
                    ? "Staff grant"
                    : "Self-enrolled"}
              </td>
              <td>{course.assignedBy || "—"}</td>
              <td>{dateFormat.format(new Date(course.addedAt))}</td>
              <td>
                {course.accessSource ? (
                  <span className="lms-status-tag">Enrolled</span>
                ) : (
                  <>
                    <span className="lms-status-tag lms-status-awaiting">
                      Awaiting access
                    </span>{" "}
                    <a className="text-action" href="#/contact">
                      Contact support
                    </a>
                  </>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}

function StudentDashboard({ result }) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  return (
    <>
      <StudentCourses result={result} />
      <button
        className="button button-dark"
        type="button"
        aria-expanded={catalogOpen}
        aria-controls="student-catalog"
        onClick={() => setCatalogOpen(!catalogOpen)}
      >
        <BookOpen size={18} aria-hidden="true" />{" "}
        {catalogOpen ? "Hide catalog" : "Add course"}
      </button>
      <div id="student-catalog" hidden={!catalogOpen}>
        {catalogOpen && (
          <PublishedCatalog
            enrolledCourses={result.data?.courses ?? []}
            afterEnroll={result.reload}
          />
        )}
      </div>
    </>
  );
}

export function StudentActivity() {
  const result = useLmsData("/student/dashboard");
  const { setAccount } = useAuth();
  useEffect(() => {
    if (result.error?.status === 401) setAccount(null);
  }, [result.error, setAccount]);
  return (
    <section className="section lms-activity">
      <div className="container lms-dashboard-body">
        <h1>Activity</h1>
        <StudentCourses result={result} />
        <a href={dashboardPath("student")} className="button button-dark">
          Student Dashboard
        </a>
      </div>
    </section>
  );
}

function FacultyDashboard({ data, reload }) {
  const students = data.students;
  const courses = data.courses;
  return (
    <>
      <div className="lms-panel-grid">
        <ActionForm
          title="Add student"
          button="Create student account"
          path="/faculty/students"
          fields={accountFields}
          afterSave={reload}
          success="Student added to your roster."
        />
        <ActionForm
          title="Assign course"
          button="Assign course"
          path="/faculty/assignments"
          fields={[
            optionField("Student", "studentId", students),
            optionField("Course", "courseId", courses),
          ]}
          disabled={!students.length || !courses.length}
        >
          {(!students.length || !courses.length) && (
            <p>
              {!students.length
                ? "Add a student to your roster."
                : "Ask an Admin to link you to a published course."}
            </p>
          )}
        </ActionForm>
      </div>
      <section
        className="module-card lms-panel"
        aria-labelledby="faculty-roster"
      >
        <h2 id="faculty-roster">Student roster</h2>
        {students.length ? (
          <Table label="Student roster" columns={["Name", "Email"]}>
            {students.map((student) => (
              <tr key={student.id}>
                <th scope="row">{student.displayName}</th>
                <td>{student.email}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <p>No students are on your roster yet.</p>
        )}
      </section>
    </>
  );
}

function CourseAvailability({ courses, reload }) {
  const { setAccount } = useAuth();
  const [notice, setNotice] = useState({});
  const [busy, setBusy] = useState(false);
  async function toggle(course) {
    setBusy(true);
    setNotice({});
    try {
      const result = await lmsRequest("/admin/course-availability", {
        body: { courseId: course.id, published: !course.published },
      });
      setNotice({
        message: result.course.published
          ? "Course published."
          : "Course unpublished.",
      });
      reload();
    } catch (error) {
      if (error.status === 401) setAccount(null);
      setNotice({ error: error.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="module-card lms-panel"
      aria-labelledby="managed-courses"
    >
      <h2 id="managed-courses">Manage courses</h2>
      <div role="status" className="lms-notice">
        {notice.message}
      </div>
      {notice.error && (
        <p className="lms-error" role="alert">
          {notice.error}
        </p>
      )}
      {courses.length ? (
        <Table
          label="Course availability"
          columns={["Course", "Price", "Availability", "Action"]}
        >
          {courses.map((course) => (
            <tr key={course.id}>
              <th scope="row">{course.title}</th>
              <td>{renderPrice(course)}</td>
              <td>{course.published ? "Published" : "Draft"}</td>
              <td>
                <button
                  type="button"
                  className="button button-light"
                  aria-label={`${course.published ? "Unpublish" : "Publish"} ${course.title}`}
                  disabled={busy}
                  onClick={() => toggle(course)}
                >
                  {course.published ? "Unpublish" : "Publish"}
                </button>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <p>No courses have been added yet.</p>
      )}
    </section>
  );
}

function AdminDashboard({ account, data, reload }) {
  const faculty = data.accounts.filter((profile) => profile.role === "faculty");
  const students = data.accounts.filter(
    (profile) => profile.role === "student",
  );
  const paidCourses = data.courses.filter((course) => Number(course.price) > 0);
  const courseFields = [
    { name: "title", label: "Course title", maxLength: 120, required: true },
    {
      name: "slug",
      label: "Course slug",
      maxLength: 100,
      placeholder: "e.g. web-foundations",
      required: true,
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      rows: 3,
      maxLength: 2000,
      required: true,
    },
    { name: "category", label: "Category", maxLength: 80, required: true },
    {
      name: "price",
      label: "Price",
      inputMode: "decimal",
      defaultValue: "0",
      required: true,
    },
    {
      name: "currency",
      label: "Currency",
      defaultValue: data.currencies[0],
      options: data.currencies.map((value) => ({ label: value, value })),
      required: true,
    },
    { name: "published", label: "Publish immediately", type: "checkbox" },
  ];
  const facultyField = optionField("Faculty member", "facultyId", faculty);
  const studentField = optionField("Student", "studentId", students);
  const courseField = optionField("Course", "courseId", data.courses);
  const resetTargets = data.accounts.filter(
    (profile) => profile.id !== account.id,
  );

  return (
    <>
      <div className="lms-panel-grid">
        <ActionForm
          title="Add faculty"
          button="Create faculty account"
          path="/admin/faculty"
          fields={accountFields}
          afterSave={reload}
          success="Faculty account created."
        />
        <ActionForm
          title="Add student"
          button="Create student account"
          path="/admin/students"
          fields={accountFields}
          afterSave={reload}
          success="Student account created."
        />
        <ActionForm
          title="Add course"
          button="Create course"
          path="/admin/courses"
          fields={courseFields}
          afterSave={reload}
          success="Course created."
        />
        <div className="lms-dashboard-body">
          <ActionForm
            title="Link student to faculty"
            button="Link student"
            path="/admin/faculty-students"
            fields={[facultyField, studentField]}
            disabled={!faculty.length || !students.length}
          />
          <ActionForm
            title="Link course to faculty"
            button="Link course"
            path="/admin/faculty-courses"
            fields={[facultyField, courseField]}
            disabled={!faculty.length || !data.courses.length}
          />
        </div>
        <ActionForm
          title="Grant approved paid access"
          button="Grant access"
          path="/admin/paid-access"
          fields={[
            studentField,
            optionField("Paid course", "courseId", paidCourses),
            {
              name: "approved",
              label: "LMS support has approved access",
              type: "checkbox",
            },
          ]}
          disabled={!students.length || !paidCourses.length}
        />
        <ActionForm
          title="Reset password"
          button="Issue temporary password"
          path="/admin/password-resets"
          fields={[optionField("Account", "profileId", resetTargets)]}
          disabled={!resetTargets.length}
          success="Password reset. Existing sessions were revoked."
        />
      </div>
      <CourseAvailability courses={data.courses} reload={reload} />
    </>
  );
}

function AuthorizedDashboard({ role, account }) {
  const { setAccount } = useAuth();
  const result = useLmsData(`/${role}/dashboard`);
  const Icon = dashboardIcons[role];
  useEffect(() => {
    if (result.error?.status === 401) setAccount(null);
  }, [result.error, setAccount]);
  return (
    <>
      <section className="module-hero dotted lms-dashboard-hero">
        <div className="container lms-dashboard-heading">
          <div>
            <span className="feature-icon" aria-hidden="true">
              <Icon />
            </span>
            <h1>{dashboardNames[role]}</h1>
            <p>{account.displayName}</p>
          </div>
          <SignOutButton />
        </div>
      </section>
      <section className="section">
        <div className="container lms-dashboard-body">
          {role === "student" ? (
            <StudentDashboard result={result} />
          ) : (
            <>
              <Status result={result} loading="Loading dashboard…" />
              {result.data &&
                (role === "faculty" ? (
                  <FacultyDashboard data={result.data} reload={result.reload} />
                ) : (
                  <AdminDashboard
                    account={account}
                    data={result.data}
                    reload={result.reload}
                  />
                ))}
            </>
          )}
        </div>
      </section>
    </>
  );
}

export default function RoleDashboard({ role }) {
  const { account, pending, error, retry } = useAuth();
  if (pending)
    return (
      <p role="status" className="container lms-route-status">
        Checking your session…
      </p>
    );
  if (error)
    return (
      <div className="container lms-route-status">
        <p role="alert" className="lms-error">
          Unable to check your session.
        </p>
        <button className="button button-dark" type="button" onClick={retry}>
          Retry
        </button>
      </div>
    );
  if (!account || account.mustChangePassword) return <Redirect to="#/login" />;
  if (account.role !== role)
    return (
      <section className="module-hero dotted">
        <div className="container">
          <h1>Access denied</h1>
          <p>This dashboard is limited to {role} accounts.</p>
          <a className="button button-dark" href={dashboardPath(account.role)}>
            Go to my dashboard
          </a>
        </div>
      </section>
    );
  return <AuthorizedDashboard role={role} account={account} />;
}
