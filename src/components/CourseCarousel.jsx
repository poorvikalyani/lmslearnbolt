import { useEffect, useRef, useState } from "react";
import Carousel from "bootstrap/js/dist/carousel";
import { ChevronLeft, ChevronRight, Layers3 } from "lucide-react";
import HomeMessage from "../localization/HomeMessage.jsx";
import { useHomeCopy } from "../localization/home-copy.js";

const slides = [
  {
    name: "MEAN Stack",
    description: "MongoDB · Express.js · Angular · Node.js",
  },
  { name: "MERN Stack", description: "MongoDB · Express.js · React · Node.js" },
  {
    name: "Full Stack",
    description: "Build skills across frontend and backend development.",
  },
];

export default function CourseCarousel() {
  const { text, locale } = useHomeCopy();
  const number = new Intl.NumberFormat(locale);
  const rootRef = useRef(null);
  const carouselRef = useRef(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const carousel = new Carousel(root, { interval: false, ride: false });
    carouselRef.current = carousel;
    const updateCurrent = (event) => setCurrent(event.to);
    root.addEventListener("slid.bs.carousel", updateCurrent);
    return () => {
      root.removeEventListener("slid.bs.carousel", updateCurrent);
      carousel.dispose();
      carouselRef.current = null;
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="carousel course-carousel"
      role="region"
      aria-roledescription={text("carousel")}
      aria-label={text("Featured courses")}
      tabIndex={0}
    >
      <div className="carousel-inner" aria-live="polite" aria-atomic="true">
        {slides.map(({ name, description }, index) => (
          <div
            className={`carousel-item${index === 0 ? " active" : ""}`}
            key={name}
            role="group"
            aria-roledescription={text("slide")}
            aria-label={text("{current} of {total}", {
              current: number.format(index + 1),
              total: number.format(slides.length),
            })}
            aria-hidden={current !== index}
          >
            <span className="feature-icon">
              <Layers3 size={28} aria-hidden="true" />
            </span>
            <div>
              <h2>{name}</h2>
              <p>
                {index === 2 ? (
                  <HomeMessage>{description}</HomeMessage>
                ) : (
                  <bdi>{description}</bdi>
                )}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="course-carousel-controls">
        <button
          type="button"
          className="button"
          aria-label={text("Previous course")}
          onClick={() => carouselRef.current?.prev()}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="course-carousel-indicators">
          {slides.map(({ name }, index) => (
            <button
              key={name}
              type="button"
              aria-label={text("Show {courseName}", { courseName: name })}
              aria-current={current === index ? "true" : undefined}
              onClick={() => carouselRef.current?.to(index)}
            />
          ))}
        </div>
        <button
          type="button"
          className="button"
          aria-label={text("Next course")}
          onClick={() => carouselRef.current?.next()}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
