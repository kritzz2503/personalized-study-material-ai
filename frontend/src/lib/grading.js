// Grading helpers for every quiz type. Pure functions: no browser or React code.

export const LETTERS = ["A", "B", "C", "D"];

export const TYPE_LABELS = {
  mcq: "Multiple choice",
  true_false: "True or false",
  fill_blank: "Fill in the blank",
  short_answer: "Short answer",
  mixed: "Mixed",
};

export const REVIEW_POINTS = { correct: 1, partial: 0.5, incorrect: 0 };

export function isAnswered(answer) {
  if (answer === null || answer === undefined) return false;
  if (typeof answer === "string") return answer.trim() !== "";
  return true;
}

// Lowercase, straighten quotes, drop surrounding quotes and punctuation, drop a leading article.
export function normalizeAnswer(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/^[\s"'`]+|[\s"'`.,;:!?]+$/g, "")
    .replace(/^(a|an|the) /, "")
    .trim();
}

function tokens(text) {
  return String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .split(/[^\p{L}\p{N}+#_']+/u)
    .filter(Boolean);
}

// A keyword word matches an answer word exactly, or as a stem for longer words
// ("inherit" matches "inheritance", "class" matches "classes").
function wordMatches(answerWord, keywordWord) {
  return answerWord === keywordWord || (keywordWord.length >= 5 && answerWord.startsWith(keywordWord));
}

function keywordMatches(answerTokens, keyword) {
  const words = tokens(keyword);
  if (words.length === 0) return false;

  if (words.length === 1) return answerTokens.some((t) => wordMatches(t, words[0]));

  // Phrase: the words must appear next to each other, in order.
  for (let i = 0; i + words.length <= answerTokens.length; i += 1) {
    if (words.every((w, j) => wordMatches(answerTokens[i + j], w))) return true;
  }
  return false;
}

// Keyword-rubric estimate for short answers. It is only an estimate; the student can review it.
export function gradeShortAnswer(question, answer) {
  const answerTokens = tokens(answer);
  const keyPoints = (question.key_points || []).map((kp) => ({
    point: kp.point,
    hit: (kp.keywords || []).some((k) => keywordMatches(answerTokens, k)),
  }));

  const hits = keyPoints.filter((k) => k.hit).length;
  const ratio = keyPoints.length === 0 ? 0 : hits / keyPoints.length;

  if (ratio >= 0.75) return { status: "correct", points: 1, keyPoints };
  if (ratio >= 0.34) return { status: "partial", points: 0.5, keyPoints };
  return { status: "incorrect", points: 0, keyPoints };
}

// review is only used for short answers: "correct" | "partial" | "incorrect" | null
export function gradeQuestion(question, answer, review = null) {
  if (!isAnswered(answer)) {
    return { status: "unanswered", points: 0, estimated: false, reviewed: false };
  }

  if (question.type === "mcq") {
    const ok = answer === question.correct_index;
    return { status: ok ? "correct" : "incorrect", points: ok ? 1 : 0, estimated: false, reviewed: false };
  }

  if (question.type === "true_false") {
    const ok = answer === question.correct_answer;
    return { status: ok ? "correct" : "incorrect", points: ok ? 1 : 0, estimated: false, reviewed: false };
  }

  if (question.type === "fill_blank") {
    const given = normalizeAnswer(answer);
    const ok = (question.accepted_answers || []).some((a) => normalizeAnswer(a) === given);
    return { status: ok ? "correct" : "incorrect", points: ok ? 1 : 0, estimated: false, reviewed: false };
  }

  if (question.type === "short_answer") {
    const estimate = gradeShortAnswer(question, answer);
    if (review && REVIEW_POINTS[review] !== undefined) {
      return {
        status: review,
        points: REVIEW_POINTS[review],
        estimated: false,
        reviewed: true,
        estimate: estimate.status,
        keyPoints: estimate.keyPoints,
      };
    }
    return { ...estimate, estimated: true, reviewed: false, estimate: estimate.status };
  }

  return { status: "unanswered", points: 0, estimated: false, reviewed: false };
}

export function scoreQuiz(questions, answers, reviews = []) {
  const results = questions.map((q, i) => gradeQuestion(q, answers[i], reviews[i] ?? null));
  const score = results.reduce((sum, r) => sum + r.points, 0);
  return { results, score, total: questions.length };
}

export function formatScore(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function percentOf(score, total) {
  return total === 0 ? 0 : Math.round((score / total) * 100);
}

export function formatAnswer(question, answer) {
  if (!isAnswered(answer)) return "Not answered";
  if (question.type === "mcq") return `${LETTERS[answer] ?? "?"}. ${question.options?.[answer] ?? ""}`;
  if (question.type === "true_false") return answer ? "True" : "False";
  return String(answer);
}

export function formatCorrect(question) {
  if (question.type === "mcq") return `${LETTERS[question.correct_index]}. ${question.options[question.correct_index]}`;
  if (question.type === "true_false") return question.correct_answer ? "True" : "False";
  if (question.type === "fill_blank") return question.accepted_answers.join(" / ");
  return question.model_answer;
}