import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import "./PdfChatbot.css";
import HomeMessage from "../localization/HomeMessage.jsx";
import { useHomeCopy } from "../localization/home-copy.js";

const unavailable = "Answer not available";
const requestError = "Unable to answer right now. Try again.";
const errorMessages = {
  403: "This request could not be verified.",
  422: "Enter a question using 1 to 500 characters.",
  429: "Too many questions. Try again later.",
};

export default function PdfChatbot() {
  const { text, locale } = useHomeCopy();
  const number = new Intl.NumberFormat(locale);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const launcher = useRef(null);
  const input = useRef(null);
  const end = useRef(null);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onEscape = (event) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [open]);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, open]);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }

  async function submit(event) {
    event.preventDefault();
    const asked = question.trim();
    if (pending) return;
    if (!asked || asked.length > 500) {
      setError(errorMessages[422]);
      input.current?.focus();
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/chatbot/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-LMS-Request": "1" },
        body: JSON.stringify({ question: asked }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(
          locale === "en"
            ? data.message || requestError
            : errorMessages[response.status] || requestError,
        );
        return;
      }
      setMessages((current) => [
        ...current,
        { question: asked, answer: data.answer, pages: data.pages },
      ]);
      setQuestion("");
    } catch (failure) {
      setError(
        locale === "en" ? failure.message || requestError : requestError,
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="pdf-chatbot">
      {open && (
        <section
          className="pdf-chatbot-panel"
          aria-labelledby="pdf-chatbot-title"
        >
          <header className="pdf-chatbot-header">
            <div>
              <h2 id="pdf-chatbot-title">
                <HomeMessage>LMS chatbot</HomeMessage>
              </h2>
              <p>
                <HomeMessage>Answers from the LMS requirements PDF</HomeMessage>
              </p>
            </div>
            <button
              type="button"
              className="pdf-chatbot-close"
              aria-label={text("Close LMS chatbot")}
              onClick={close}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div
            className="pdf-chatbot-messages"
            role="log"
            aria-live="polite"
            aria-label={text("Chatbot conversation")}
          >
            {messages.length === 0 && (
              <p className="pdf-chatbot-intro">
                <HomeMessage>
                  {
                    "Ask about courses, activity, profile, or support in the product requirements."
                  }
                </HomeMessage>
              </p>
            )}
            {messages.map((message, index) => (
              <div className="pdf-chatbot-exchange" key={index}>
                <p className="pdf-chatbot-question" dir="auto">
                  {message.question}
                </p>
                <div className="pdf-chatbot-answer">
                  {message.answer === unavailable ? (
                    <p>
                      <HomeMessage>{unavailable}</HomeMessage>
                    </p>
                  ) : (
                    <p
                      lang={message.pages?.length ? "en" : undefined}
                      dir="auto"
                    >
                      {message.answer}
                    </p>
                  )}
                  {message.pages?.length > 0 && (
                    <p className="pdf-chatbot-citation">
                      <HomeMessage>Source:</HomeMessage>{" "}
                      {message.pages.map((page, pageIndex) => (
                        <span key={page}>
                          {pageIndex > 0 ? ", " : ""}
                          <a
                            href={`/api/chatbot/source#page=${page}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <HomeMessage values={{ page: number.format(page) }}>
                              {"LMSPrd.pdf, page {page}"}
                            </HomeMessage>
                          </a>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>
          <form className="pdf-chatbot-form" onSubmit={submit}>
            <label htmlFor="pdf-chatbot-question">
              <HomeMessage>Your question</HomeMessage>
            </label>
            <div className="pdf-chatbot-input-row">
              <input
                ref={input}
                id="pdf-chatbot-question"
                value={question}
                dir="auto"
                maxLength={500}
                onChange={(event) => setQuestion(event.target.value)}
                aria-describedby={error ? "pdf-chatbot-error" : undefined}
                aria-invalid={Boolean(error)}
              />
              <button
                className="button button-dark"
                type="submit"
                disabled={pending}
                aria-label={text("Send question")}
              >
                <Send size={18} aria-hidden="true" />
              </button>
            </div>
            <p role="status">
              {pending && <HomeMessage>Looking in LMSPrd.pdf…</HomeMessage>}
            </p>
            {error && (
              <p
                id="pdf-chatbot-error"
                className="pdf-chatbot-error"
                role="alert"
              >
                <HomeMessage>{error}</HomeMessage>
              </p>
            )}
          </form>
        </section>
      )}
      <button
        ref={launcher}
        type="button"
        className="button button-dark pdf-chatbot-launcher"
        aria-expanded={open}
        aria-controls={open ? "pdf-chatbot-title" : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <MessageCircle size={20} aria-hidden="true" />{" "}
        <HomeMessage>LMS chatbot</HomeMessage>
      </button>
    </div>
  );
}
