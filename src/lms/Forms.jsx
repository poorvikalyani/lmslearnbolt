import { useId, useRef, useState } from "react";
import { lmsRequest } from "./api.js";
import { useAuth } from "./auth-context.js";

export function Field({
  label,
  name,
  errors = {},
  options,
  type = "text",
  ...props
}) {
  const id = useId();
  const error = errors[name];
  const attributes = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    ...props,
  };
  if (type === "checkbox") {
    return (
      <div className="lms-field">
        <label className="lms-check" htmlFor={id}>
          <input type="checkbox" {...attributes} /> {label}
        </label>
        {error && (
          <p id={`${id}-error`} className="lms-error">
            {error}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="lms-field">
      <label htmlFor={id}>{label}</label>
      {options ? (
        <select {...attributes}>
          <option value="">Select {label.toLowerCase()}</option>
          {options.map(({ value, label: text }) => (
            <option value={value} key={value}>
              {text}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...attributes} />
      ) : (
        <input type={type} {...attributes} />
      )}
      {error && (
        <p id={`${id}-error`} className="lms-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function ActionForm({
  title,
  button,
  path,
  fields,
  afterSave,
  success,
  disabled,
  children,
}) {
  const heading = useId();
  const { setAccount } = useAuth();
  const formRef = useRef(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState({});

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    for (const field of fields) {
      if (field.type === "checkbox")
        body[field.name] = body[field.name] === "on";
    }
    setPending(true);
    setNotice({});
    try {
      const result = await lmsRequest(path, { body });
      form.reset();
      setNotice({
        message: result.message || success,
        temporaryPassword: result.temporaryPassword,
        profile: result.profile,
      });
      afterSave?.();
    } catch (error) {
      if (error.status === 401) setAccount(null);
      setNotice({ error: error.message, fields: error.fieldErrors });
      const firstField = Object.keys(error.fieldErrors ?? {})[0];
      if (firstField) formRef.current?.elements.namedItem(firstField)?.focus();
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="module-card lms-panel" aria-labelledby={heading}>
      <h2 id={heading}>{title}</h2>
      {children}
      <form ref={formRef} onSubmit={submit} className="lms-form" noValidate>
        {fields.map((field) => (
          <Field key={field.name} {...field} errors={notice.fields} />
        ))}
        <button
          type="submit"
          className="button button-dark"
          disabled={pending || disabled}
        >
          {pending ? "Saving…" : button}
        </button>
      </form>
      <div role="status" className="lms-notice">
        {notice.message && <p>{notice.message}</p>}
        {notice.temporaryPassword && (
          <div className="lms-credential">
            <p>
              Temporary password for {notice.profile.email}. Share it securely
              before it expires in 24 hours.
            </p>
            <code>{notice.temporaryPassword}</code>
            <button
              type="button"
              className="button button-light"
              onClick={() =>
                setNotice({ message: "Temporary password dismissed." })
              }
            >
              Dismiss password
            </button>
          </div>
        )}
      </div>
      {notice.error && (
        <p role="alert" className="lms-error">
          {notice.error}
        </p>
      )}
    </section>
  );
}
