import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { createApp } from "../../server/app.js";
import { createRegistrationRepository } from "../../server/registration-repository.js";

let server;
let baseURL;
let calls = [];
let failSave = false;
let admissions = { totalAdmissions: 0, byCourse: [], byLocation: [] };
let failAdmissions = false;
let admissionReads = 0;

const validRegistration = () => ({
  fullName: "Sample Learner",
  email: "learner@example.com",
  course: "MEAN Stack",
  location: "Pune",
  submissionId: randomUUID(),
});

before(async () => {
  const repository = {
    async save(registration) {
      calls.push(registration);
      if (failSave) throw new Error("Database credentials must stay private");
      return { id: "1", created: true };
    },
    async summarizeAdmissions() {
      admissionReads += 1;
      if (failAdmissions) throw new Error("Database details must stay private");
      return admissions;
    },
  };
  server = createApp(repository).listen(0, "127.0.0.1");
  await once(server, "listening");
  baseURL = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function submit(body) {
  const response = await fetch(`${baseURL}/api/registrations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test("valid registration trims every field and returns only its saved ID", async () => {
  calls = [];
  const body = {
    fullName: "  Sample Learner  ",
    email: "  LEARNER@EXAMPLE.COM ",
    course: "  MEAN Stack  ",
    location: "  Pune  ",
    submissionId: randomUUID(),
  };
  const result = await submit(body);
  assert.equal(result.status, 201);
  assert.deepEqual(result.body, {
    message: "Registration submitted successfully",
    id: "1",
  });
  assert.deepEqual(calls, [
    {
      ...validRegistration(),
      submissionId: body.submissionId,
    },
  ]);
});

test("missing and whitespace-only fields return actionable validation before writing", async () => {
  calls = [];
  const result = await submit({
    fullName: "   ",
    email: "bad-email",
    course: 12,
    location: "",
    submissionId: "invalid",
  });
  assert.equal(result.status, 422);
  assert.deepEqual(Object.keys(result.body.fieldErrors).sort(), [
    "course",
    "email",
    "fullName",
    "location",
    "submissionId",
  ]);
  assert.equal(calls.length, 0);
});

test("oversized field values are rejected on the server", async () => {
  for (const [field, limit] of [
    ["fullName", 100],
    ["email", 254],
    ["course", 100],
    ["location", 150],
  ]) {
    const result = await submit({
      ...validRegistration(),
      [field]: "a".repeat(limit + 1),
    });
    assert.equal(result.status, 422);
    assert.ok(result.body.fieldErrors[field]);
  }
});

test("database failures return a retryable message without internal details", async () => {
  failSave = true;
  try {
    const result = await submit(validRegistration());
    assert.equal(result.status, 503);
    assert.deepEqual(result.body, {
      message: "Unable to submit registration. Please try again.",
    });
  } finally {
    failSave = false;
  }
});

test("malformed JSON and oversized request bodies have controlled errors", async () => {
  for (const [body, expected] of [
    ["{bad json", 400],
    [JSON.stringify({ extra: "a".repeat(17000) }), 413],
  ]) {
    const response = await fetch(`${baseURL}/api/registrations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    assert.equal(response.status, expected);
    assert.equal(typeof (await response.json()).message, "string");
  }
});

test("the public API does not expose registration records", async () => {
  const response = await fetch(`${baseURL}/api/registrations`);
  assert.equal(response.status, 404);
});

test("admissions endpoint returns fresh grouped counts without registration details", async () => {
  admissionReads = 0;
  admissions = { totalAdmissions: 0, byCourse: [], byLocation: [] };
  const emptyResponse = await fetch(`${baseURL}/api/dashboard/admissions`);
  assert.equal(emptyResponse.status, 200);
  assert.equal(emptyResponse.headers.get("cache-control"), "no-store");
  assert.deepEqual(await emptyResponse.json(), admissions);

  admissions = {
    totalAdmissions: 3,
    byCourse: [
      { name: "MEAN Stack", count: 2 },
      { name: "MERN Stack", count: 1 },
    ],
    byLocation: [
      { name: "Pune", count: 2 },
      { name: "Mumbai", count: 1 },
    ],
  };
  const latestResponse = await fetch(`${baseURL}/api/dashboard/admissions`);
  assert.equal(latestResponse.status, 200);
  assert.deepEqual(await latestResponse.json(), admissions);
  assert.equal(admissionReads, 2);
});

test("admissions endpoint has a retryable failure without database details", async () => {
  failAdmissions = true;
  try {
    const response = await fetch(`${baseURL}/api/dashboard/admissions`);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      message: "Unable to load admissions. Please try again.",
    });
  } finally {
    failAdmissions = false;
  }
});

test("repository inserts user input as parameters and detects retries", async () => {
  const registration = {
    ...validRegistration(),
    fullName: "Learner'); DROP TABLE registration; --",
  };
  const queries = [];
  const pool = {
    async query(sql, values) {
      queries.push({ sql, values });
      return { rows: [{ id: "7" }] };
    },
  };
  const repository = createRegistrationRepository(pool);
  assert.deepEqual(await repository.save(registration), {
    id: "7",
    created: true,
  });
  assert.equal(queries[0].sql.includes(registration.fullName), false);
  assert.equal(queries[0].values[1], registration.fullName);

  pool.query = async (_sql, values) => {
    if (values.length > 1) return { rows: [] };
    return {
      rows: [
        {
          id: "7",
          full_name: registration.fullName,
          email: registration.email,
          course: registration.course,
          location: registration.location,
        },
      ],
    };
  };
  assert.deepEqual(await repository.save(registration), {
    id: "7",
    created: false,
  });
  assert.deepEqual(
    await repository.save({ ...registration, location: "Mumbai" }),
    { conflict: true },
  );
});

test("repository reads ordered course and location aggregates in one query", async () => {
  const queries = [];
  const repository = createRegistrationRepository({
    async query(sql) {
      queries.push(sql);
      return {
        rows: [
          {
            total_admissions: "5",
            by_course: [
              { name: "MEAN Stack", count: 2 },
              { name: "MERN Stack", count: 2 },
              { name: "Full Stack", count: 1 },
            ],
            by_location: [
              { name: "Mumbai", count: 3 },
              { name: "Pune", count: 2 },
            ],
          },
        ],
      };
    },
  });
  assert.deepEqual(await repository.summarizeAdmissions(), {
    totalAdmissions: 5,
    byCourse: [
      { name: "MEAN Stack", count: 2 },
      { name: "MERN Stack", count: 2 },
      { name: "Full Stack", count: 1 },
    ],
    byLocation: [
      { name: "Mumbai", count: 3 },
      { name: "Pune", count: 2 },
    ],
  });
  assert.equal(queries.length, 1);
  assert.equal((queries[0].match(/ORDER BY admissions DESC/g) || []).length, 2);
  assert.doesNotMatch(queries[0], /\b(full_name|email|submission_id)\b/);
});
