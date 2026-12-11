import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Link2, Mail, Menu, X, Zap } from "lucide-react";
import { routes } from "../content.js";
import { dashboardPath, useAuth } from "../lms/auth-context.js";
import HomeMessage from "../localization/HomeMessage.jsx";
import { availableLanguages, useHomeCopy } from "../localization/home-copy.js";

const copyrightYear = new Date().getFullYear();

function Brand() {
  const { text } = useHomeCopy();
  return (
    <a className="brand" href="#/home" aria-label={text("Learnbolt home")}>
      <span className="brand-icon">
        <Zap size={23} fill="currentColor" aria-hidden="true" />
      </span>
      <span dir="ltr">learnbolt.</span>
    </a>
  );
}

function LanguageSelector({ language }) {
  const { copy, select, failed } = language;
  const selector = useRef(null);
  return (
    <div className="home-language">
      <label className="home-language-label" htmlFor="home-language">
        <HomeMessage>Language</HomeMessage>
      </label>
      <select
        ref={selector}
        id="home-language"
        value={copy.locale}
        onChange={(event) => select(event.target.value)}
      >
        {availableLanguages.map(({ code, label, direction }) => (
          <option key={code} value={code} lang={code} dir={direction}>
            {label}
          </option>
        ))}
      </select>
      {failed && (
        <div className="home-language-error">
          <p role="status">
            <HomeMessage>Unable to change language. Try again.</HomeMessage>
          </p>
          <button
            type="button"
            className="button button-light"
            onClick={() => {
              selector.current?.focus({ preventScroll: true });
              select(failed);
            }}
          >
            <HomeMessage>Retry</HomeMessage>
          </button>
        </div>
      )}
    </div>
  );
}

export function Header({ path, language }) {
  const { text } = useHomeCopy();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigation = useRef(null);
  const toggle = useRef(null);
  const { account } = useAuth();
  const signedIn = account && !account.mustChangePassword;
  const accountPath = signedIn ? dashboardPath(account.role) : "#/login";

  useEffect(() => {
    if (!menuOpen) return;
    navigation.current?.querySelector("a")?.focus({ preventScroll: true });
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && event.target.id !== "home-language") {
        setMenuOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <header className="site-header">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        <HomeMessage>Skip to content</HomeMessage>
      </a>
      <div className="container header-inner">
        <Brand />
        <nav
          ref={navigation}
          id="site-navigation"
          className={`site-nav ${menuOpen ? "is-open" : ""}`}
          aria-label={text("Main")}
        >
          {routes.map((route) => (
            <a
              key={route.path}
              href={route.path}
              onClick={() => setMenuOpen(false)}
              aria-current={
                path === route.path || path.startsWith(`${route.path}/`)
                  ? "page"
                  : undefined
              }
            >
              <HomeMessage>{route.label}</HomeMessage>
            </a>
          ))}
          <a
            href={accountPath}
            onClick={() => setMenuOpen(false)}
            aria-current={path === accountPath ? "page" : undefined}
          >
            <HomeMessage>{signedIn ? "My dashboard" : "Log in"}</HomeMessage>
          </a>
          <a
            className="button button-dark mobile-trial"
            href="#/registration"
            onClick={() => setMenuOpen(false)}
          >
            <HomeMessage>Start Free Trial</HomeMessage>{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </nav>
        {language && <LanguageSelector language={language} />}
        <a className="button button-dark header-trial" href="#/registration">
          <HomeMessage>Start Free Trial</HomeMessage>{" "}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <button
          ref={toggle}
          id="menu-toggle"
          type="button"
          className="button menu-toggle"
          aria-controls="site-navigation"
          aria-expanded={menuOpen}
          aria-label={text(menuOpen ? "Close menu" : "Open menu")}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}

export function Footer({ path }) {
  const { text, locale } = useHomeCopy();
  const [shareStatus, setShareStatus] = useState("");
  const homeUrl = new URL("#/home", window.location.href).href;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(homeUrl);
      setShareStatus("Link copied.");
    } catch {
      setShareStatus(
        "Copy unavailable. You can share the URL from your address bar.",
      );
    }
  }

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p>
              <HomeMessage>Make learning part of what you do next.</HomeMessage>
            </p>
            <div className="social-links" aria-label={text("Share Learnbolt")}>
              <a
                href={`mailto:?subject=Learnbolt&body=${encodeURIComponent(homeUrl)}`}
                aria-label={text("Share Learnbolt by email")}
              >
                <Mail size={17} aria-hidden="true" />
              </a>
              <button
                type="button"
                aria-label={text("Copy Learnbolt link")}
                onClick={copyLink}
              >
                <Link2 size={17} aria-hidden="true" />
              </button>
            </div>
            <p className="share-status" role="status">
              {shareStatus && <HomeMessage>{shareStatus}</HomeMessage>}
            </p>
          </div>
          <div>
            <h2>
              <HomeMessage>Explore</HomeMessage>
            </h2>
            <a href="#/home">
              <HomeMessage>Home</HomeMessage>
            </a>
            <a href="#/home/features">
              <HomeMessage>Features</HomeMessage>
            </a>
            <a href="#/home/how-it-works">
              <HomeMessage>How it works</HomeMessage>
            </a>
            <a
              href="#/dashboard"
              aria-current={path === "#/dashboard" ? "page" : undefined}
            >
              <HomeMessage>Dashboard</HomeMessage>
            </a>
          </div>
          <div>
            <h2>
              <HomeMessage>Get started</HomeMessage>
            </h2>
            <a href="#/courses">
              <HomeMessage>Browse courses</HomeMessage>
            </a>
            <a href="#/activity">
              <HomeMessage>Activity</HomeMessage>
            </a>
            <a href="#/registration">
              <HomeMessage>Registration</HomeMessage>
            </a>
          </div>
          <div>
            <h2>
              <HomeMessage>Support</HomeMessage>
            </h2>
            <a href="#/contact">
              <HomeMessage>Contact Us</HomeMessage>
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            ©{" "}
            {new Intl.NumberFormat(locale, { useGrouping: false }).format(
              copyrightYear,
            )}{" "}
            Learnbolt
          </span>
          <a href={path}>
            <HomeMessage>Back to top</HomeMessage> ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
