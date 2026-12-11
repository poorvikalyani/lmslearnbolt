import { useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Heart,
  LockKeyhole,
  Play,
  Trash2,
} from "lucide-react";
import { coursePrice, courses } from "../content.js";

const views = [
  { id: "todo", label: "To Do", icon: BookOpen },
  { id: "completed", label: "Completed", icon: CheckCircle2 },
  { id: "wishlist", label: "Wishlist", icon: Heart },
];
const emptyViews = {
  todo: [
    "A fresh start awaits.",
    "Assigned and enrolled courses will appear here.",
  ],
  completed: [
    "Your next milestone starts here.",
    "Finish every required lesson to add a course here.",
  ],
  wishlist: [
    "Make room for your next skill.",
    "Save courses from the catalog to find them here.",
  ],
};

function initialSamples() {
  return {
    enrollments: [
      { slug: "react-fundamentals", complete: 1, date: null },
      { slug: "sql-essentials", complete: 0, date: null },
      { slug: "excel-for-data-analysis", complete: 3, date: "2026-12-01" },
    ],
    wishlist: ["web-accessibility", "project-management-basics"],
  };
}

const completionDate = (date) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));

export default function Activity() {
  const [preview, setPreview] = useState(false);
  const [activeView, setActiveView] = useState("todo");
  const [samples, setSamples] = useState(initialSamples);
  const [openCourse, setOpenCourse] = useState(null);
  const [message, setMessage] = useState("");
  const tabRefs = useRef({});
  const statusRef = useRef(null);
  const toDo = samples.enrollments.filter(
    (item) =>
      item.complete <
      courses.find((course) => course.slug === item.slug).lessons.length,
  );
  const completed = samples.enrollments.filter(
    (item) =>
      item.complete ===
      courses.find((course) => course.slug === item.slug).lessons.length,
  );
  const counts = {
    todo: toDo.length,
    completed: completed.length,
    wishlist: samples.wishlist.length,
  };
  const visibleItems = activeView === "todo" ? toDo : completed;
  const empty =
    activeView === "wishlist"
      ? samples.wishlist.length === 0
      : visibleItems.length === 0;

  function selectView(id) {
    setActiveView(id);
    setOpenCourse(null);
    setMessage("");
  }

  function navigateTabs(event, index) {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % views.length;
    if (event.key === "ArrowLeft")
      next = (index + views.length - 1) % views.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = views.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    selectView(views[next].id);
    tabRefs.current[views[next].id]?.focus();
  }

  function announce(text) {
    setMessage(text);
    statusRef.current?.focus();
  }

  function completeLesson(slug) {
    const item = samples.enrollments.find((entry) => entry.slug === slug);
    const course = courses.find((entry) => entry.slug === slug);
    const next = Math.min(item.complete + 1, course.lessons.length);
    const finished = next === course.lessons.length;
    setSamples((previous) => ({
      ...previous,
      enrollments: previous.enrollments.map((entry) =>
        entry.slug === slug
          ? {
              ...entry,
              complete: next,
              date: finished ? new Date().toISOString().slice(0, 10) : null,
            }
          : entry,
      ),
    }));
    if (finished) setOpenCourse(null);
    announce(
      finished
        ? `${course.name} moved to Completed in this preview.`
        : `Sample lesson complete. Next: ${course.lessons[next]}.`,
    );
  }

  function removeSaved(slug) {
    const course = courses.find((entry) => entry.slug === slug);
    setSamples((previous) => ({
      ...previous,
      wishlist: previous.wishlist.filter((saved) => saved !== slug),
    }));
    announce(`${course.name} removed from the sample wishlist.`);
  }

  function enrollSample(slug) {
    setSamples((previous) => ({
      enrollments: previous.enrollments.some((entry) => entry.slug === slug)
        ? previous.enrollments
        : [...previous.enrollments, { slug, complete: 0, date: null }],
      wishlist: previous.wishlist.filter((saved) => saved !== slug),
    }));
    announce("Sample free course added to To Do and removed from Wishlist.");
  }

  function resetPreview() {
    setSamples(initialSamples());
    setActiveView("todo");
    setOpenCourse(null);
    announce("Sample activity reset. Changes are never saved to an account.");
  }

  return (
    <>
      <section className="module-hero dotted activity-hero">
        <div className="container activity-hero-grid">
          <div>
            <span className="pill">
              <BookOpen size={15} aria-hidden="true" /> YOUR LEARNING SPACE
            </span>
            <h1>
              Small steps.
              <br />
              Big progress.
            </h1>
            <p>
              Your courses, your pace. Pick up where you left off and make your
              next skill happen.
            </p>
          </div>
          <div className="activity-note">
            <span className="feature-icon">
              <CheckCircle2 size={28} aria-hidden="true" />
            </span>
            <h2>A little learning goes a long way.</h2>
            <p>One lesson today. A new possibility tomorrow.</p>
          </div>
        </div>
      </section>

      <section
        className="section catalog-section"
        aria-labelledby="activity-heading"
      >
        <div className="container">
          <div className="activity-heading">
            <div>
              <p className="eyebrow">KEEP YOUR MOMENTUM</p>
              <h2 id="activity-heading">Activity</h2>
            </div>
            <a className="text-action" href="#/courses">
              Browse courses <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>

          {!preview ? (
            <div className="module-card activity-signin">
              <span className="feature-icon">
                <LockKeyhole aria-hidden="true" />
              </span>
              <h3>Your learning belongs to you.</h3>
              <p>
                Activity is for signed-in learners. Sign in with a Student
                account to view your enrolled and assigned courses.
              </p>
              <div className="action-row">
                <a className="button button-light" href="#/login">
                  Log in
                </a>
                <button
                  className="button button-dark"
                  type="button"
                  onClick={() => {
                    setPreview(true);
                    tabRefs.current.todo?.focus();
                  }}
                >
                  Explore sample activity{" "}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
                <a className="text-action" href="#/contact">
                  Get help with access
                </a>
              </div>
            </div>
          ) : (
            <div className="activity-preview-notice">
              <div>
                <strong>Sample activity</strong>
                <p>
                  Try the learning flow with example courses. No account data is
                  shown. Changes reset when you leave or refresh.
                </p>
              </div>
              <button
                className="text-action activity-text-button"
                type="button"
                onClick={resetPreview}
              >
                Reset sample
              </button>
            </div>
          )}

          <div
            className="activity-tabs"
            role="tablist"
            aria-label="Activity views"
          >
            {views.map(({ id, label, icon: Icon }, index) => (
              <button
                key={id}
                ref={(element) => {
                  tabRefs.current[id] = element;
                }}
                id={`activity-tab-${id}`}
                role="tab"
                type="button"
                aria-selected={activeView === id}
                aria-controls={`activity-panel-${id}`}
                tabIndex={activeView === id ? 0 : -1}
                onClick={() => selectView(id)}
                onKeyDown={(event) => navigateTabs(event, index)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
                <span className="activity-count">
                  {preview ? counts[id] : "0"}
                </span>
              </button>
            ))}
          </div>
          <p
            className="activity-status"
            role="status"
            tabIndex={-1}
            ref={statusRef}
          >
            {message}
          </p>

          {views.map(({ id, label }) => (
            <div
              key={id}
              id={`activity-panel-${id}`}
              role="tabpanel"
              aria-labelledby={`activity-tab-${id}`}
              tabIndex={0}
              hidden={activeView !== id}
            >
              {activeView === id &&
                (!preview || empty ? (
                  <div className="activity-empty">
                    <span className="feature-icon">
                      <BookOpen aria-hidden="true" />
                    </span>
                    <h3>{emptyViews[id][0]}</h3>
                    <p>
                      {preview
                        ? emptyViews[id][1]
                        : `Your ${label.toLowerCase()} courses will appear here after sign-in is available.`}
                    </p>
                    <a className="button button-light" href="#/courses">
                      Explore courses{" "}
                      <ArrowRight size={17} aria-hidden="true" />
                    </a>
                  </div>
                ) : id === "wishlist" ? (
                  <div className="activity-grid">
                    {samples.wishlist.map((slug) => {
                      const course = courses.find((item) => item.slug === slug);
                      return (
                        <article
                          className="feature-card activity-card"
                          key={slug}
                        >
                          <div className="course-meta">
                            <span className="pill">{course.category}</span>
                            <strong>{coursePrice(course.price)}</strong>
                          </div>
                          <h3>{course.name}</h3>
                          <p>{course.description}</p>
                          <div className="activity-card-actions">
                            {course.price === 0 ? (
                              <button
                                className="button button-dark"
                                type="button"
                                onClick={() => enrollSample(slug)}
                              >
                                Try free enrollment{" "}
                                <ArrowRight size={16} aria-hidden="true" />
                              </button>
                            ) : (
                              <a
                                className="button button-dark"
                                href="#/contact"
                              >
                                Request access{" "}
                                <ArrowRight size={16} aria-hidden="true" />
                              </a>
                            )}
                            <a
                              className="text-action"
                              href={`#/courses/${slug}`}
                            >
                              View course
                            </a>
                            <button
                              className="activity-remove"
                              type="button"
                              aria-label={`Remove ${course.name} from sample wishlist`}
                              onClick={() => removeSaved(slug)}
                            >
                              <Trash2 size={16} aria-hidden="true" /> Remove
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="activity-grid">
                    {visibleItems.map((item) => {
                      const course = courses.find(
                        (entry) => entry.slug === item.slug,
                      );
                      const isComplete =
                        item.complete === course.lessons.length;
                      const expanded = openCourse === item.slug;
                      return (
                        <article
                          className="feature-card activity-card"
                          key={item.slug}
                        >
                          <div className="course-meta">
                            <span className="pill">{course.category}</span>
                            <span
                              className={`pill ${isComplete ? "activity-done" : "activity-in-progress"}`}
                            >
                              {isComplete ? (
                                <Check size={14} aria-hidden="true" />
                              ) : null}
                              {isComplete
                                ? "Completed"
                                : item.complete
                                  ? "In progress"
                                  : "Not started"}
                            </span>
                          </div>
                          <h3>{course.name}</h3>
                          <p>
                            {isComplete
                              ? `Completed ${completionDate(item.date)}`
                              : `${item.complete} of ${course.lessons.length} required lessons complete`}
                          </p>
                          <progress
                            value={item.complete}
                            max={course.lessons.length}
                            aria-label={`${course.name} lesson progress`}
                          />
                          <div className="activity-card-actions">
                            <button
                              className="button button-dark"
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={`lessons-${item.slug}`}
                              onClick={() =>
                                setOpenCourse(expanded ? null : item.slug)
                              }
                            >
                              {isComplete
                                ? "Review"
                                : item.complete
                                  ? "Resume"
                                  : "Start"}
                              <Play size={15} aria-hidden="true" />
                            </button>
                            <a
                              className="text-action"
                              href={`#/courses/${item.slug}`}
                            >
                              Course details
                            </a>
                          </div>
                          <div
                            id={`lessons-${item.slug}`}
                            hidden={!expanded}
                            className="activity-lessons"
                          >
                            <h4>
                              {isComplete
                                ? "Review lesson outline"
                                : "Sample lesson outline"}
                            </h4>
                            <ol>
                              {course.lessons.map((lesson, index) => (
                                <li
                                  key={lesson}
                                  aria-current={
                                    !isComplete && index === item.complete
                                      ? "step"
                                      : undefined
                                  }
                                >
                                  <span>{lesson}</span>
                                  <small>
                                    {index < item.complete
                                      ? "Complete"
                                      : index === item.complete
                                        ? "Up next"
                                        : "Not started"}
                                  </small>
                                </li>
                              ))}
                            </ol>
                            {!isComplete && (
                              <>
                                <p>
                                  <strong>Up next:</strong>{" "}
                                  {course.lessons[item.complete]}
                                </p>
                                <p>
                                  This is an outline preview, not a lesson. Try
                                  marking this sample step complete.
                                </p>
                                <button
                                  className="button button-light"
                                  type="button"
                                  onClick={() => completeLesson(item.slug)}
                                >
                                  Complete sample step{" "}
                                  <Check size={16} aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ))}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
