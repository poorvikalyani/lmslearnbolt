import express from "express";

const fields = [
  { name: "fullName", label: "full name", maxLength: 100 },
  { name: "email", label: "email address", maxLength: 254 },
  { name: "course", label: "course", maxLength: 100 },
  { name: "location", label: "location", maxLength: 150 },
];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const submissionPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateRegistration(body) {
  const registration = {};
  const fieldErrors = {};
  for (const { name, label, maxLength } of fields) {
    const value = typeof body?.[name] === "string" ? body[name].trim() : "";
    registration[name] = value;
    if (!value) fieldErrors[name] = `Enter your ${label}.`;
    else if (value.length > maxLength) {
      fieldErrors[name] =
        `Use ${maxLength} characters or fewer for your ${label}.`;
    }
  }
  if (
    registration.email &&
    !fieldErrors.email &&
    !emailPattern.test(registration.email)
  ) {
    fieldErrors.email = "Enter a valid email address.";
  }
  registration.email = registration.email.toLowerCase();
  registration.submissionId = body?.submissionId;
  if (
    typeof registration.submissionId !== "string" ||
    !submissionPattern.test(registration.submissionId)
  ) {
    fieldErrors.submissionId = "A valid submission ID is required.";
  }
  return { registration, fieldErrors };
}

export function createApp(repository, lmsRoutes, chatbotRoutes) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  if (lmsRoutes) app.use("/api/lms", lmsRoutes);
  if (chatbotRoutes) app.use("/api/chatbot", chatbotRoutes);

  app.post("/api/registrations", async (request, response) => {
    const { registration, fieldErrors } = validateRegistration(request.body);
    if (Object.keys(fieldErrors).length > 0) {
      response.status(422).json({
        message: "Check the registration fields and try again.",
        fieldErrors,
      });
      return;
    }

    try {
      const result = await repository.save(registration);
      if (result.conflict) {
        response.status(409).json({
          message:
            "This submission ID was already used for different registration details.",
        });
        return;
      }
      response.status(result.created ? 201 : 200).json({
        message: "Registration submitted successfully",
        id: result.id,
      });
    } catch {
      response.status(503).json({
        message: "Unable to submit registration. Please try again.",
      });
    }
  });

  app.get("/api/dashboard/admissions", async (_request, response) => {
    response.set("Cache-Control", "no-store");
    try {
      response.json(await repository.summarizeAdmissions());
    } catch {
      response.status(503).json({
        message: "Unable to load admissions. Please try again.",
      });
    }
  });

  app.use((error, _request, response, _next) => {
    if (error.type === "entity.too.large") {
      response
        .status(413)
        .json({ message: "Registration request is too large." });
      return;
    }
    if (error.type === "entity.parse.failed") {
      response
        .status(400)
        .json({ message: "Send valid JSON registration data." });
      return;
    }
    response.status(500).json({ message: "Unable to process registration." });
  });

  return app;
}
