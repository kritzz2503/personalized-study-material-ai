import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { generateQuiz } from "../lib/aiService";
import { TYPE_LABELS, formatScore, isAnswered, percentOf, scoreQuiz } from "../lib/grading";
import { useAttemptSaver } from "../hooks/useAttemptSaver";
import QuestionCard from "../components/QuestionCard";
import "../styles/profile.css";
import "../styles/notes.css";
import "../styles/quiz.css";
import "../styles/quiz-types.css";

const DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];
const TYPES = [
  { value: "mcq", label: "Multiple choice" },
  { value: "true_false", label: "True or false" },
  { value: "fill_blank", label: "Fill in the blank" },
  { value: "short_answer", label: "Short answer" },
  { value: "mixed", label: "Mixed (all four types)" },
];
const COUNTS = [3, 5, 8, 10];
const EMPTY = [];

function feedbackFor(percentage) {
  if (percentage < 50) return "Revise the basics and try an easy quiz.";
  if (percentage < 75) return "Review your mistakes and practise a medium quiz.";
  return "Move on to the next topic or try a harder quiz.";
}

export default function QuizPage() {
  const { profile } = useAuth();
  const level = profile?.academic_level || "beginner";
  const language = profile?.language || "English";

  const [values, setValues] = useState({
    subject: profile?.subject || "",
    topic: "",
    difficulty: profile?.difficulty || "easy",
    count: 5,
    question_type: "mcq",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState(EMPTY);
  const [reviews, setReviews] = useState(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [attemptKey, setAttemptKey] = useState(0);

  const lastInput = useRef(null);
  const quizHeading = useRef(null);
  const resultHeading = useRef(null);

  const questions = quiz?.questions ?? EMPTY;
  const total = questions.length;
  const { results, score } = useMemo(() => scoreQuiz(questions, answers, reviews), [questions, answers, reviews]);
  const answeredCount = answers.filter(isAnswered).length;
  const unansweredCount = total - answeredCount;
  const percentage = percentOf(score, total);

  const saveActive = Boolean(quiz && submitted && !quiz.demo);
  const saver = useAttemptSaver({
    active: saveActive,
    attemptKey,
    changeKey: reviews.join("|"),
    payload: saveActive
      ? {
          subject: quiz.request.subject,
          topic: quiz.request.topic,
          score,
          total,
          answers: {
            version: 1,
            title: quiz.title,
            difficulty: quiz.request.difficulty,
            question_type: quiz.question_type,
            level: quiz.request.level,
            language: quiz.request.language,
            items: questions.map((q, i) => ({
              question: q,
              answer: isAnswered(answers[i]) ? answers[i] : null,
              review: reviews[i] || null,
              status: results[i].status,
              points: results[i].points,
            })),
          },
        }
      : null,
  });

  useEffect(() => {
    if (quiz && !submitted) quizHeading.current?.focus();
  }, [quiz, submitted]);

  useEffect(() => {
    if (submitted) resultHeading.current?.focus();
  }, [submitted]);

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => {
      const next = { ...prev, [name]: value };
      if (next.question_type === "short_answer" && Number(next.count) > 5) next.count = 5;
      return next;
    });
  }

  function validate() {
    const next = {};
    if (!values.subject.trim()) next.subject = "Please enter a subject.";
    if (!values.topic.trim()) next.topic = "Please enter a topic.";
    return next;
  }

  async function generate(input) {
    lastInput.current = input;
    setLoading(true);
    setError("");
    setQuiz(null);
    setAnswers(EMPTY);
    setReviews(EMPTY);
    setSubmitted(false);
    setConfirming(false);
    setAttemptKey((k) => k + 1);
    try {
      const out = await generateQuiz(input);
      setQuiz({ ...out, request: input });
      setAnswers(new Array(out.questions.length).fill(null));
      setReviews(new Array(out.questions.length).fill(null));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSetupSubmit(e) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    generate({
      subject: values.subject.trim(),
      topic: values.topic.trim(),
      level,
      language,
      difficulty: values.difficulty,
      count: Number(values.count),
      question_type: values.question_type,
    });
  }

  function selectAnswer(index, value) {
    if (submitted) return;
    setConfirming(false);
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function setReview(index, value) {
    setReviews((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function finish() {
    setConfirming(false);
    setSubmitted(true);
  }

  function handleQuizSubmit(e) {
    e.preventDefault();
    if (submitted) return;
    if (unansweredCount > 0 && !confirming) {
      setConfirming(true);
      return;
    }
    finish();
  }

  function retake() {
    setAnswers(new Array(total).fill(null));
    setReviews(new Array(total).fill(null));
    setSubmitted(false);
    setConfirming(false);
    setAttemptKey((k) => k + 1);
  }

  function newQuiz() {
    setQuiz(null);
    setAnswers(EMPTY);
    setReviews(EMPTY);
    setSubmitted(false);
    setConfirming(false);
    setError("");
    setAttemptKey((k) => k + 1);
    window.scrollTo({ top: 0 });
  }

  const maxForType = values.question_type === "short_answer" ? 5 : 10;
  const hasEstimate = results.some((r) => r.estimated);

  return (
    <section className="form-card quiz-card">
      <h1>Practice quiz</h1>
      <p className="auth-sub">Questions with instant scoring and explanations.</p>

      {!quiz && (
        <>
          <p className="profile-note">
            Using your profile: {level}, {language}. <Link to="/profile">Edit profile</Link>
          </p>

          <form onSubmit={handleSetupSubmit} noValidate>
            <fieldset className="plain-fieldset" disabled={loading}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="subject">Subject</label>
                  <input
                    id="subject" name="subject" type="text" maxLength={80}
                    placeholder="e.g. Java"
                    value={values.subject} onChange={handleChange}
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? "subject-error" : undefined}
                  />
                  {errors.subject && <span id="subject-error" className="field-error">{errors.subject}</span>}
                </div>

                <div className="field">
                  <label htmlFor="topic">Topic</label>
                  <input
                    id="topic" name="topic" type="text" maxLength={160}
                    placeholder="e.g. Inheritance"
                    value={values.topic} onChange={handleChange}
                    aria-invalid={Boolean(errors.topic)}
                    aria-describedby={errors.topic ? "topic-error" : undefined}
                  />
                  {errors.topic && <span id="topic-error" className="field-error">{errors.topic}</span>}
                </div>

                <div className="field">
                  <label htmlFor="question_type">Question type</label>
                  <select id="question_type" name="question_type" value={values.question_type} onChange={handleChange}>
                    {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="difficulty">Difficulty</label>
                  <select id="difficulty" name="difficulty" value={values.difficulty} onChange={handleChange}>
                    {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="count">Number of questions</label>
                  <select id="count" name="count" value={values.count} onChange={handleChange}>
                    {COUNTS.filter((c) => c <= maxForType).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {values.question_type === "short_answer" && (
                    <span className="hint">Short-answer quizzes have at most 5 questions.</span>
                  )}
                </div>
              </div>

              <div className="notes-actions">
                <button type="submit" className="btn">
                  {loading ? "Generating..." : "Generate quiz"}
                </button>
              </div>
            </fieldset>
          </form>

          {loading && (
            <div className="loading-box" role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              Creating your quiz. This can take a few seconds.
            </div>
          )}

          {error && !loading && (
            <div className="alert alert-error" role="alert" style={{ marginTop: 20 }}>
              {error}{" "}
              {lastInput.current && (
                <button type="button" className="btn btn-small btn-outline" onClick={() => generate(lastInput.current)}>
                  Retry
                </button>
              )}
            </div>
          )}
        </>
      )}

      {quiz && (
        <div className={submitted ? "quiz-view quiz-locked" : "quiz-view"}>
          <div className="quiz-head">
            <h2 ref={quizHeading} tabIndex={-1}>{quiz.title}</h2>
            {quiz.demo && <span className="demo-tag">Demo mode</span>}
          </div>

          <ul className="chips">
            <li><span>Subject</span> {quiz.request.subject}</li>
            <li><span>Topic</span> {quiz.request.topic}</li>
            <li><span>Type</span> {TYPE_LABELS[quiz.question_type] || "Multiple choice"}</li>
            <li><span>Difficulty</span> {quiz.request.difficulty}</li>
            <li><span>Questions</span> {total}</li>
          </ul>

          {!quiz.demo && total < quiz.requested && (
            <div className="alert alert-warn" role="status">
              Only {total} of {quiz.requested} questions passed the format check.
            </div>
          )}

          {submitted && (
            <section className="score-card" aria-labelledby="score-title">
              <h2 id="score-title" ref={resultHeading} tabIndex={-1}>Your result</h2>
              <p className="score-big">
                {formatScore(score)} / {total} <span>({percentage}%)</span>
              </p>
              <p>{feedbackFor(percentage)}</p>
              <p className="hint">
                Based on this quiz only, not a measure of your ability.
                {unansweredCount > 0 &&
                  ` ${unansweredCount} unanswered ${unansweredCount === 1 ? "question was" : "questions were"} counted as incorrect.`}
                {hasEstimate && " Short-answer scores marked as estimates can be adjusted in the review boxes below."}
              </p>

              <p className="save-status" role="status">
                {quiz.demo && "Demo results are not saved."}
                {!quiz.demo && saver.saveState === "saving" && "Saving your result..."}
                {!quiz.demo && saver.saveState === "saved" && (
                  <>Result saved to your library. <Link to="/library">Open library</Link></>
                )}
                {!quiz.demo && saver.saveState === "error" && (
                  <>
                    Could not save your result.{" "}
                    <button type="button" className="btn btn-small btn-outline" onClick={saver.retrySave}>
                      Retry save
                    </button>
                  </>
                )}
              </p>

              <div className="quiz-actions">
                <button type="button" className="btn" onClick={retake}>Try again</button>
                <button type="button" className="btn btn-outline" onClick={newQuiz}>New quiz</button>
                <Link to="/dashboard" className="btn btn-outline">Dashboard</Link>
              </div>
            </section>
          )}

          <form onSubmit={handleQuizSubmit} noValidate>
            {questions.map((q, qi) => (
              <QuestionCard
                key={qi}
                question={q}
                index={qi}
                total={total}
                answer={answers[qi]}
                onAnswer={(value) => selectAnswer(qi, value)}
                submitted={submitted}
                result={results[qi]}
                review={reviews[qi]}
                onReview={(value) => setReview(qi, value)}
              />
            ))}

            {!submitted && (
              <>
                <p className="progress-text" aria-live="polite">
                  Answered {answeredCount} of {total}
                </p>

                {confirming && (
                  <div className="alert alert-warn" role="alert">
                    You have {unansweredCount} unanswered {unansweredCount === 1 ? "question" : "questions"}.
                    They will count as incorrect.{" "}
                    <button type="button" className="btn btn-small" onClick={finish}>Submit anyway</button>{" "}
                    <button type="button" className="btn btn-small btn-outline" onClick={() => setConfirming(false)}>
                      Keep answering
                    </button>
                  </div>
                )}

                <div className="quiz-actions">
                  <button type="submit" className="btn">Submit quiz</button>
                  <button type="button" className="btn btn-outline" onClick={newQuiz}>Cancel</button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </section>
  );
}