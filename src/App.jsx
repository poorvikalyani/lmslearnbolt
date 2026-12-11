import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Footer, Header } from "./components/SiteShell.jsx";
import CourseCarousel from "./components/CourseCarousel.jsx";
import PdfChatbot from "./components/PdfChatbot.jsx";
import { courses } from "./content.js";
import ExternalData from "./pages/ExternalData.jsx";
import Activity from "./pages/Activity.jsx";
import Home from "./pages/Home.jsx";
import Registration from "./pages/Registration.jsx";
import AdmissionsDashboard from "./pages/AdmissionsDashboard.jsx";
import { AuthProvider } from "./lms/AuthProvider.jsx";
import { useAuth } from "./lms/auth-context.js";
import RoleDashboard, { StudentActivity } from "./lms/Dashboards.jsx";
import Login from "./lms/Login.jsx";
import { englishCopy, HomeCopy } from "./localization/home-copy.js";
import { useHomeLanguage } from "./localization/use-home-language.js";
import "./lms/lms.css";
import {
  Contact,
  CourseDetail,
  Courses,
  MissingPage,
} from "./pages/Modules.jsx";

const homeHash = "#/home";
const homeTitle = "LMS Portal";
const homeSections = {
  features: "features-heading",
  "how-it-works": "steps-heading",
};
const dashboardTitles = {
  student: "Student Dashboard",
  faculty: "Faculty Dashboard",
  admin: "Admin Dashboard",
};

function ActivityRoute() {
  const { account } = useAuth();
  return account?.role === "student" && !account.mustChangePassword ? (
    <StudentActivity />
  ) : (
    <Activity />
  );
}

function getView(hash) {
  const [route, slug, extra] = hash.slice(2).split("/");
  if (!hash.startsWith("#/") || extra)
    return { title: "Page not found", view: <MissingPage /> };
  if (route === "home" && (!slug || Object.hasOwn(homeSections, slug))) {
    return {
      title: homeTitle,
      view: <Home />,
      section: homeSections[slug],
      isHome: true,
    };
  }
  if (route === "courses") {
    if (!slug)
      return { title: "Courses", view: <Courses />, courseBanner: true };
    const course = courses.find((item) => item.slug === slug);
    if (course)
      return { title: course.name, view: <CourseDetail course={course} /> };
  }
  if (route === "registration" && !slug)
    return { title: "Registration", view: <Registration /> };
  if (route === "external-data" && !slug)
    return { title: "External Data", view: <ExternalData /> };
  if (route === "dashboard" && !slug)
    return { title: "Admissions dashboard", view: <AdmissionsDashboard /> };
  if (route === "login" && !slug) return { title: "Log in", view: <Login /> };
  if (slug === "dashboard" && Object.hasOwn(dashboardTitles, route))
    return {
      title: dashboardTitles[route],
      view: <RoleDashboard key={route} role={route} />,
    };
  if (route === "activity" && !slug)
    return { title: "Activity", view: <ActivityRoute /> };
  if (route === "contact" && !slug)
    return { title: "Contact Us", view: <Contact /> };
  return { title: "Page not found", view: <MissingPage /> };
}

function moveToContent(section) {
  if (section) {
    const heading = document.getElementById(section);
    heading?.focus({ preventScroll: true });
    heading?.closest("section")?.scrollIntoView();
    return;
  }
  window.scrollTo(0, 0);
  document.getElementById("main-content")?.focus({ preventScroll: true });
}

function AppRoutes() {
  const [hash, setHash] = useState(() => window.location.hash || homeHash);
  const navigated = useRef(false);
  const { title, view, section, courseBanner, isHome } = getView(hash);
  const language = useHomeLanguage(isHome);
  const copy = isHome ? language.copy : englishCopy;

  useEffect(() => {
    const updateHash = () => {
      navigated.current = true;
      setHash(window.location.hash || homeHash);
    };
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);

  useLayoutEffect(() => {
    document.title = `${copy.text(title)} | Learnbolt`;
    document.documentElement.lang = copy.locale;
    document.documentElement.dir = copy.direction;
  }, [copy, title]);

  useLayoutEffect(() => {
    if (navigated.current || section) moveToContent(section);
  }, [hash, section]);

  function handleSameRoute(event) {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const href = event.target.closest("a")?.getAttribute("href");
    if (href === hash) {
      event.preventDefault();
      moveToContent(section);
    }
  }

  return (
    <HomeCopy.Provider value={copy}>
      <div
        className={`site${courseBanner ? " courses-page" : ""}${isHome ? " home-page" : ""}`}
        onClick={handleSameRoute}
      >
        {courseBanner && (
          <div className="courses-banner dotted">
            <div className="container">
              <CourseCarousel />
            </div>
          </div>
        )}
        <Header
          key={hash}
          path={hash}
          language={isHome ? language : undefined}
        />
        <main id="main-content" tabIndex={-1}>
          {view}
        </main>
        <Footer path={section ? homeHash : hash} />
        <PdfChatbot />
      </div>
    </HomeCopy.Provider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
