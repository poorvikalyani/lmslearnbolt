import { useEffect, useReducer, useState } from "react";

export async function lmsRequest(path, { body, signal } = {}) {
  const response = await fetch(`/api/lms${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined
        ? undefined
        : { "Content-Type": "application/json", "X-LMS-Request": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
    cache: "no-store",
  });
  if (response.status === 204) return {};
  const data = response.headers
    .get("Content-Type")
    ?.includes("application/json")
    ? await response.json()
    : null;
  if (!response.ok || !data) {
    const error = new Error(
      data?.message || "Unable to reach the LMS. Try again.",
    );
    error.status = response.status;
    error.fieldErrors = data?.fieldErrors;
    throw error;
  }
  return data;
}

export function useLmsData(path) {
  const [refreshCount, nextRequest] = useReducer((count) => count + 1, 0);
  const [result, setResult] = useState({
    data: null,
    error: null,
    pending: true,
  });
  useEffect(() => {
    const controller = new AbortController();
    lmsRequest(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted)
          setResult({ data, error: null, pending: false });
      },
      (error) => {
        if (!controller.signal.aborted)
          setResult((current) => ({ ...current, error, pending: false }));
      },
    );
    return () => controller.abort();
  }, [path, refreshCount]);
  function reload() {
    setResult((current) => ({ ...current, error: null, pending: true }));
    nextRequest();
  }
  return { ...result, reload };
}
