import { useHomeCopy } from "./home-copy.js";

export default function HomeMessage({ children, values }) {
  const copy = useHomeCopy();
  const language = copy.fallbackLanguage(children);
  const message = copy.text(children, values);
  return language ? (
    <span lang={language} dir="ltr">
      {message}
    </span>
  ) : (
    message
  );
}
