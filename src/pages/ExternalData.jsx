import axios from "axios";
import { useEffect, useRef, useState } from "react";

const usersEndpoint = "https://jsonplaceholder.typicode.com/users";
const columns = ["Name", "Username", "Email", "City", "Company"];

export default function ExternalData() {
  const [result, setResult] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const statusRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(usersEndpoint, { signal: controller.signal, timeout: 10_000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setResult(
            Array.isArray(data)
              ? { status: "success", users: data }
              : { status: "error" },
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ status: "error" });
      });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    statusRef.current?.focus();
    setResult({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  const users = result.users ?? [];
  let message = "Loading users…";
  if (result.status === "error") message = "Unable to load users";
  if (result.status === "success") {
    if (users.length === 0) message = "No users found";
    else message = `${users.length} ${users.length === 1 ? "user" : "users"}`;
  }

  return (
    <>
      <section className="module-hero dotted">
        <div className="container">
          <h1>External Data</h1>
          <p>Browse sample users from JSONPlaceholder.</p>
        </div>
      </section>
      <section className="section catalog-section" aria-label="User directory">
        <div className="container">
          <div className="external-data-toolbar">
            <p
              ref={statusRef}
              className="external-data-status"
              role="status"
              tabIndex={-1}
            >
              {message}
            </p>
            {users.length > 0 && (
              <p className="external-data-hint">Scroll to see all columns.</p>
            )}
          </div>
          {result.status === "error" && (
            <button
              className="button button-light"
              type="button"
              onClick={retry}
            >
              Retry
            </button>
          )}
          {users.length > 0 && (
            <div
              className="external-table-scroll"
              role="region"
              aria-label="Scrollable user table"
              tabIndex={0}
            >
              <table className="external-table" aria-label="External users">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column} scope="col">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <th scope="row">{user.name}</th>
                      <td>{user.username}</td>
                      <td>{user.email}</td>
                      <td>{user.address?.city}</td>
                      <td>{user.company?.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
