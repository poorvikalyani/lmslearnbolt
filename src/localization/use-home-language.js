import { useEffect, useMemo, useRef, useState } from "react";
import {
  availableLanguages,
  createCopy,
  defaultLanguage,
  loadMessages,
  preferenceKey,
  readPreference,
} from "./home-copy.js";

export function useHomeLanguage(active) {
  const [selection, setSelection] = useState(() => ({
    code: defaultLanguage,
    messages: {},
  }));
  const [requested, setRequested] = useState(() => {
    const code = readPreference();
    return code === defaultLanguage ? null : { code };
  });
  const [failed, setFailed] = useState(null);
  const latest = useRef(requested);

  useEffect(() => {
    if (!active || !requested) return;
    const controller = new AbortController();
    const isCurrent = () =>
      !controller.signal.aborted && latest.current === requested;

    async function apply() {
      try {
        const messages = await loadMessages(requested.code, controller.signal);
        if (!isCurrent()) return;
        setSelection({ code: requested.code, messages });
        try {
          localStorage.setItem(preferenceKey, requested.code);
        } catch {
          // The React state retains the preference for this visit.
        }
      } catch {
        if (isCurrent()) setFailed(requested.code);
      } finally {
        if (isCurrent()) {
          latest.current = null;
          setRequested(null);
        }
      }
    }

    void apply();
    return () => {
      controller.abort();
    };
  }, [active, requested]);

  function select(code) {
    if (!availableLanguages.some((language) => language.code === code)) return;
    const request = { code };
    latest.current = request;
    setFailed(null);
    setRequested(request);
  }

  const copy = useMemo(
    () => createCopy(selection.code, selection.messages),
    [selection],
  );

  return { copy, select, failed };
}
