import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Check,
  Compass,
  Diamond,
  GraduationCap,
  Layers3,
  Orbit,
  Pause,
  Play,
  Plus,
  Quote,
  Sparkles,
  Star,
  Target,
  Users,
  X,
  Zap,
} from "lucide-react";
import Dashboard from "../components/Dashboard.jsx";
import CourseExplorer from "../components/CourseExplorer.jsx";
import CourseCarousel from "../components/CourseCarousel.jsx";
import HomeMessage from "../localization/HomeMessage.jsx";
import { useHomeCopy } from "../localization/home-copy.js";

const brands = [
  { name: "ACME", icon: Orbit },
  { name: "GLOBEX", icon: Compass },
  { name: "Initech", icon: Layers3 },
  { name: "Umbrella", icon: Diamond },
  { name: "Hooli", icon: AudioLines },
];

const features = [
  {
    title: "AI content assistant",
    description:
      "Turn a rough outline into a first draft, then shape it with your own expertise.",
    icon: Sparkles,
  },
  {
    title: "Course library",
    description:
      "Discover courses by topic, check the lesson outline, and save what you want to learn next.",
    icon: BookOpen,
  },
  {
    title: "Learning analytics",
    description:
      "See what learners start and finish so you know where they might need support.",
    icon: ChartNoAxesColumnIncreasing,
  },
  {
    title: "Team learning",
    description:
      "Give learners a shared place to find the courses assigned to them.",
    icon: Users,
  },
  {
    title: "Flexible access",
    description:
      "Explore learning on your own or request access to a course through support.",
    icon: Layers3,
  },
  {
    title: "Progress tracking",
    description:
      "Pick up at your next lesson and see how close you are to finishing a course.",
    icon: Target,
  },
];

const steps = [
  {
    title: "Find your next skill",
    description:
      "Pick a course that fits what you want to learn and see which lessons it covers.",
  },
  {
    title: "Start learning",
    description:
      "Begin with a free course or ask support about access to a paid course.",
  },
  {
    title: "Build momentum",
    description:
      "Work through lessons at your pace and pick up where you left off.",
  },
];

const personas = [
  {
    label: "FOR LEARNERS",
    title: "Make your next move.",
    description:
      "Pick up a new skill, track your progress, and put what you learn to work.",
    href: "#/courses",
    action: "Explore courses",
    icon: GraduationCap,
    variant: "sage",
  },
  {
    label: "FOR TEAMS",
    title: "Grow better together.",
    description:
      "Give your team a place to learn the skills they need for the work ahead.",
    href: "#/contact",
    action: "Get in touch",
    icon: Users,
    variant: "yellow",
  },
  {
    label: "FOR CREATORS",
    title: "Teach what you know.",
    description:
      "Turn your expertise into clear, practical lessons that learners can apply.",
    href: "#/registration",
    action: "See registration",
    icon: Sparkles,
    variant: "charcoal",
  },
];

const testimonials = [
  {
    quote:
      "I can see what I’ve finished and jump straight into my next lesson. It makes learning after work feel manageable.",
    name: "Maya P.",
    role: "Learner",
    initials: "MP",
  },
  {
    quote:
      "Our team can find their assigned courses in one place. I spend less time chasing updates and more time helping people learn.",
    name: "Jordan L.",
    role: "Team lead",
    initials: "JL",
  },
  {
    quote:
      "Seeing the whole course as a series of small lessons made it easier to decide what to teach first.",
    name: "Alex R.",
    role: "Course creator",
    initials: "AR",
  },
];

function Hero() {
  return (
    <section className="hero dotted">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="pill hero-pill">
            <Sparkles size={15} aria-hidden="true" />{" "}
            <HomeMessage>NEW: AI Content Assistant 2.0</HomeMessage>
          </div>
          <h1>
            <HomeMessage>Build skills.</HomeMessage>
            <br />
            <span className="outline-text">
              <HomeMessage>Go further.</HomeMessage>
            </span>
          </h1>
          <p>
            <HomeMessage>
              {
                "Find your next course, build skills at your own pace, and see how far you’ve come. One learning portal for curious people and ambitious teams."
              }
            </HomeMessage>
          </p>
          <div className="action-row">
            <a
              className="button button-dark button-large"
              href="#/registration"
            >
              <HomeMessage>Start Free Trial</HomeMessage>{" "}
              <ArrowRight size={19} aria-hidden="true" />
            </a>
            <a className="button button-light" href="#/courses">
              <Play size={16} aria-hidden="true" />{" "}
              <HomeMessage>Explore Courses</HomeMessage>
            </a>
          </div>
        </div>
        <Dashboard />
      </div>
      <div className="container hero-course-slider">
        <CourseCarousel />
      </div>
    </section>
  );
}

function SocialProof() {
  const [paused, setPaused] = useState(false);
  const { text } = useHomeCopy();
  return (
    <section
      className="social-proof"
      aria-label={text("Illustrative organizations")}
    >
      <div className="container marquee-heading">
        <p>
          <HomeMessage>BUILT FOR TEAMS THAT KEEP LEARNING</HomeMessage>
        </p>
        <button
          type="button"
          className="marquee-toggle"
          aria-label={text(
            paused ? "Play brand marquee" : "Pause brand marquee",
          )}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <Play size={14} aria-hidden="true" />
          ) : (
            <Pause size={14} aria-hidden="true" />
          )}
        </button>
      </div>
      <div className="marquee">
        <div className={`marquee-track ${paused ? "is-paused" : ""}`}>
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="marquee-group"
              aria-hidden={copy ? true : undefined}
            >
              {brands.map(({ name, icon: Icon }) => (
                <span key={name}>
                  <Icon size={25} aria-hidden="true" />
                  {name}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CourseSection() {
  return (
    <section className="section" aria-labelledby="home-course-heading">
      <div className="container">
        <div className="section-heading">
          <h2 id="home-course-heading">
            <HomeMessage>Course</HomeMessage>
          </h2>
        </div>
        <CourseExplorer />
      </div>
    </section>
  );
}

function Comparison() {
  const groups = [
    {
      name: "The problem",
      title: "Learning gets lost.",
      items: [
        "Courses scattered across different tools",
        "No clear next step after a lesson",
        "Progress that’s hard to keep track of",
      ],
      icon: X,
      variant: "problem",
    },
    {
      name: "The solution",
      title: "Everything in reach.",
      items: [
        "Find courses and lesson outlines in one place",
        "Pick up with the next unfinished lesson",
        "See what you’ve completed as you go",
      ],
      icon: Check,
      variant: "solution",
    },
  ];
  return (
    <section className="section comparison-section">
      <div className="container">
        <div className="section-heading">
          <h2>
            <HomeMessage>Learning should be simpler.</HomeMessage>
          </h2>
        </div>
        <div className="comparison-grid">
          {groups.map(({ name, title, items, icon: Icon, variant }) => (
            <article key={name} className={`comparison-card ${variant}`}>
              <span className="eyebrow">
                <HomeMessage>{name}</HomeMessage>
              </span>
              <h3>
                <HomeMessage>{title}</HomeMessage>
              </h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>
                    <span>
                      <Icon size={16} strokeWidth={2.6} aria-hidden="true" />
                    </span>
                    <HomeMessage>{item}</HomeMessage>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section
      id="features"
      className="section feature-section dotted"
      aria-labelledby="features-heading"
    >
      <div className="container">
        <div className="section-heading">
          <h2 id="features-heading" tabIndex={-1}>
            <HomeMessage>Tools to keep learning moving.</HomeMessage>
          </h2>
          <p>
            <HomeMessage>
              Find what to learn, stay on track, and help others do the same.
            </HomeMessage>
          </p>
        </div>
        <div className="feature-grid">
          {features.map(({ title, description, icon: Icon }) => (
            <article className="feature-card" key={title}>
              <span className="feature-icon">
                <Icon size={29} strokeWidth={2} aria-hidden="true" />
              </span>
              <h3>
                <HomeMessage>{title}</HomeMessage>
              </h3>
              <p>
                <HomeMessage>{description}</HomeMessage>
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { locale } = useHomeCopy();
  const stepNumber = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
  return (
    <section
      id="how-it-works"
      className="section steps-section"
      aria-labelledby="steps-heading"
    >
      <div className="container">
        <div className="section-heading">
          <h2 id="steps-heading" tabIndex={-1}>
            <HomeMessage>How it works.</HomeMessage>
          </h2>
        </div>
        <ol className="steps-grid">
          {steps.map(({ title, description }, index) => (
            <li key={title}>
              <span className="step-number" aria-hidden="true">
                {stepNumber.format(index + 1)}
              </span>
              <h3>
                <HomeMessage>{title}</HomeMessage>
              </h3>
              <p>
                <HomeMessage>{description}</HomeMessage>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Personas() {
  return (
    <section className="section personas-section">
      <div className="container">
        <div className="section-heading">
          <h2>
            <HomeMessage>Who’s it for?</HomeMessage>
          </h2>
        </div>
        <div className="persona-grid">
          {personas.map(
            ({
              label,
              title,
              description,
              href,
              action,
              icon: Icon,
              variant,
            }) => (
              <article
                key={label}
                className={`persona-card persona-${variant}`}
              >
                <span className="pill">
                  <HomeMessage>{label}</HomeMessage>
                </span>
                <Icon
                  className="persona-icon"
                  size={46}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h3>
                  <HomeMessage>{title}</HomeMessage>
                </h3>
                <p>
                  <HomeMessage>{description}</HomeMessage>
                </p>
                <a className="text-action" href={href}>
                  <HomeMessage>{action}</HomeMessage>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </article>
            ),
          )}
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const { text, locale, fallbackLanguage } = useHomeCopy();
  const rating = new Intl.NumberFormat(locale).format(5);
  return (
    <section className="section testimonial-section">
      <div className="container">
        <div className="section-heading">
          <h2>
            <HomeMessage>What learning can look like.</HomeMessage>
          </h2>
          <p>
            <HomeMessage>
              Illustrative testimonials from learners, teams, and creators.
            </HomeMessage>
          </p>
        </div>
        <div className="testimonial-grid">
          {testimonials.map(({ quote, name, role, initials }) => (
            <figure className="testimonial-card" key={name}>
              <div className="testimonial-top">
                <span
                  className="stars"
                  role="img"
                  aria-label={text("{rating} out of {total} stars", {
                    rating,
                    total: rating,
                  })}
                >
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      size={18}
                      fill="#ffbc2e"
                      aria-hidden="true"
                    />
                  ))}
                </span>
                <Quote size={24} aria-hidden="true" />
              </div>
              <blockquote lang={fallbackLanguage(quote)}>
                <HomeMessage values={{ quote: text(quote) }}>
                  {"“{quote}”"}
                </HomeMessage>
              </blockquote>
              <figcaption>
                <span className="testimonial-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span>
                  <strong>
                    <bdi>{name}</bdi>
                  </strong>
                  <small>
                    <HomeMessage>{role}</HomeMessage>
                  </small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCallToAction() {
  return (
    <section className="section final-cta dotted">
      <div className="container">
        <span className="final-cta-icon">
          <Zap fill="currentColor" size={35} aria-hidden="true" />
        </span>
        <h2>
          <HomeMessage>Ready to learn something new?</HomeMessage>
        </h2>
        <a className="button button-dark button-large" href="#/registration">
          <HomeMessage>Start Free Trial</HomeMessage>{" "}
          <ArrowRight size={19} aria-hidden="true" />
        </a>
        <Plus
          className="cta-decoration cta-decoration-left"
          size={50}
          aria-hidden="true"
        />
        <Sparkles
          className="cta-decoration cta-decoration-right"
          size={50}
          aria-hidden="true"
        />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <SocialProof />
      <CourseSection />
      <Comparison />
      <Features />
      <HowItWorks />
      <Personas />
      <Testimonials />
      <FinalCallToAction />
    </>
  );
}
