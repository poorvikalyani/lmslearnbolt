import { ArrowLeft, ArrowRight, BookOpen, Check, Mail } from "lucide-react";
import CourseExplorer from "../components/CourseExplorer.jsx";
import { coursePrice, supportEmail } from "../content.js";
import { PublishedCatalog } from "../lms/Dashboards.jsx";

export function Courses() {
  return (
    <>
      <section className="module-hero dotted">
        <div className="container">
          <h1>Courses</h1>
          <p>
            Explore MEAN Stack, MERN Stack, and Full Stack. Select a MEAN
            subcourse to view its introduction.
          </p>
        </div>
      </section>
      <section
        className="section catalog-section"
        aria-label="Course selection"
      >
        <div className="container">
          <CourseExplorer searchable />
        </div>
      </section>
      <div className="section lms-public-catalog">
        <div className="container">
          <PublishedCatalog />
        </div>
      </div>
    </>
  );
}

export function CourseDetail({ course }) {
  return (
    <>
      <section className="module-hero dotted">
        <div className="container">
          <a className="text-action back-action" href="#/courses">
            <ArrowLeft size={16} aria-hidden="true" /> All courses
          </a>
          <h1>{course.name}</h1>
          <p>{course.description}</p>
        </div>
      </section>
      <section className="section">
        <div className="container detail-grid">
          <article className="module-card">
            <span className="feature-icon">
              <BookOpen aria-hidden="true" />
            </span>
            <h2>Lesson outline</h2>
            <ol className="lesson-list">
              {course.lessons.map((lesson) => (
                <li key={lesson}>{lesson}</li>
              ))}
            </ol>
          </article>
          <aside className="module-card module-accent">
            <span className="pill">{course.category}</span>
            <h2>{coursePrice(course.price)}</h2>
            {course.price === 0 ? (
              <>
                <p>
                  Visit the registration preview to see how learners will get
                  started.
                </p>
                <a className="button button-dark" href="#/registration">
                  See registration <ArrowRight size={17} aria-hidden="true" />
                </a>
              </>
            ) : (
              <>
                <p>
                  Illustrative price. Paid course access is handled by LMS
                  support.
                </p>
                <a className="button button-dark" href="#/contact">
                  Contact Us <ArrowRight size={17} aria-hidden="true" />
                </a>
              </>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}

export function Contact() {
  return (
    <div className="module-surface dotted">
      <div className="container registration-grid">
        <div className="module-intro">
          <span className="feature-icon">
            <Mail aria-hidden="true" />
          </span>
          <h1>Contact Us</h1>
          <p>
            Find out where to get help with courses, access, and your learner
            account.
          </p>
        </div>
        <article className="module-card contact-card">
          <h2>LMS support</h2>
          <p>
            This preview shows a sample address. The support team will publish a
            live contact before launch.
          </p>
          <a
            className="text-action email-action"
            href={`mailto:${supportEmail}`}
          >
            {supportEmail}
          </a>
          <ul className="contact-topics">
            <li>
              <Check size={17} aria-hidden="true" /> Course access and
              enrollment
            </li>
            <li>
              <Check size={17} aria-hidden="true" /> Learning progress and
              account help
            </li>
          </ul>
        </article>
      </div>
    </div>
  );
}

export function MissingPage() {
  return (
    <section className="module-hero dotted">
      <div className="container">
        <h1>Page not found.</h1>
        <p>Head back to the homepage or browse the sample catalog.</p>
        <a className="button button-dark" href="#/home">
          Go home <ArrowRight size={17} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
