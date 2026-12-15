export const QUOTES = [
  { text: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
  { text: "The beautiful thing about learning is that nobody can take it away from you.", author: "B.B. King" },
  { text: "Genius is one percent inspiration and ninety-nine percent perspiration.", author: "Thomas Edison" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "Intelligence plus character: that is the goal of true education.", author: "Martin Luther King Jr." },
  { text: "Education is the passport to the future, for tomorrow belongs to those who prepare for it today.", author: "Malcolm X" },
  { text: "I have no special talent. I am only passionately curious.", author: "Albert Einstein" },
  { text: "Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.", author: "A. P. J. Abdul Kalam" },
  { text: "Excellence is a continuous process and not an accident.", author: "A. P. J. Abdul Kalam" },
  { text: "Arise, awake, and stop not till the goal is reached.", author: "Swami Vivekananda" },
  { text: "The more that you read, the more things you will know. The more that you learn, the more places you’ll go.", author: "Dr. Seuss" },
  { text: "Study without desire spoils the memory, and it retains nothing that it takes in.", author: "Leonardo da Vinci" },
  { text: "Consistency beats intensity: thirty focused minutes every day outperform one panicked night.", author: "Study tip" },
  { text: "Don’t just read it. Close the book and explain it in your own words.", author: "Study tip" },
  { text: "A quiz is not a verdict on what you know. It is a map of what to review next.", author: "Study tip" },
  { text: "Small steps today become big results by exam day.", author: "Study tip" },
  { text: "Mistakes are the fastest teachers. Review them, then try again.", author: "Study tip" },
];

const KEY = "studyai_quote_index";

function readIndex() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n < QUOTES.length ? n : null;
  } catch {
    return null;
  }
}

function writeIndex(n) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    // storage unavailable: the quote simply won't persist
  }
}

// Call once per login/register. Always picks a different quote from the last one.
export function pickNewQuote() {
  const current = readIndex();
  let next = Math.floor(Math.random() * QUOTES.length);
  while (QUOTES.length > 1 && next === current) {
    next = Math.floor(Math.random() * QUOTES.length);
  }
  writeIndex(next);
  return QUOTES[next];
}

// Used by dashboards: keeps the same quote on refresh, new one after each login.
export function getCurrentQuote() {
  const idx = readIndex();
  return idx === null ? pickNewQuote() : QUOTES[idx];
}