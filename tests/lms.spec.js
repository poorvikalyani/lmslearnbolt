import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { promisify } from "node:util";
import "dotenv/config";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import pg from "pg";
import { createServer } from "vite";
import { createApp } from "../server/app.js";
import { createLmsRepository } from "../server/lms-repository.js";
import { createLmsRoutes } from "../server/lms-routes.js";
import { createRegistrationRepository } from "../server/registration-repository.js";

const apiPath = "/api/lms";
const writeHeaders = { "X-LMS-Request": "1" };

test("login validates all fields, focuses the first error, and keeps the email and role on retry", async ({
  page,
}) => {
  await page.route(`**${apiPath}/auth/session`, (route) =>
    route.fulfill({ status: 401, json: { message: "Log in to continue." } }),
  );
  await page.route(`**${apiPath}/auth/login`, (route) =>
    route.fulfill({
      status: 401,
      json: {
        message:
          "Unable to sign in. Check your email, password, and user type.",
      },
    }),
  );
  await page.goto("/#/login");
  await page
    .getByRole("button", { name: "Log in", exact: true })
    .press("Enter");
  await expect(page.getByLabel("Email", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("User Type")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await fillLogin(page, "student@example.test", "student", "wrong password");
  await expect(page.getByRole("alert")).toContainText("Unable to sign in");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "student@example.test",
  );
  await expect(page.getByLabel("User Type")).toHaveValue("student");
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
});

async function fillLogin(page, email, role, password) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("User Type").selectOption(role);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

async function setPassword(page) {
  await expect(
    page.getByRole("heading", { name: "Set a new password" }),
  ).toBeVisible();
  const password = randomBytes(24).toString("base64url");
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Confirm new password").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  return password;
}

async function audit(page, name, testInfo) {
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      accessibility.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      })),
      `${name} at ${width}px`,
    ).toEqual([]);
    if (process.env.LMS_REVIEW_SCREENSHOTS === "1")
      await page.screenshot({
        path: testInfo.outputPath(`${name}-${width}.png`),
        fullPage: true,
      });
  }
}

test.describe("PostgreSQL-backed login and dashboards", () => {
  test.skip(
    process.env.LMS_DB_TESTS !== "1",
    "Set LMS_DB_TESTS=1 to run with an isolated database on the configured PostgreSQL server.",
  );
  test.describe.configure({ timeout: 120_000 });

  const run = promisify(execFile);
  const databaseName = `lms_test_${randomBytes(8).toString("hex")}`;
  const adminEmail = "admin@example.test";
  const adminTemporary = randomBytes(24).toString("base64url");
  let rootPool;
  let databaseCreated = false;
  let pool;
  let api;
  let web;
  let base;

  test.beforeAll(async () => {
    const databaseUrl = new URL(process.env.DATABASE_URL);
    const maintenanceUrl = new URL(databaseUrl);
    maintenanceUrl.pathname = "/postgres";
    rootPool = new pg.Pool({
      connectionString: maintenanceUrl.href,
      connectionTimeoutMillis: 5000,
    });
    await rootPool.query(`CREATE DATABASE ${databaseName}`);
    databaseCreated = true;
    databaseUrl.pathname = `/${databaseName}`;
    await run(process.execPath, ["scripts/setup-admin.mjs"], {
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl.href,
        LMS_ADMIN_NAME: "Test Admin",
        LMS_ADMIN_EMAIL: adminEmail,
        LMS_ADMIN_PASSWORD: adminTemporary,
      },
    });
    pool = new pg.Pool({
      connectionString: databaseUrl.href,
      connectionTimeoutMillis: 5000,
    });
    const repository = createLmsRepository(pool);
    await repository.initialize();
    const registration = createRegistrationRepository(pool);
    await registration.initialize();
    api = createApp(registration, createLmsRoutes(repository)).listen(
      0,
      "127.0.0.1",
    );
    await new Promise((resolve, reject) => {
      api.once("listening", resolve);
      api.once("error", reject);
    });
    web = await createServer({
      cacheDir: `tmp/vite-${databaseName}`,
      server: {
        host: "127.0.0.1",
        port: 0,
        proxy: { "/api": `http://127.0.0.1:${api.address().port}` },
      },
    });
    await web.listen();
    base = `http://127.0.0.1:${web.httpServer.address().port}`;
  });

  test.afterAll(async () => {
    await web?.close();
    if (api) await new Promise((resolve) => api.close(resolve));
    await pool?.end();
    if (databaseCreated) await rootPool.query(`DROP DATABASE ${databaseName}`);
    await rootPool?.end();
  });

  async function post(page, path, data, headers = writeHeaders) {
    return page.request.post(`${base}${apiPath}${path}`, { data, headers });
  }

  async function createCourse(page, title, slug, price, published = true) {
    const reply = await post(page, "/admin/courses", {
      title,
      slug,
      price,
      published,
      description: "Practice the core topics.",
      category: "Development",
      currency: "USD",
    });
    expect(reply.status()).toBe(201);
    return (await reply.json()).course;
  }

  test("staff and students complete the role workflow and enforce course access across sessions", async ({
    browser,
  }, testInfo) => {
    const contexts = await Promise.all(
      Array.from({ length: 4 }, () => browser.newContext()),
    );
    const [admin, faculty, student, other] = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    try {
      await admin.goto(`${base}/#/admin/dashboard`);
      await expect(admin).toHaveURL(/#\/login$/);
      await expect(admin.getByLabel("User Type")).toBeVisible();
      await audit(admin, "login", testInfo);
      const invalid = await post(admin, "/auth/login", {});
      expect(invalid.status()).toBe(422);
      expect(Object.keys((await invalid.json()).fieldErrors).sort()).toEqual([
        "email",
        "password",
        "role",
      ]);
      expect(
        (
          await post(admin, "/auth/login", {
            email: adminEmail,
            role: "student",
            password: adminTemporary,
          })
        ).status(),
      ).toBe(401);
      expect(
        (
          await post(
            admin,
            "/auth/login",
            { email: adminEmail, role: "admin", password: adminTemporary },
            {},
          )
        ).status(),
      ).toBe(403);
      await fillLogin(admin, adminEmail.toUpperCase(), "admin", adminTemporary);
      await expect(
        admin.getByRole("heading", { name: "Set a new password" }),
      ).toBeVisible();
      expect(
        (await admin.request.get(`${base}${apiPath}/admin/dashboard`)).status(),
      ).toBe(403);
      await admin.reload();
      await setPassword(admin);
      await expect(
        admin.getByRole("heading", { name: "Admin Dashboard" }),
      ).toBeVisible();
      await expect(
        admin.getByRole("heading", { name: "Add course" }),
      ).toBeVisible();

      const addFaculty = admin.getByRole("region", {
        name: "Add faculty",
        exact: true,
      });
      await addFaculty.getByLabel("Display name").fill("Test Faculty");
      await addFaculty.getByLabel("Email").fill("faculty@example.test");
      const facultyCreated = admin.waitForResponse(
        (response) =>
          response.url().endsWith("/admin/faculty") &&
          response.status() === 201,
      );
      await addFaculty
        .getByRole("button", { name: "Create faculty account" })
        .click();
      const facultyAccount = await (await facultyCreated).json();
      await expect(addFaculty.locator("code")).toHaveText(
        facultyAccount.temporaryPassword,
      );
      await addFaculty
        .getByRole("button", { name: "Dismiss password" })
        .click();
      await expect(addFaculty.locator("code")).toHaveCount(0);

      const own = await post(admin, "/admin/students", {
        displayName: "Existing Student",
        email: "student@example.test",
      });
      expect(own.status()).toBe(201);
      const studentAccount = await own.json();
      expect(
        (
          await post(admin, "/admin/students", {
            displayName: "Duplicate",
            email: "STUDENT@example.test",
          })
        ).status(),
      ).toBe(409);
      const unlinked = await (
        await post(admin, "/admin/students", {
          displayName: "Other Student",
          email: "other@example.test",
        })
      ).json();
      const free = await createCourse(admin, "Free course", "free-course", "0");
      const paid = await createCourse(
        admin,
        "Paid course",
        "paid-course",
        "49.50",
      );
      const courseForm = admin.getByRole("region", {
        name: "Add course",
        exact: true,
      });
      await courseForm.getByLabel("Course title").fill("Self-paced course");
      await courseForm.getByLabel("Course slug").fill("self-paced");
      await courseForm
        .getByLabel("Description")
        .fill("Work through the course at your own pace.");
      await courseForm.getByLabel("Category").fill("Development");
      await courseForm.getByLabel("Publish immediately").check();
      await admin.route(
        `**${apiPath}/admin/courses`,
        (route) =>
          route.fulfill({
            status: 503,
            json: { message: "Unable to save. Try again." },
          }),
        { times: 1 },
      );
      await courseForm.getByRole("button", { name: "Create course" }).click();
      await expect(courseForm.getByRole("alert")).toContainText(
        "Unable to save",
      );
      await expect(courseForm.getByLabel("Course title")).toHaveValue(
        "Self-paced course",
      );
      await expect(courseForm.getByLabel("Publish immediately")).toBeChecked();
      const courseCreated = admin.waitForResponse(
        (response) =>
          response.url().endsWith("/admin/courses") &&
          response.status() === 201,
      );
      await courseForm.getByRole("button", { name: "Create course" }).click();
      const { course: self } = await (await courseCreated).json();
      const draft = await createCourse(
        admin,
        "Draft course",
        "draft-course",
        "0",
        false,
      );
      await admin.reload();
      await expect(
        admin.getByRole("button", { name: "Publish Draft course" }),
      ).toBeVisible();
      await admin.getByRole("button", { name: "Publish Draft course" }).click();
      await expect(
        admin.getByRole("button", { name: "Unpublish Draft course" }),
      ).toBeVisible();
      await admin
        .getByRole("button", { name: "Unpublish Draft course" })
        .click();
      await expect(
        admin.getByRole("button", { name: "Publish Draft course" }),
      ).toBeVisible();
      await audit(admin, "admin", testInfo);

      const linkStudent = admin.getByRole("region", {
        name: "Link student to faculty",
      });
      await linkStudent
        .getByLabel("Faculty member")
        .selectOption(facultyAccount.profile.id);
      await linkStudent
        .getByLabel("Student", { exact: true })
        .selectOption(studentAccount.profile.id);
      await linkStudent.getByRole("button", { name: "Link student" }).click();
      await expect(linkStudent.getByRole("status")).toContainText(
        "Student linked to faculty.",
      );
      for (const courseId of [free.id, paid.id]) {
        expect(
          (
            await post(admin, "/admin/faculty-courses", {
              facultyId: facultyAccount.profile.id,
              courseId,
            })
          ).status(),
        ).toBe(201);
      }

      await student.goto(`${base}/#/login`);
      await fillLogin(
        student,
        studentAccount.profile.email,
        "student",
        studentAccount.temporaryPassword,
      );
      const studentPassword = await setPassword(student);
      await expect(
        student.getByRole("heading", { name: "Student Dashboard" }),
      ).toBeVisible();
      await expect(
        student.getByText("You haven’t enrolled", { exact: false }),
      ).toBeVisible();
      expect(
        (
          await post(student, "/student/enrollments", { courseId: paid.id })
        ).status(),
      ).toBe(403);
      expect(
        (
          await post(student, "/student/enrollments", { courseId: draft.id })
        ).status(),
      ).toBe(404);

      await faculty.goto(`${base}/#/login`);
      await fillLogin(
        faculty,
        facultyAccount.profile.email,
        "faculty",
        facultyAccount.temporaryPassword,
      );
      await setPassword(faculty);
      await expect(
        faculty.getByRole("heading", { name: "Faculty Dashboard" }),
      ).toBeVisible();
      const assignment = faculty.getByRole("region", { name: "Assign course" });
      await assignment
        .getByLabel("Student")
        .selectOption(studentAccount.profile.id);
      await assignment
        .getByLabel("Course", { exact: true })
        .selectOption(paid.id);
      await assignment.getByRole("button", { name: "Assign course" }).click();
      await expect(assignment.getByRole("status")).toContainText(
        "Course assigned.",
      );
      const newRosterStudent = await post(faculty, "/faculty/students", {
        displayName: "Roster Student",
        email: "roster@example.test",
        role: "admin",
      });
      expect(newRosterStudent.status()).toBe(201);
      expect((await newRosterStudent.json()).profile.role).toBe("student");
      await faculty.reload();
      await expect(
        faculty.getByText("Roster Student", { exact: true }),
      ).toBeVisible();
      await audit(faculty, "faculty", testInfo);

      const assignmentBody = {
        studentId: studentAccount.profile.id,
        courseId: free.id,
      };
      expect(
        (
          await post(faculty, "/faculty/assignments", {
            ...assignmentBody,
            studentId: unlinked.profile.id,
          })
        ).status(),
      ).toBe(403);
      expect(
        (
          await post(faculty, "/faculty/assignments", {
            ...assignmentBody,
            courseId: self.id,
          })
        ).status(),
      ).toBe(403);
      const requests = await Promise.all([
        post(faculty, "/faculty/assignments", assignmentBody),
        post(faculty, "/faculty/assignments", assignmentBody),
        post(student, "/student/enrollments", { courseId: free.id }),
      ]);
      expect(
        requests
          .slice(0, 2)
          .map((response) => response.status())
          .sort(),
      ).toEqual([200, 201]);
      expect([200, 201]).toContain(requests[2].status());
      await student.reload();
      const table = student.getByRole("table", {
        name: "My courses and assignments",
      });
      await expect(table.getByRole("row", { name: /Free course/ })).toHaveCount(
        1,
      );
      await expect(
        table.getByRole("row", { name: /Free course/ }),
      ).toContainText("Enrolled");
      await expect(
        table.getByRole("row", { name: /Paid course/ }),
      ).toContainText("Awaiting access");
      await student.getByRole("button", { name: "Add course" }).click();
      await expect(
        student
          .getByText("USD 49.50", { exact: false })
          .or(student.getByText("USD 49.50", { exact: false }))
          .first(),
      ).toBeVisible();
      await student
        .getByRole("button", { name: "Enroll in Self-paced course" })
        .click();
      await expect(
        table.getByRole("row", { name: /Self-paced course/ }),
      ).toContainText("Enrolled");
      await audit(student, "student", testInfo);
      await expect(
        student.getByText("Draft course", { exact: true }),
      ).toHaveCount(0);
      expect(
        (
          await post(admin, "/admin/paid-access", {
            studentId: studentAccount.profile.id,
            courseId: paid.id,
            approved: false,
          })
        ).status(),
      ).toBe(422);
      expect(
        (
          await post(admin, "/admin/paid-access", {
            studentId: studentAccount.profile.id,
            courseId: paid.id,
            approved: true,
          })
        ).status(),
      ).toBe(201);
      await student.reload();
      await expect(
        table.getByRole("row", { name: /Paid course/ }),
      ).toContainText("Enrolled");

      await student.goto(`${base}/#/activity`);
      await expect(
        table.getByRole("row", { name: /Paid course/ }),
      ).toContainText("Enrolled");
      await student.goto(`${base}/#/courses`);
      const publicCatalog = student.getByRole("region", {
        name: "Published courses",
      });
      await expect(
        publicCatalog.getByRole("heading", { name: "Self-paced course" }),
      ).toBeVisible();
      await expect(
        publicCatalog.getByRole("heading", { name: "Draft course" }),
      ).toHaveCount(0);

      await other.goto(`${base}/#/login`);
      await fillLogin(
        other,
        unlinked.profile.email,
        "student",
        unlinked.temporaryPassword,
      );
      await setPassword(other);
      await expect(
        other.getByText("You haven’t enrolled", { exact: false }),
      ).toBeVisible();
      await other.goto(`${base}/#/faculty/dashboard`);
      await expect(
        other.getByRole("heading", { name: "Access denied" }),
      ).toBeVisible();
      expect(
        (
          await other.request.get(`${base}${apiPath}/faculty/dashboard`)
        ).status(),
      ).toBe(403);
      await pool.query(
        "UPDATE public.sessions SET expires_at = NOW() WHERE profile_id = $1",
        [unlinked.profile.id],
      );
      await other.reload();
      await expect(other).toHaveURL(/#\/login$/);

      const reset = await post(admin, "/admin/password-resets", {
        profileId: studentAccount.profile.id,
      });
      expect(reset.status()).toBe(200);
      expect(
        (
          await student.request.get(`${base}${apiPath}/student/dashboard`)
        ).status(),
      ).toBe(401);
      expect(
        (
          await post(student, "/auth/login", {
            email: studentAccount.profile.email,
            role: "student",
            password: studentPassword,
          })
        ).status(),
      ).toBe(401);
      await admin.getByRole("button", { name: "Log out" }).click();
      await expect(admin).toHaveURL(/#\/login$/);
      expect(
        (await admin.request.get(`${base}${apiPath}/admin/dashboard`)).status(),
      ).toBe(401);
      let throttleResponse;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        throttleResponse = await post(admin, "/auth/login", {});
        if (throttleResponse.status() === 429) break;
      }
      expect(throttleResponse.status()).toBe(429);
      expect(Number(throttleResponse.headers()["retry-after"])).toBeGreaterThan(
        0,
      );
    } finally {
      await Promise.all(contexts.map((context) => context.close()));
    }
  });
});
