# LMS Login and Role Dashboards

## Scope

Add email and password sign-in for Student, Faculty, and Admin accounts. Send each role to its own dashboard. A course assignment links a faculty member’s authorized course to a student. Homework, due dates, and submissions are deferred. The Admin dashboard expands the first-release scope in [project-scope.md](../project-scope.md) to cover the account and course management described here.

## Account setup

- Create the first Admin through a one-time deployment setup command. Supply its credentials through deployment configuration and require a password change at first sign-in.
- Admins can create Faculty and Student accounts. Faculty can create Student accounts on their own roster. The creation form requires a display name and email. The server sets the role from the authorized action and rejects duplicate emails across all roles.
- Provision an account with a generated, expiring temporary password. Show it once to the staff member who created the account so they can provide it to the user through an approved channel. After entering it, the user must set a new password before accessing a dashboard. Expired temporary passwords and forgotten passwords go through an Admin reset that revokes existing sessions and issues a new temporary password.
- Account setup uses staff provisioning without invitations or activation emails. The public Registration form continues to record admissions requests. A student can sign in once a staff member has created their account and provided their temporary password.

## Login screen

Add a **Log in** link to the public navigation. The form at `#/login` has a **Log in** submit button and three required fields.

| Field | Validation |
| --- | --- |
| Email | Trim surrounding whitespace, require a valid email format, and cap input at 254 characters. Match accounts case-insensitively. |
| Password | Require a nonempty value and enforce the supported maximum length. Verify the value as entered, including spaces. Apply the password policy when the user sets a new password. |
| User Type | Start with a prompt and require Student, Faculty, or Admin. The server validates the value against the allowed roles and checks it against the stored account role. |

Validate on the client and the server. Show field-specific errors for missing or invalid inputs and one generic sign-in error for incorrect credentials, an invalid account state for sign-in, or a role mismatch. Keep the email and selected role available on retry. Disable repeated submission while a request is pending, announce the result to assistive technology, and move focus to the first invalid field when appropriate.

Submitting the form sends credentials to the server for verification against the existing `profile` row. Provisioning creates the profile row. On successful verification, the server creates a session and may update the profile’s last sign-in time. Give the session a fixed expiration and revoke it on logout or password reset. Use a server-validated session cookie with `HttpOnly`, `SameSite`, and `Secure` in HTTPS deployments. Protect authenticated writes against cross-site requests and rate-limit sign-in attempts. Persist only salted password hashes and keep passwords out of logs and responses from the login endpoint.

- Keep the layout consistent with the LMS design, responsive across screen sizes, and accessible using both mouse and keyboard.

## Role dashboards

The server authorizes each dashboard request and subsequent action using the account’s stored role. Signed-out visitors who open a protected route go to Log in. A signed-in user who opens another role’s route receives an access-denied state. Use separate routes for the three role dashboards and keep the existing admissions report at `#/dashboard`.

| Role and route | Capabilities |
| --- | --- |
| Student at `#/student/dashboard` | Show the student’s enrolled and assigned courses in one table with the course name, how it was added, assignment date where applicable, and access status. **Add course** opens the published catalog and lets the student self-enroll in a free course. For paid courses, offer the support request path. |
| Faculty at `#/faculty/dashboard` | **Add student** creates a Student account and adds it to the faculty member’s roster. **Assign course** lets faculty choose a student from their roster and a published course the Admin has authorized them to teach. Show an existing assignment as already assigned. |
| Admin at `#/admin/dashboard` | Provide **Add faculty**, **Add student**, and **Add course**. Allow Admins to link faculty to courses and students, including existing students, and manage course availability. |

Assigning a free course grants access. Faculty can assign a paid course, and the student sees it as **Awaiting access** until the authorized paid-access process grants access. The assignment alone supplies no lesson access. Keep one dashboard row per student and course when a student self-enrolls in a course they were assigned, or when faculty assign a course the student already enrolled in. Preserve the assignment details in either order.

Show loading, empty, success, and retry states on each dashboard. Preserve valid form entries after a failed save. Use visible labels, keyboard-operable controls, clear focus, and text for access statuses.

## PostgreSQL tables

| Table | Records and constraints |
| --- | --- |
| `profile` | One account per normalized email. Store ID, display name, unique normalized email, constrained role, password hash, account status, temporary-password flags and expiry, and timestamps. |
| `courses` | Store ID, unique slug, title, description, category, price, currency, publication status, and timestamps. Require a nonnegative price and an approved currency. Read catalog prices from the server. |
| `faculty_students` | Map faculty to students with profile foreign keys and a unique faculty/student pair. Record who linked them and when. |
| `faculty_courses` | Map faculty to authorized courses with profile and course foreign keys and a unique faculty/course pair. Record who linked them and when. |
| `course_assignments` | Store student, course, assigning faculty member, and assignment timestamp. Enforce one assignment per student/course pair and preserve who made the first assignment on retries. |
| `course_enrollments` | Store student, course, access source, granting account where applicable, and grant timestamp. Enforce one access record per student/course pair. Derive **Awaiting access** from an assignment without an enrollment. |
| `sessions` | Store a hashed opaque session token, profile foreign key, and expiry. Support revocation for logout and password reset. |

Use foreign keys for relationships and enforce valid roles and roster membership on the server. Create a faculty-added student and roster link in one transaction. Create a free-course assignment and its access grant in one transaction. Use uniqueness constraints and conflict-safe writes so repeat or concurrent submissions produce the same result.

## Links to release requirements

- **LMS-01** uses the stored course catalog and consistent pricing. Wishlist remains part of the wider release.
- **LMS-02** uses the shared access records for free enrollment, course assignment, and authorized paid access. Lesson endpoints must check access when lesson delivery is implemented.
- **LMS-03** uses persisted assignments and enrollments as inputs for learner Activity. Lesson progress and completion follow the existing Activity requirements.
- **LMS-04** uses the account record for sign-in and profile identity. The learner-facing Profile feature continues to define display-name editing and read-only email.
- **LMS-05** keeps Contact Us public and provides the support path for paid courses.

## Acceptance checks

- Each role can sign in with valid credentials, reach its dashboard, refresh with an active session, and sign out. Expired and revoked sessions require sign-in again.
- Missing or invalid input is identified on both client and server. A tampered role, failed credential check, or password-change requirement cannot grant dashboard access. A reset invalidates the previous password and sessions.
- Staff can provision accounts within their role. Public registration creates an admissions record. Duplicate emails produce an actionable error and no additional profile.
- Students see only their courses. Faculty can assign only authorized courses to students on their roster. Direct requests to another role’s endpoints are denied by the server.
- Repeated and concurrent enrollment and assignment result in one course row per student. A paid assignment stays **Awaiting access** until granted, and a free assignment allows access immediately.
- Verify keyboard navigation, focus, labels, contrast, and layouts at 360, 768, and 1440 CSS pixels. Exercise loading, empty results, retry, and preservation of valid input after a failed save.
