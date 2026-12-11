import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import {
  hashPassword,
  temporaryPassword,
  verifyPassword,
} from "./lms-passwords.js";
import {
  courseFields,
  emailField,
  ids,
  newPasswordError,
  profileFields,
  RequestError,
  roles,
  validate,
} from "./lms-validation.js";

const sessionLength = 8 * 60 * 60 * 1000;
const loginWindow = 15 * 60 * 1000;
const invalidLogin =
  "Unable to sign in. Check your email, password, and user type.";
const digest = (value) => createHash("sha256").update(value).digest("hex");

function loginThrottle() {
  const windows = new Map();
  let sweepAt = 0;
  return (request, response, next) => {
    const now = Date.now();
    if (now >= sweepAt) {
      for (const [ip, attempt] of windows) {
        if (attempt.until <= now) windows.delete(ip);
      }
      sweepAt = now + loginWindow;
    }
    const ip = request.ip;
    let attempt = windows.get(ip);
    if (!attempt || attempt.until <= now) {
      attempt = { count: 0, until: now + loginWindow };
      windows.set(ip, attempt);
    }
    if (attempt.count >= 30) {
      response.set(
        "Retry-After",
        String(Math.ceil((attempt.until - now) / 1000)),
      );
      throw new RequestError(
        429,
        "Too many sign-in attempts. Try again later.",
      );
    }
    attempt.count += 1;
    next();
  };
}

function sessionInfo(account) {
  const { id, displayName, email, role, mustChangePassword } = account;
  return { id, displayName, email, role, mustChangePassword };
}

export function createLmsRoutes(
  repository,
  { secureCookie = false, currencies = ["USD"] } = {},
) {
  const router = Router();
  const cookieName = secureCookie ? "__Host-learnbolt" : "learnbolt_session";
  const cookieOptions = {
    httpOnly: true,
    secure: secureCookie,
    sameSite: "lax",
    path: "/",
  };

  function requestToken(request) {
    const prefix = `${cookieName}=`;
    const cookie = request.headers.cookie
      ?.split(/;\s*/)
      .find((part) => part.startsWith(prefix));
    const token = cookie?.slice(prefix.length);
    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? digest(token) : null;
  }

  async function withSession(request, _response, next) {
    request.sessionToken = requestToken(request);
    request.account =
      request.sessionToken && (await repository.session(request.sessionToken));
    if (!request.account) {
      throw new RequestError(401, "Log in to continue.");
    }
    next();
  }

  function requireRole(role) {
    return (request, _response, next) => {
      if (request.account.mustChangePassword || request.account.role !== role) {
        throw new RequestError(403, "You do not have access to this action.");
      }
      next();
    };
  }

  function grantSession(response) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + sessionLength);
    return {
      hash: digest(token),
      expiresAt,
      send: () =>
        response.cookie(cookieName, token, {
          ...cookieOptions,
          expires: expiresAt,
        }),
    };
  }

  async function provision(request, response, role, facultyId) {
    const fields = profileFields(request.body);
    const password = temporaryPassword();
    const profile = await repository.provision(
      { ...fields, role, passwordHash: await hashPassword(password) },
      facultyId,
    );
    if (!profile)
      throw new RequestError(
        409,
        "An account with this email already exists.",
        { email: "Use an email without an existing account." },
      );
    response.status(201).json({ profile, temporaryPassword: password });
  }

  router.use((request, response, next) => {
    response.set("Cache-Control", "no-store");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
      (request.get("X-LMS-Request") !== "1" ||
        request.get("Sec-Fetch-Site") === "cross-site")
    ) {
      throw new RequestError(403, "This request could not be verified.");
    }
    next();
  });

  router.post("/auth/login", loginThrottle(), async (request, response) => {
    const errors = {};
    const email = emailField(request.body?.email, errors);
    const { password, role } = request.body ?? {};
    if (typeof password !== "string" || !password || password.length > 128)
      errors.password = "Enter a password using up to 128 characters.";
    if (!roles.includes(role))
      errors.role = "Select Student, Faculty, or Admin.";
    validate(errors);
    const account = await repository.credential(email);
    const matches = await verifyPassword(password, account?.passwordHash);
    if (!matches || !account?.allowed || account.role !== role)
      throw new RequestError(401, invalidLogin);
    const session = grantSession(response);
    if (
      !(await repository.startSession(
        account,
        session.hash,
        session.expiresAt,
        requestToken(request),
      ))
    ) {
      throw new RequestError(401, invalidLogin);
    }
    session.send().json({ account: sessionInfo(account) });
  });

  router.get("/auth/session", withSession, (request, response) => {
    response.json({ account: request.account });
  });

  router.post("/auth/logout", async (request, response) => {
    const token = requestToken(request);
    if (token) await repository.revokeSession(token);
    response.clearCookie(cookieName, cookieOptions).sendStatus(204);
  });

  router.post(
    "/auth/change-password",
    withSession,
    async (request, response) => {
      if (!request.account.mustChangePassword)
        throw new RequestError(
          409,
          "A temporary password is required for this action.",
        );
      const { password, confirmPassword } = request.body ?? {};
      const errors = {};
      const error = newPasswordError(password);
      if (error) errors.password = error;
      if (password !== confirmPassword || !confirmPassword)
        errors.confirmPassword = "Enter the same password again.";
      validate(errors);
      const account = await repository.credential(request.account.email);
      if (!account?.allowed || !account.mustChangePassword)
        throw new RequestError(401, "Log in to continue.");
      if (await verifyPassword(password, account.passwordHash)) {
        throw new RequestError(422, "Choose a different password.", {
          password:
            "Choose a password that differs from the temporary password.",
        });
      }
      const session = grantSession(response);
      if (
        !(await repository.changeTemporaryPassword(
          account,
          request.sessionToken,
          await hashPassword(password),
          session.hash,
          session.expiresAt,
        ))
      ) {
        throw new RequestError(401, "Log in to continue.");
      }
      session.send().json({
        account: sessionInfo({ ...account, mustChangePassword: false }),
      });
    },
  );

  router.get("/catalog", async (_request, response) => {
    response.json({ courses: await repository.catalog() });
  });

  for (const role of roles)
    router.use(`/${role}`, withSession, requireRole(role));

  router.get("/student/dashboard", async (request, response) => {
    response.json(await repository.studentDashboard(request.account.id));
  });
  router.post("/student/enrollments", async (request, response) => {
    const { courseId } = ids(request.body, { courseId: "a course" });
    const result = await repository.enroll(request.account.id, courseId);
    if (result === "paid")
      throw new RequestError(
        403,
        "Contact LMS support for paid course access.",
      );
    if (result === "unavailable")
      throw new RequestError(404, "This course is unavailable.");
    response.status(result === "created" ? 201 : 200).json({
      message:
        result === "created"
          ? "Course added."
          : "You already have access to this course.",
    });
  });

  router.get("/faculty/dashboard", async (request, response) => {
    response.json(await repository.facultyDashboard(request.account.id));
  });
  router.post("/faculty/students", (request, response) =>
    provision(request, response, "student", request.account.id),
  );
  router.post("/faculty/assignments", async (request, response) => {
    const { courseId, studentId } = ids(request.body, {
      courseId: "a course",
      studentId: "a student",
    });
    const result = await repository.assign(
      request.account.id,
      studentId,
      courseId,
    );
    if (result === "forbidden" || result === "unavailable")
      throw new RequestError(
        403,
        "Choose a student on your roster and a published course you teach.",
      );
    response.status(result === "created" ? 201 : 200).json({
      message:
        result === "created"
          ? "Course assigned."
          : "This course is already assigned.",
    });
  });

  router.get("/admin/dashboard", async (_request, response) => {
    response.json(await repository.adminDashboard(currencies));
  });
  router.post("/admin/students", (request, response) =>
    provision(request, response, "student"),
  );
  router.post("/admin/faculty", (request, response) =>
    provision(request, response, "faculty"),
  );
  router.post("/admin/password-resets", async (request, response) => {
    const { profileId } = ids(request.body, { profileId: "an account" });
    if (profileId === request.account.id)
      throw new RequestError(422, "Select another account for a staff reset.");
    const password = temporaryPassword();
    const profile = await repository.resetPassword(
      profileId,
      await hashPassword(password),
    );
    if (!profile) throw new RequestError(404, "This account is unavailable.");
    response.json({ profile, temporaryPassword: password });
  });
  router.post("/admin/courses", async (request, response) => {
    const course = await repository.createCourse(
      courseFields(request.body, currencies),
    );
    if (!course)
      throw new RequestError(409, "This course slug is already in use.", {
        slug: "Choose a unique course slug.",
      });
    response.status(201).json({ course });
  });
  router.post("/admin/course-availability", async (request, response) => {
    const { courseId, published } = ids(request.body, { courseId: "a course" });
    if (typeof published !== "boolean")
      throw new RequestError(422, "Choose the course availability.");
    const course = await repository.setAvailability(courseId, published);
    if (!course) throw new RequestError(404, "This course is unavailable.");
    response.json({ course });
  });
  router.post("/admin/faculty-students", async (request, response) => {
    const { facultyId, studentId } = ids(request.body, {
      facultyId: "a faculty member",
      studentId: "a student",
    });
    const result = await repository.linkStudent(
      facultyId,
      studentId,
      request.account.id,
    );
    if (!result.valid)
      throw new RequestError(
        422,
        "Select an available faculty member and student.",
      );
    response.status(result.created ? 201 : 200).json({
      message: result.created
        ? "Student linked to faculty."
        : "This student is already linked.",
    });
  });
  router.post("/admin/faculty-courses", async (request, response) => {
    const { facultyId, courseId } = ids(request.body, {
      facultyId: "a faculty member",
      courseId: "a course",
    });
    const result = await repository.linkCourse(
      facultyId,
      courseId,
      request.account.id,
    );
    if (!result.valid)
      throw new RequestError(
        422,
        "Select an available faculty member and course.",
      );
    response.status(result.created ? 201 : 200).json({
      message: result.created
        ? "Course linked to faculty."
        : "This course is already linked.",
    });
  });
  router.post("/admin/paid-access", async (request, response) => {
    const { courseId, studentId } = ids(request.body, {
      courseId: "a paid course",
      studentId: "a student",
    });
    if (request.body.approved !== true)
      throw new RequestError(422, "Confirm that paid access was approved.", {
        approved: "Confirm approval before granting access.",
      });
    const result = await repository.grantPaidAccess(
      request.account.id,
      studentId,
      courseId,
    );
    if (result === "unavailable")
      throw new RequestError(
        422,
        "Select an available student and a paid course.",
      );
    response.status(result === "created" ? 201 : 200).json({
      message:
        result === "created"
          ? "Paid access granted."
          : "The student already has access.",
    });
  });

  router.use((error, _request, response, _next) => {
    if (error instanceof RequestError) {
      response
        .status(error.status)
        .json({ message: error.message, fieldErrors: error.fieldErrors });
      return;
    }
    console.error("LMS request failed", error.code ?? error.name);
    response
      .status(503)
      .json({ message: "Unable to complete this request. Please try again." });
  });
  return router;
}
