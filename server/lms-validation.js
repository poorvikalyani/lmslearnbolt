export const roles = ["student", "faculty", "admin"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export class RequestError extends Error {
  constructor(status, message, fieldErrors) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function textField(value, limit, label, errors, key) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text.includes("\0")) errors[key] = `Enter a valid ${label}.`;
  else if (text.length > limit)
    errors[key] = `Use ${limit} characters or fewer.`;
  return text;
}

export function emailField(value, errors) {
  const normalized = typeof value === "string" ? value.toLowerCase() : value;
  const email = textField(normalized, 254, "email address", errors, "email");
  if (!errors.email && !emailPattern.test(email))
    errors.email = "Enter a valid email address.";
  return email;
}

export function newPasswordError(password) {
  if (
    typeof password !== "string" ||
    password.length < 15 ||
    password.length > 128 ||
    !password.trim()
  ) {
    return "Use 15 to 128 characters for the new password.";
  }
  return "";
}

export function validate(errors) {
  if (Object.keys(errors).length)
    throw new RequestError(
      422,
      "Check the highlighted fields and try again.",
      errors,
    );
}

export function profileFields(body) {
  const errors = {};
  const displayName = textField(
    body?.displayName,
    100,
    "display name",
    errors,
    "displayName",
  );
  const email = emailField(body?.email, errors);
  validate(errors);
  return { displayName, email };
}

export function ids(body, fields) {
  const errors = {};
  for (const [field, label] of Object.entries(fields)) {
    if (typeof body?.[field] !== "string" || !uuidPattern.test(body[field])) {
      errors[field] = `Select ${label}.`;
    }
  }
  validate(errors);
  return body;
}

export function courseFields(body, currencies) {
  const errors = {};
  const title = textField(body?.title, 120, "course title", errors, "title");
  const slug = textField(body?.slug, 100, "course slug", errors, "slug");
  const description = textField(
    body?.description,
    2000,
    "description",
    errors,
    "description",
  );
  const category = textField(
    body?.category,
    80,
    "category",
    errors,
    "category",
  );
  const { price, currency, published } = body ?? {};
  if (!errors.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    errors.slug = "Use lowercase letters, numbers, and hyphens.";
  if (typeof price !== "string" || !/^\d{1,8}(?:\.\d{1,2})?$/.test(price))
    errors.price = "Enter a nonnegative price with up to two decimal places.";
  if (!currencies.includes(currency))
    errors.currency = "Select an approved currency.";
  if (typeof published !== "boolean")
    errors.published = "Choose whether to publish the course.";
  validate(errors);
  return { title, slug, description, category, price, currency, published };
}
