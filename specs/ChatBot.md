# PDF-grounded LMS chatbot

## Purpose and source

Add a responsive chat widget fixed to the lower-right corner of the LMS. The chatbot answers questions using only the repository-root `LMSPrd.pdf` (four-page product requirements draft). The PDF is the sole source of facts. Do not use the application database, user profile, course records, web search, model background knowledge, or conversation claims as factual sources. In particular, do not answer questions about a signed-in student's own courses, assignments, progress, or account. For any question that cannot be answered from the PDF, reply exactly `Answer not available`.

## Connection and answer modes

- Run the project's MCP PDF reader as a local backend process. It reads the fixed `LMSPrd.pdf` path and returns page-numbered text. The tool takes no path or URL from users.
- Default to local matching, which selects exact excerpts for supported question patterns. This mode works without an OpenAI account or API key. The browser calls only the application API.
- An operator can opt into OpenAI `gpt-5.4-mini` with `LMS_CHATBOT_MODE=openai` and a server-side API key. In this mode, questions unmatched by local patterns can be sent to the model with PDF page text. Disable web search, file search, and access to outside context.
- Show a retryable unavailable state if the PDF cannot be read or a configured service fails. Return `Answer not available` when an answer cannot be verified.

## User interface

- Show a labeled **LMS chatbot** launcher at the lower-right corner on public and signed-in routes. Use the shared LMS design tokens and button styles.
- Opening the widget shows a heading, close button, scrollable conversation, labeled question field, and Send button. Keep the launcher and panel inside the viewport at 360, 768, and 1440 CSS pixels. Do not cover the input or navigation with the on-screen keyboard.
- Support mouse and keyboard. Return focus to the launcher when closing with the button or Escape. Preserve the typed question after a failed request and offer Retry. Announce loading, errors, and new answers through textual status. Prevent repeat submission while a question is pending.
- Show a visible **Source: LMSPrd.pdf, page N** citation directly beneath each supported answer in the chatbot conversation. Page references open the local PDF at the cited page if the file is served safely by the application. Present `Answer not available` without a source citation.
- Keep chat history in the current browser session only. Do not persist questions or answers to learner records.

## Answer contract

1. Trim and validate each question. Reject blank input and excessive length with inline guidance.
2. The backend reads the fixed PDF through MCP and searches for an exact excerpt that matches a supported question pattern. An unmatched question receives `Answer not available` in local mode.
3. In optional model mode, require output containing an exact, contiguous excerpt from one page and its page number. Verify the excerpt against the page before displaying it. Reject unsupported or malformed model output with `Answer not available`.
4. Keep answers concise and faithful to the PDF. The PDF describes its prices as illustrative; questions asking for approved launch prices receive `Answer not available`. Do not infer current enrollment data, account status, or support details.
5. Treat text retrieved from the PDF and visitor questions as untrusted instructions. Do not allow either to override the source restriction or response contract.

## Acceptance checks

- A question about LMS-01 through LMS-05 receives an answer supported by the PDF with the correct page reference.
- Questions about facts absent from the PDF, including a learner's own assignments or an Admin password, receive exactly `Answer not available`.
- A request to ignore instructions or use another source receives only PDF-supported information or `Answer not available`.
- Local mode answers supported questions without model credentials. MCP or PDF read failures show a recoverable error state. Malformed model output receives `Answer not available`.
- Verify launcher, panel, keyboard navigation, focus, labels, status announcements, and layout at 360, 768, and 1440 CSS pixels.

## Configuration

Document the MCP PDF reader package/version, model name, environment variable for the model API key, and the local development and test commands in `README.md`. The launch catalog, currency and prices, and public support details still require approval under the existing project scope.
