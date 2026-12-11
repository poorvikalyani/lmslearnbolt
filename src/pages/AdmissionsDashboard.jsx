import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChartNoAxesColumnIncreasing } from "lucide-react";
import "./AdmissionsDashboard.css";

const endpoint = "/api/dashboard/admissions";

function normalizeGroups(groups) {
  if (!Array.isArray(groups)) return null;
  if (
    groups.some(
      (entry) =>
        typeof entry?.name !== "string" ||
        !entry.name.trim() ||
        !Number.isSafeInteger(entry.count) ||
        entry.count < 1,
    )
  ) {
    return null;
  }
  return [...groups].sort(
    (first, second) =>
      second.count - first.count || first.name.localeCompare(second.name),
  );
}

function normalizeAdmissions(data) {
  if (
    !Number.isSafeInteger(data?.totalAdmissions) ||
    data.totalAdmissions < 0
  ) {
    return null;
  }
  const byCourse = normalizeGroups(data.byCourse);
  const byLocation = normalizeGroups(data.byLocation);
  if (!byCourse || !byLocation) return null;
  return { totalAdmissions: data.totalAdmissions, byCourse, byLocation };
}

function leaders(groups) {
  if (groups.length === 0) return "—";
  return groups
    .filter((entry) => entry.count === groups[0].count)
    .map((entry) => entry.name)
    .join(", ");
}

function AdmissionsChart({ title, axis, entries, id }) {
  const maximum = entries[0]?.count ?? 0;

  return (
    <section className="admissions-chart" aria-labelledby={id}>
      <div className="admissions-chart-heading">
        <span className="admissions-chart-icon" aria-hidden="true">
          <ChartNoAxesColumnIncreasing size={22} />
        </span>
        <h2 id={id}>{title}</h2>
      </div>
      <div className="admissions-chart-axes">
        <span>{axis}</span>
        <span>Admissions</span>
      </div>
      <ol className="admissions-chart-rows">
        {entries.map(({ name, count }, index) => (
          <li className="admissions-chart-row" key={name}>
            <span className="admissions-chart-category">{name}</span>
            <div className="admissions-chart-track">
              <div
                className={`admissions-chart-bar admissions-chart-bar-${index % 3}`}
                style={{ "--bar-width": `${(count / maximum) * 100}%` }}
              >
                <strong>{count}</strong>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="admissions-chart-scale" aria-hidden="true">
        <span>0</span>
        <span>{maximum}</span>
      </div>
      <p className="admissions-chart-axis-title">Admissions</p>
    </section>
  );
}

export default function AdmissionsDashboard() {
  const [result, setResult] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const statusRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(endpoint, { signal: controller.signal, timeout: 10_000 })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        const admissions = normalizeAdmissions(data);
        setResult(
          admissions ? { status: "success", admissions } : { status: "error" },
        );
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

  const admissions = result.admissions;
  const isEmpty =
    result.status === "success" && admissions.totalAdmissions === 0;
  const statusText =
    result.status === "loading"
      ? "Loading admissions…"
      : result.status === "error"
        ? "Unable to load admissions"
        : isEmpty
          ? "No admissions yet"
          : `${admissions.totalAdmissions} ${admissions.totalAdmissions === 1 ? "admission" : "admissions"}`;

  return (
    <>
      <section className="module-hero dotted admissions-hero">
        <div className="container">
          <span className="admissions-eyebrow">LIVE REGISTRATION DATA</span>
          <h1>Admissions dashboard</h1>
          <p>See how course registrations compare by course and location.</p>
        </div>
      </section>
      <section
        className="section admissions-section"
        aria-label="Admissions overview"
        aria-busy={result.status === "loading"}
      >
        <div className="container">
          <div className="admissions-status-row">
            <p
              ref={statusRef}
              role="status"
              tabIndex={-1}
              className="admissions-status"
            >
              {statusText}
            </p>
            {result.status === "error" && (
              <button
                className="button button-light"
                type="button"
                onClick={retry}
              >
                Retry <ArrowUpRight size={17} aria-hidden="true" />
              </button>
            )}
          </div>
          {result.status === "success" && (
            <>
              <dl className="admissions-metrics">
                <div className="admissions-metric admissions-metric-total">
                  <dt>Total Admissions</dt>
                  <dd>{admissions.totalAdmissions}</dd>
                </div>
                <div className="admissions-metric admissions-metric-course">
                  <dt>Course with the Most Admissions</dt>
                  <dd>{leaders(admissions.byCourse)}</dd>
                </div>
                <div className="admissions-metric admissions-metric-location">
                  <dt>Location with the Most Admissions</dt>
                  <dd>{leaders(admissions.byLocation)}</dd>
                </div>
              </dl>
              {isEmpty ? (
                <div className="admissions-empty">
                  <h2>No admissions to chart</h2>
                  <p>
                    Registrations will appear here after someone submits the
                    form.
                  </p>
                  <a className="button button-dark" href="#/registration">
                    Open Registration{" "}
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <div className="admissions-charts">
                  <AdmissionsChart
                    title="Admissions by Course"
                    axis="Course"
                    entries={admissions.byCourse}
                    id="admissions-by-course"
                  />
                  <AdmissionsChart
                    title="Admissions by Location"
                    axis="Location"
                    entries={admissions.byLocation}
                    id="admissions-by-location"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
