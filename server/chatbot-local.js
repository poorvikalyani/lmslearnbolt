const unavailable = { answer: "Answer not available", pages: [] };

export const normalizeText = (text) => text.replace(/\s+/g, " ").trim();

// Question patterns choose an excerpt. All answer wording is read from the PDF.
const topics = [
  {
    page: 2,
    question:
      /^(?:what (?:is|does) lms-01(?: cover| require)?|what (?:does|should) (?:a |the )?course (?:card|detail page|details) (?:show|include)|what information (?:is shown|appears) (?:in|on) (?:the )?course (?:catalog|cards|details))$/,
    excerpt:
      /(?<=LMS-01 Discover and save a course ).+?(?= Acceptance check\.)/,
  },
  {
    page: 2,
    question:
      /^(?:(?:what (?:is|does) lms-02(?: cover| require)?)|(?:can|how (?:do|can)) (?:i|learners|students|signed-in learners) enroll in (?:a )?free courses?|how (?:do|can) (?:i|learners|students) (?:get|request) access to (?:a )?paid courses?|who (?:can|may) grant (?:course )?access)$/,
    excerpt:
      /(?<=LMS-02 Get access and complete lessons ).+?(?= Acceptance check\.)/,
  },
  {
    page: 2,
    question:
      /^(?:(?:what are|show(?: me)?) (?:the )?(?:sample|illustrative) (?:course )?prices|what is the (?:sample|illustrative) price (?:of|for) (?:react fundamentals|building rest apis with node\.js and express|sql essentials|excel for data analysis|project management basics|introduction to web accessibility))$/,
    excerpt: /Illustrative prices in USD for planning\..+?(?= LMS-01)/,
  },
  {
    page: 3,
    question:
      /^(?:what (?:is|does) lms-03(?: cover| require)?|how (?:does|do) (?:the )?lms (?:track|save) (?:course |learning )?(?:activity|progress|completion)|does (?:course |learning )?progress (?:persist|carry over|stay saved) (?:after (?:a )?refresh|across devices))$/,
    excerpt: /(?<=LMS-03 Track course activity ).+?(?= LMS-04)/,
  },
  {
    page: 3,
    question:
      /^(?:what (?:appears|shows up) (?:in|under) (?:the )?to do(?: tab)?|what does (?:the )?resume(?: button)? (?:do|open)|how (?:do|can) (?:i|learners|students) resume (?:a |an )?course)$/,
    excerpt: /(?<=Activity views To Do ).+?(?= Completed Show)/,
  },
  {
    page: 3,
    question:
      /^(?:when (?:does|will) (?:a )?course (?:move to|appear in|show up in) completed|what (?:appears|shows up) (?:in|under) completed(?: courses)?)$/,
    excerpt: /Show courses once every required lesson.+?(?= Wishlist Show)/,
  },
  {
    page: 3,
    question:
      /^(?:what (?:is|does) (?:the )?wishlist(?: do| show)?|how does (?:the )?wishlist work|can (?:i|learners|students) save (?:a |an )?courses? (?:for later|without access|before enrolling))$/,
    excerpt: /(?<= Wishlist )Show saved courses.+?(?= LMS-03)/,
  },
  {
    page: 3,
    question:
      /^(?:what (?:is|does) lms-04(?: cover| require)?|what (?:can (?:i|a learner) (?:edit|change)|is shown) (?:on|in) (?:my |the |a )?profile|can (?:i|learners|students) (?:edit|change|update) (?:my |their |the )?(?:display name|(?:account )?email(?: address)?))$/,
    excerpt: /(?<=LMS-04 View and update a profile ).+?(?= LMS-05)/,
  },
  {
    page: 3,
    question:
      /^(?:where (?:is|can (?:i|a visitor) find) contact us|(?:can|how can) (?:visitors|i) (?:access|view|find|open) contact us(?: before sign(?:ing)?[ -]in| without (?:logging|signing) in)?)$/,
    excerpt:
      /Contact Us is available from the main navigation, including before sign-in\./,
  },
  {
    page: 3,
    question: /^what (?:is|does) lms-05(?: cover| require)?$/,
    excerpt:
      /(?<=LMS-05 Find LMS contact information ).+?(?= Acceptance check\.)/,
  },
  {
    page: 1,
    question:
      /^(?:what is (?:the )?(?:lms|product goal)|what does (?:the )?lms do)$/,
    excerpt: /(?<=Product goal ).+?(?= Learners and first-release scope)/,
  },
  {
    page: 1,
    question:
      /^what (?:is|will be) (?:included|deferred|out of scope) (?:in|for) the first release$/,
    excerpt: /(?<=First-release boundaries ).+$/,
  },
  {
    page: 4,
    question:
      /^(?:what are (?:the )?(?:responsive|accessibility) requirements|what (?:viewport widths|screen sizes) (?:are tested|should (?:we|i) test))$/,
    excerpt: /(?<=Release acceptance checks ).+?(?= Errors and privacy)/,
  },
];

export function findLocalAnswer(question, pages) {
  const prompt = normalizeText(question)
    .toLowerCase()
    .replace(/[?!]+$/, "")
    .trim();
  const match = topics.find((topic) => topic.question.test(prompt));
  const source = pages.find(({ page }) => page === match?.page);
  const answer = source && match.excerpt.exec(source.text)?.[0];
  return answer ? { answer, pages: [source.page] } : unavailable;
}
