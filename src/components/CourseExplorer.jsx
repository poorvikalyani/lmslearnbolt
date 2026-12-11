import { useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import HomeMessage from "../localization/HomeMessage.jsx";
import { useHomeCopy } from "../localization/home-copy.js";

const subcourses = ["MongoDB", "Express.js", "Angular", "Node.js"];
const stackCourses = [
  { name: "MEAN Stack", subcourses },
  { name: "MERN Stack", subcourses: [] },
  { name: "Full Stack", subcourses: [] },
];

export default function CourseExplorer({ searchable = false }) {
  const { text } = useHomeCopy();
  const [query, setQuery] = useState("");
  const [meanExpanded, setMeanExpanded] = useState(false);
  const [selectedSubcourse, setSelectedSubcourse] = useState(null);
  const searchRef = useRef(null);
  const id = useId();
  const searchId = `${id}-search`;
  const listId = `${id}-subcourses`;
  const contentId = `${id}-content`;
  const term = query.trim().toLowerCase();
  const matches = stackCourses.filter((course) =>
    [course.name, ...course.subcourses].some((name) =>
      name.toLowerCase().includes(term),
    ),
  );
  const meanVisible = matches.some((course) => course.name === "MEAN Stack");
  const Heading = searchable ? "h2" : "h3";

  function searchCourses(event) {
    const value = event.target.value;
    setQuery(value);
    const searchTerm = value.trim().toLowerCase();
    if (
      searchTerm &&
      subcourses.some((name) => name.toLowerCase().includes(searchTerm))
    ) {
      setMeanExpanded(true);
    }
  }

  return (
    <>
      {searchable && (
        <>
          <div className="catalog-search">
            <label htmlFor={searchId}>Search courses</label>
            <div className="search-wrap">
              <Search size={20} aria-hidden="true" />
              <input
                ref={searchRef}
                id={searchId}
                type="search"
                placeholder="Try MEAN, MERN, or Angular"
                value={query}
                onChange={searchCourses}
              />
            </div>
          </div>
          <p className="results-count" role="status">
            {matches.length} {matches.length === 1 ? "course" : "courses"}
          </p>
        </>
      )}
      {matches.length === 0 ? (
        <div className="module-card empty-state">
          <h2>No courses found.</h2>
          <p>Try another keyword or browse all courses.</p>
          <button
            className="button button-light"
            type="button"
            onClick={() => {
              setQuery("");
              searchRef.current?.focus();
            }}
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="feature-grid home-course-grid">
          {matches.map((course) => (
            <article
              className="feature-card home-course-card"
              key={course.name}
            >
              <Heading>
                {course.subcourses.length > 0 ? (
                  <button
                    className="home-course-toggle"
                    type="button"
                    aria-expanded={meanExpanded}
                    aria-controls={listId}
                    onClick={() => setMeanExpanded((expanded) => !expanded)}
                  >
                    {course.name}
                    <ChevronDown size={24} aria-hidden="true" />
                  </button>
                ) : (
                  course.name
                )}
              </Heading>
              {course.subcourses.length > 0 && (
                <ul
                  id={listId}
                  className="home-subcourses"
                  hidden={!meanExpanded}
                >
                  {course.subcourses.map((name) => (
                    <li key={name}>
                      <button
                        className="home-subcourse-button"
                        type="button"
                        aria-pressed={selectedSubcourse === name}
                        aria-controls={contentId}
                        onClick={() => setSelectedSubcourse(name)}
                      >
                        {name}
                        {selectedSubcourse === name && (
                          <Check size={18} aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      )}
      {meanVisible && (
        <div
          id={contentId}
          className="home-course-content"
          role="region"
          aria-label={text("Course content")}
          aria-live="polite"
          aria-atomic="true"
        >
          {selectedSubcourse ? (
            <Heading>
              <HomeMessage values={{ courseName: selectedSubcourse }}>
                {"Introduction to {courseName}"}
              </HomeMessage>
            </Heading>
          ) : (
            <p>
              <HomeMessage>
                Expand MEAN Stack and select a subcourse to get started.
              </HomeMessage>
            </p>
          )}
        </div>
      )}
    </>
  );
}
