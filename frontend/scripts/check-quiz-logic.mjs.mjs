// Run with: node scripts/check-quiz-logic.mjs
import assert from "node:assert/strict";
import {
  gradeQuestion, scoreQuiz, normalizeAnswer, formatScore, percentOf, formatAnswer, formatCorrect,
} from "../src/lib/grading.js";
import { validateQuiz, parseJson, planTypes, demoQuiz, quizPrompt, BROKEN_QUIZ } from "../server/quiz.js";

let passed = 0;
let failed = 0;
function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok    ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  FAIL  ${name}\n        ${err.message}`);
  }
}

const mcq = { type: "mcq", question: "Q", options: ["a", "b", "c", "d"], correct_index: 2, explanation: "e" };
const tf = { type: "true_false", question: "S", correct_answer: false, explanation: "e" };
const fill = { type: "fill_blank", question: "A _____ is a blueprint.", accepted_answers: ["class", "Classes"], explanation: "e" };
const short = {
  type: "short_answer",
  question: "Explain inheritance.",
  model_answer: "A subclass reuses fields and methods of a parent class.",
  key_points: [
    { point: "Subclass reuses parent code", keywords: ["reuse", "inherit"] },
    { point: "Parent class", keywords: ["parent class", "superclass"] },
    { point: "Fields and methods", keywords: ["methods", "fields"] },
  ],
  explanation: "",
};

console.log("Grading");
check("mcq correct / wrong / unanswered", () => {
  assert.equal(gradeQuestion(mcq, 2).points, 1);
  assert.equal(gradeQuestion(mcq, 0).points, 0);
  assert.equal(gradeQuestion(mcq, 0).status, "incorrect");
  assert.equal(gradeQuestion(mcq, null).status, "unanswered");
});
check("mcq index 0 counts as an answer", () => {
  assert.equal(gradeQuestion({ ...mcq, correct_index: 0 }, 0).status, "correct");
});
check("true/false false is a valid answer", () => {
  assert.equal(gradeQuestion(tf, false).status, "correct");
  assert.equal(gradeQuestion(tf, true).status, "incorrect");
  assert.equal(gradeQuestion(tf, null).status, "unanswered");
});
check("fill-in ignores case, spaces, punctuation and articles", () => {
  for (const a of ["class", "  CLASS ", "Class.", "the class", "\"class\"", "classes", "A Class!"]) {
    assert.equal(gradeQuestion(fill, a).status, "correct", a);
  }
});
check("fill-in rejects wrong or empty answers", () => {
  assert.equal(gradeQuestion(fill, "object").status, "incorrect");
  assert.equal(gradeQuestion(fill, "   ").status, "unanswered");
  assert.equal(gradeQuestion(fill, "classy").status, "incorrect");
});
check("normalize keeps symbols inside answers", () => {
  assert.equal(normalizeAnswer(" C++. "), "c++");
  assert.equal(normalizeAnswer("O(n)"), "o(n)");
});
check("short answer: full, partial, none", () => {
  const full = gradeQuestion(short, "A subclass can inherit the fields and methods from its parent class.");
  assert.equal(full.status, "correct");
  assert.equal(full.points, 1);
  assert.equal(full.estimated, true);

  const partial = gradeQuestion(short, "It lets a child class inherit methods.");
  assert.equal(partial.status, "partial");
  assert.equal(partial.points, 0.5);

  assert.equal(gradeQuestion(short, "I do not know").status, "incorrect");
  assert.equal(gradeQuestion(short, "").status, "unanswered");
});
check("short answer: word stems match, tiny words do not", () => {
  assert.equal(gradeQuestion(short, "Inheritance reuses code. Parent classes pass methods down.").status, "correct");
  const tiny = { ...short, key_points: [{ point: "x", keywords: ["car"] }, { point: "y", keywords: ["car"] }] };
  assert.equal(gradeQuestion(tiny, "carbon dioxide").status, "incorrect");
});
check("short answer: student review overrides the estimate", () => {
  const r = gradeQuestion(short, "I do not know", "partial");
  assert.equal(r.points, 0.5);
  assert.equal(r.reviewed, true);
  assert.equal(r.estimated, false);
  assert.equal(gradeQuestion(short, "inherit parent class methods", "incorrect").points, 0);
  assert.equal(gradeQuestion(short, "", "correct").status, "unanswered");
});
check("quiz score with mixed types and partial credit", () => {
  const questions = [mcq, tf, fill, short];
  const answers = [2, false, "class", "It lets a child class inherit methods."];
  const { score, total, results } = scoreQuiz(questions, answers);
  assert.equal(total, 4);
  assert.equal(score, 3.5);
  assert.equal(results.length, 4);
  assert.equal(formatScore(score), "3.5");
  assert.equal(percentOf(score, total), 88);
});
check("unanswered counts as zero, empty quiz is safe", () => {
  assert.equal(scoreQuiz([mcq, tf], [null, null]).score, 0);
  assert.equal(percentOf(0, 0), 0);
  assert.equal(formatScore(3), "3");
});
check("answer formatting for review screens", () => {
  assert.equal(formatAnswer(mcq, 1), "B. b");
  assert.equal(formatAnswer(tf, true), "True");
  assert.equal(formatAnswer(fill, ""), "Not answered");
  assert.equal(formatCorrect(mcq), "C. c");
  assert.equal(formatCorrect(tf), "False");
  assert.equal(formatCorrect(fill), "class / Classes");
  assert.equal(formatCorrect(short), short.model_answer);
});

console.log("\nQuiz validation (server)");
const input = (questionType, count) => ({ topic: "OOP", count, questionType });
const goodMcq = { type: "mcq", question: "Q?", options: ["a", "b", "c", "d"], correct_option: "B", explanation: "because" };

check("parseJson handles fences and surrounding text", () => {
  assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJson('Here you go: {"a":1} done'), { a: 1 });
  assert.equal(parseJson("not json"), null);
});
check("mcq: valid question keeps the right answer after shuffling", () => {
  for (let i = 0; i < 50; i += 1) {
    const quiz = validateQuiz({ title: "T", questions: [goodMcq] }, input("mcq", 3));
    const q = quiz.questions[0];
    assert.equal(q.options[q.correct_index], "b");
    assert.equal(q.options.length, 4);
  }
});
check("mcq: type may be omitted for single-type quizzes", () => {
  const { type, ...noType } = goodMcq;
  assert.equal(validateQuiz({ questions: [noType] }, input("mcq", 3)).questions.length, 1);
});
check("mcq: rejects duplicates, wrong option count, bad key, missing explanation", () => {
  const bad = [
    { ...goodMcq, options: ["a", "a", "c", "d"] },
    { ...goodMcq, options: ["a", "b", "c"] },
    { ...goodMcq, correct_option: "Z" },
    { ...goodMcq, explanation: "" },
  ];
  for (const b of bad) assert.equal(validateQuiz({ questions: [b] }, input("mcq", 3)), null);
});
check("mcq: strips leading letters from options", () => {
  const q = validateQuiz({ questions: [{ ...goodMcq, options: ["A. one", "B. two", "C. three", "D. four"] }] }, input("mcq", 3)).questions[0];
  assert.ok(q.options.every((o) => !/^[A-D]\./.test(o)));
});
check("true/false: boolean and string answers", () => {
  const a = validateQuiz({ questions: [{ type: "true_false", question: "S", correct_answer: "False", explanation: "e" }] }, input("true_false", 3));
  assert.equal(a.questions[0].correct_answer, false);
  assert.equal(validateQuiz({ questions: [{ type: "true_false", question: "S", correct_answer: "maybe", explanation: "e" }] }, input("true_false", 3)), null);
});
check("fill-in: needs exactly one blank, builds accepted answers", () => {
  const ok = validateQuiz({ questions: [{ type: "fill_blank", question: "A ___ is a blueprint.", answer: "class", accepted_answers: ["Class", "classes"], explanation: "e" }] }, input("fill_blank", 3));
  assert.equal(ok.questions[0].question, "A _____ is a blueprint.");
  assert.deepEqual(ok.questions[0].accepted_answers, ["class", "classes"]);
  const two = { type: "fill_blank", question: "A ___ and ___", answer: "x", explanation: "e" };
  const none = { type: "fill_blank", question: "No blank here", answer: "x", explanation: "e" };
  assert.equal(validateQuiz({ questions: [two] }, input("fill_blank", 3)), null);
  assert.equal(validateQuiz({ questions: [none] }, input("fill_blank", 3)), null);
});
check("short answer: needs a model answer and two key points with keywords", () => {
  const ok = validateQuiz({ questions: [{ ...short, explanation: undefined }] }, input("short_answer", 3));
  assert.equal(ok.questions[0].key_points.length, 3);
  assert.equal(validateQuiz({ questions: [{ ...short, key_points: [short.key_points[0]] }] }, input("short_answer", 3)), null);
  assert.equal(validateQuiz({ questions: [{ ...short, model_answer: "" }] }, input("short_answer", 3)), null);
  assert.equal(validateQuiz({ questions: [{ ...short, key_points: [{ point: "a", keywords: [] }, { point: "b", keywords: [] }] }] }, input("short_answer", 3)), null);
});
check("mixed quiz: keeps valid questions and drops invalid ones", () => {
  const quiz = validateQuiz(
    { title: "Mixed", questions: [goodMcq, { type: "true_false", question: "S", correct_answer: true, explanation: "e" }, { type: "weird", question: "?" }] },
    input("mixed", 4)
  );
  assert.equal(quiz.questions.length, 2);
  assert.equal(quiz.question_type, "mixed");
});
check("single-type quiz rejects other types", () => {
  assert.equal(validateQuiz({ questions: [{ type: "true_false", question: "S", correct_answer: true, explanation: "e" }] }, input("mcq", 3)), null);
});
check("limits question count and handles junk", () => {
  const many = Array.from({ length: 12 }, () => goodMcq);
  assert.equal(validateQuiz({ questions: many }, input("mcq", 5)).questions.length, 5);
  assert.equal(validateQuiz(null, input("mcq", 3)), null);
  assert.equal(validateQuiz({ questions: "no" }, input("mcq", 3)), null);
  assert.equal(validateQuiz({ questions: [] }, input("mcq", 3)), null);
});
check("broken demo output is rejected", () => {
  assert.equal(validateQuiz(parseJson(BROKEN_QUIZ), input("mcq", 3)), null);
});
check("planTypes rotates types for mixed quizzes", () => {
  assert.deepEqual(planTypes("mixed", 5), ["mcq", "true_false", "fill_blank", "short_answer", "mcq"]);
  assert.deepEqual(planTypes("mcq", 3), ["mcq", "mcq", "mcq"]);
});
check("demo quizzes are well formed and gradable for every type", () => {
  const rightAnswer = (q) =>
    q.type === "mcq" ? q.correct_index
      : q.type === "true_false" ? q.correct_answer
      : q.type === "fill_blank" ? q.accepted_answers[0]
      : q.model_answer;

  for (const type of ["mcq", "true_false", "fill_blank", "short_answer", "mixed"]) {
    const demo = demoQuiz({ topic: "OOP", count: 10, questionType: type });
    assert.ok(demo.questions.length >= 3, `${type} demo has at least 3 questions`);
    for (const q of demo.questions) {
      assert.equal(gradeQuestion(q, rightAnswer(q)).status, "correct", `${type}: ${q.question}`);
      assert.equal(typeof formatCorrect(q), "string");
    }
  }
  assert.equal(demoQuiz({ topic: "OOP", count: 10, questionType: "mixed" }).questions.length, 10);
});
check("prompt lists only the requested types", () => {
  const p = quizPrompt({ subject: "Java", topic: "OOP", level: "beginner", language: "English", difficulty: "easy", count: 4, questionType: "true_false" });
  assert.ok(p.includes("true_false") && !p.includes('"type": "mcq"'));
  const mixed = quizPrompt({ subject: "Java", topic: "OOP", level: "beginner", language: "English", difficulty: "easy", count: 4, questionType: "mixed" });
  assert.ok(mixed.includes("1) mcq, 2) true_false, 3) fill_blank, 4) short_answer"));
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);