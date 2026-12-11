import { useEffect, useRef, useState } from "react";
import { KeyRound } from "lucide-react";
import { dashboardPath, useAuth } from "./auth-context.js";
import { Field } from "./Forms.jsx";
import { lmsRequest } from "./api.js";

const userTypes = ["Student", "Faculty", "Admin"].map((label) => ({
  label,
  value: label.toLowerCase(),
}));
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function PasswordForm({ changing }) {
  const { setAccount } = useAuth();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState({});
  const formRef = useRef(null);

  function invalid(fields, message) {
    setNotice({ fields, message });
    const field = Object.keys(fields ?? {})[0];
    if (field) formRef.current?.elements.namedItem(field)?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const errors = {};
    if (changing) {
      if (
        values.password.length < 15 ||
        values.password.length > 128 ||
        !values.password.trim()
      )
        errors.password = "Use 15 to 128 characters for the new password.";
      if (!values.confirmPassword || values.password !== values.confirmPassword)
        errors.confirmPassword = "Enter the same password again.";
    } else {
      values.email = values.email.trim();
      if (!emailPattern.test(values.email) || values.email.length > 254)
        errors.email = "Enter a valid email address.";
      if (!values.password || values.password.length > 128)
        errors.password = "Enter a password using up to 128 characters.";
      if (!userTypes.some(({ value }) => value === values.role))
        errors.role = "Select Student, Faculty, or Admin.";
    }
    if (Object.keys(errors).length) {
      invalid(errors, "Check the highlighted fields and try again.");
      return;
    }
    setPending(true);
    setNotice({});
    try {
      const { account } = await lmsRequest(
        changing ? "/auth/change-password" : "/auth/login",
        { body: values },
      );
      setAccount(account);
    } catch (error) {
      if (changing && error.status === 401) setAccount(null);
      if (!changing && error.status === 401 && formRef.current)
        formRef.current.elements.namedItem("password").value = "";
      invalid(error.fieldErrors, error.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="lms-form" noValidate>
      {!changing && (
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          maxLength={254}
          required
          errors={notice.fields}
        />
      )}
      <Field
        label={changing ? "New password" : "Password"}
        name="password"
        type="password"
        maxLength={128}
        autoComplete={changing ? "new-password" : "current-password"}
        required
        errors={notice.fields}
      />
      {changing ? (
        <Field
          label="Confirm new password"
          name="confirmPassword"
          type="password"
          maxLength={128}
          autoComplete="new-password"
          required
          errors={notice.fields}
        />
      ) : (
        <Field
          label="User Type"
          name="role"
          options={userTypes}
          required
          errors={notice.fields}
        />
      )}
      <button className="button button-dark" type="submit" disabled={pending}>
        {pending ? "Submitting…" : changing ? "Save password" : "Log in"}
      </button>
      <div role="alert" className="lms-error">
        {notice.message}
      </div>
    </form>
  );
}

export function SignOutButton() {
  const { setAccount } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setPending(true);
    setError("");
    try {
      await lmsRequest("/auth/logout", { body: {} });
      setAccount(null);
    } catch {
      setError("Unable to log out. Try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <button
        type="button"
        className="button button-light"
        disabled={pending}
        onClick={signOut}
      >
        {pending ? "Logging out…" : "Log out"}
      </button>
      {error && (
        <p role="alert" className="lms-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function Redirect({ to }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return (
    <p className="container lms-route-status" role="status">
      Opening your page…
    </p>
  );
}

export default function Login() {
  const { account, pending } = useAuth();
  const changing = account?.mustChangePassword;
  const title = changing ? "Set a new password" : "Log in";
  const heading = useRef(null);

  useEffect(() => {
    if (changing) heading.current?.focus();
  }, [changing]);

  if (account && !changing)
    return <Redirect to={dashboardPath(account.role)} />;

  return (
    <section className="lms-login dotted">
      <div className="container lms-login-inner">
        <div className="lms-login-intro">
          <span className="feature-icon" aria-hidden="true">
            <KeyRound />
          </span>
          <h1 ref={heading} tabIndex={-1}>
            {title}
          </h1>
          <p>
            {changing
              ? "Choose a password with 15 to 128 characters to open your dashboard."
              : "Use the account provided by your LMS staff."}
          </p>
        </div>
        <div className="module-card lms-login-card">
          {pending ? (
            <p role="status">Checking your session…</p>
          ) : (
            <PasswordForm
              key={changing ? "change" : "login"}
              changing={changing}
            />
          )}
          {changing ? (
            <SignOutButton />
          ) : (
            <a href="#/contact" className="text-action">
              Get help signing in
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
