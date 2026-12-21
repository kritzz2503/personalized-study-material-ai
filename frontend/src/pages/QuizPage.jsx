import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { generateQuiz } from "../lib/aiService";
import "../styles/profile.css";
import "../styles/notes.css";
import "../styles/quiz.css";

const DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];
const COUNTS = [3, 5, 8, 10];
const LETTERS = ["A", "B", "C", "D"];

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
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const lastInput = useRef(null);
  const quizHeading = useRef(null);
  const resultHeading = useRef(null);

  useEffect(() => {
    if (quiz && !submitted) quizHeading.current?.focus();
  }, [quiz, submitted]);

  useEffect(() => {
    if (submitted) resultHeading.current?.focus();
  }, [submitted]);

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value });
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
    setAnswers([]);
    setSubmitted(false);
    setConfirming(false);
    try {
      const out = await generateQuiz(input);
      setQuiz({ ...out, request: input });
      setAnswers(new Array(out.questions.length).fill(null));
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
    });
  }

  function selectAnswer(questionIndex, optionIndex) {
    if (submitted) return;
    setConfirming(false);
    setAnswers((prev) => {
      const next = [...prev];
      next[questionIndex] = optionIndex;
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
    if (answers.some((a) => a === null) && !confirming) {
      setConfirming(true);
      return;
    }
    finish();
  }

  function retake() {
    setAnswers(new Array(quiz.questions.length).fill(null));
    setSubmitted(false);
    setConfirming(false);
  }

  function newQuiz() {
    setQuiz(null);
    setAnswers([]);
    setSubmitted(false);
    setConfirming(false);
    setError("");
    window.scrollTo({ top: 0 });
  }

  const total = quiz ? quiz.questions.length : 0;
  const score = quiz
    ? quiz.questions.reduce((sum, q, i) => sum + (answers[i] === q.correct_index ? 1 : 0), 0)
    : 0;
  const unansweredCount = answers.filter((a) => a === null).length;
  const answeredCount = total - unansweredCount;
  const percentage = total === 0 ? 0 : Math.round((score / total) * 100);

  return (
    <section className="form-card quiz-card">
      <h1>Practice quiz</h1>
      <p className="auth-sub">Multiple-choice questions with instant scoring and explanations.</p>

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
                  <label htmlFor="difficulty">Difficulty</label>
                  <select id="difficulty" name="difficulty" value={values.difficulty} onChange={handleChange}>
                    {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="count">Number of questions</label>
                  <select id="count" name="count" value={values.count} onChange={handleChange}>
                    {COUNTS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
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
                {score} / {total} <span>({percentage}%)</span>
              </p>
              <p>{feedbackFor(percentage)}</p>
              <p className="hint">
                Based on this quiz only, not a measure of your ability.
                {unansweredCount > 0 &&
                  ` ${unansweredCount} unanswered ${unansweredCount === 1 ? "question was" : "questions were"} counted as incorrect.`}
              </p>
              <div className="quiz-actions">
                <button type="button" className="btn" onClick={retake}>Try again</button>
                <button type="button" className="btn btn-outline" onClick={newQuiz}>New quiz</button>
                <Link to="/dashboard" className="btn btn-outline">Dashboard</Link>
              </div>
            </section>
          )}

          <form onSubmit={handleQuizSubmit} noValidate>
            {quiz.questions.map((q, qi) => {
              const picked = answers[qi];
              const isCorrect = submitted && picked === q.correct_index;
              return (
                <fieldset className="question" key={qi}>
                  <legend>Question {qi + 1} of {total}</legend>
                  <p className="question-text">{q.question}</p>

                  <div className="options">
                    {q.options.map((opt, oi) => {
                      const chosen = picked === oi;
                      const isAnswer = submitted && oi === q.correct_index;
                      const isWrongPick = submitted && chosen && !isAnswer;
                      const classes = ["option", chosen ? "selected" : "", isAnswer ? "correct" : "", isWrongPick ? "wrong" : ""]
                        .filter(Boolean)
                        .join(" ");
                      return (
                        <label className={classes} key={oi}>
                          <input
                            type="radio"
                            name={`q-${qi}`}
                            value={oi}
                            checked={chosen}
                            onChange={() => selectAnswer(qi, oi)}
                            disabled={submitted}
                          />
                          <span className="option-letter" aria-hidden="true">{LETTERS[oi]}</span>
                          <span className="option-text">{opt}</span>
                          {isAnswer && <span className="option-tag">Correct answer</span>}
                          {isWrongPick && <span className="option-tag">Your answer (incorrect)</span>}
                        </label>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="explanation">
                      <strong>
                        {picked === null ? "Not answered. " : isCorrect ? "Correct. " : "Incorrect. "}
                      </strong>
                      {q.explanation}
                    </div>
                  )}
                </fieldset>
              );
            })}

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