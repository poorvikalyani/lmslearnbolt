import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Zap } from "lucide-react";
import "./Registration.css";

const fields = [
  {
    name: "fullName",
    label: "Full name",
    autoComplete: "name",
    maxLength: 100,
  },
  {
    name: "email",
    label: "Email address",
    autoComplete: "email",
    maxLength: 254,
    type: "email",
  },
  { name: "course", label: "Course", autoComplete: "off", maxLength: 100 },
  {
    name: "location",
    label: "Location",
    autoComplete: "address-level2",
    maxLength: 150,
  },
];
const emptyValues = { fullName: "", email: "", course: "", location: "" };

function validate(values) {
  const errors = {};
  for (const field of fields) {
    const value = values[field.name];
    if (!value) errors[field.name] = `Enter your ${field.label.toLowerCase()}.`;
    else if (value.length > field.maxLength) {
      errors[field.name] = `Use ${field.maxLength} characters or fewer.`;
    }
  }
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }
  return errors;
}

export default function Registration() {
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
  const pendingRef = useRef(false);
  const submissionRef = useRef(null);
  const requestRef = useRef(null);
  const invalidFieldRef = useRef(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  useEffect(() => {
    if (!saving && invalidFieldRef.current) {
      formRef.current?.elements.namedItem(invalidFieldRef.current)?.focus();
      invalidFieldRef.current = null;
    }
  }, [errors, saving]);

  function changeField(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setStatus("");
  }

  function focusInvalidField(fieldErrors) {
    const firstInvalid = fields.find((field) => fieldErrors[field.name]);
    invalidFieldRef.current = firstInvalid?.name;
  }

  async function submitRegistration(event) {
    event.preventDefault();
    if (pendingRef.current) return;

    const trimmedValues = Object.fromEntries(
      fields.map(({ name }) => [name, values[name].trim()]),
    );
    const fieldErrors = validate(trimmedValues);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      setStatus("Check the highlighted fields.");
      focusInvalidField(fieldErrors);
      return;
    }

    const payload = JSON.stringify(trimmedValues);
    if (submissionRef.current?.payload !== payload) {
      submissionRef.current = { payload, id: crypto.randomUUID() };
    }
    const controller = new AbortController();
    requestRef.current = controller;
    pendingRef.current = true;
    setSaving(true);
    setStatus("Submitting registration…");
    try {
      await axios.post(
        "/api/registrations",
        { ...trimmedValues, submissionId: submissionRef.current.id },
        { signal: controller.signal, timeout: 15_000 },
      );
      setValues(trimmedValues);
      setStatus("Registration submitted successfully.");
    } catch (error) {
      if (controller.signal.aborted) return;
      const serverErrors =
        error.response?.status === 422
          ? error.response.data?.fieldErrors
          : null;
      if (serverErrors && typeof serverErrors === "object") {
        const recognizedErrors = Object.fromEntries(
          fields
            .filter(({ name }) => typeof serverErrors[name] === "string")
            .map(({ name }) => [name, serverErrors[name]]),
        );
        setErrors(recognizedErrors);
        setStatus("Check the highlighted fields and submit again.");
        focusInvalidField(recognizedErrors);
      } else {
        setStatus(
          "Unable to submit registration. Your details are saved on this page. Please try again.",
        );
      }
    } finally {
      pendingRef.current = false;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  return (
    <div className="module-surface dotted">
      <div className="container registration-grid">
        <div className="module-intro">
          <span className="feature-icon">
            <Zap aria-hidden="true" />
          </span>
          <h1>Registration</h1>
          <p>Enter your details and the course you want to register for.</p>
        </div>
        <form
          ref={formRef}
          className="module-card registration-form"
          noValidate
          onSubmit={submitRegistration}
          aria-busy={saving}
        >
          <h2>Register for a course</h2>
          {fields.map((field) => (
            <div className="registration-field" key={field.name}>
              <label htmlFor={`registration-${field.name}`}>
                {field.label}
              </label>
              <input
                id={`registration-${field.name}`}
                name={field.name}
                type={field.type ?? "text"}
                autoComplete={field.autoComplete}
                maxLength={field.maxLength}
                value={values[field.name]}
                onChange={changeField}
                aria-invalid={errors[field.name] ? "true" : undefined}
                aria-describedby={
                  errors[field.name]
                    ? `registration-${field.name}-error`
                    : undefined
                }
                disabled={saving}
                required
              />
              {errors[field.name] && (
                <p
                  className="registration-field-error"
                  id={`registration-${field.name}-error`}
                >
                  {errors[field.name]}
                </p>
              )}
            </div>
          ))}
          <button
            className="button button-dark"
            type="submit"
            disabled={saving}
          >
            {saving ? "Submitting…" : "Submit"}{" "}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
          <p className="form-status" role="status">
            {status}
          </p>
        </form>
      </div>
    </div>
  );
}
