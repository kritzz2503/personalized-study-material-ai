import { LETTERS, TYPE_LABELS } from "../lib/grading";
import "../styles/quiz-types.css";

const REVIEW_OPTIONS = [
  { value: "", label: "Use the automatic estimate" },
  { value: "correct", label: "I got it right" },
  { value: "partial", label: "I got part of it" },
  { value: "incorrect", label: "I got it wrong" },
];

const TRUE_FALSE = [
  { value: true, label: "True" },
  { value: false, label: "False" },
];

function verdictText(result) {
  if (result.status === "unanswered") return "Not answered.";
  const label = { correct: "Correct", partial: "Partly correct", incorrect: "Incorrect" }[result.status];
  if (result.reviewed) return `${label} (your review).`;
  if (result.estimated) return `${label} (automatic estimate).`;
  return `${label}.`;
}

function Option({ name, value, letter, text, checked, onSelect, locked, isAnswer, isWrongPick }) {
  const classes = ["option", checked ? "selected" : "", isAnswer ? "correct" : "", isWrongPick ? "wrong" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <label className={classes}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onSelect} disabled={locked} />
      {letter && <span className="option-letter" aria-hidden="true">{letter}</span>}
      <span className="option-text">{text}</span>
      {isAnswer && <span className="option-tag">Correct answer</span>}
      {isWrongPick && <span className="option-tag">Your answer (incorrect)</span>}
    </label>
  );
}

export default function QuestionCard({
  question: q,
  index,
  total,
  answer,
  onAnswer,
  submitted,
  result,
  review,
  onReview,
}) {
  const answered = result.status !== "unanswered";

  return (
    <fieldset className="question">
      <legend>
        Question {index + 1} of {total}
        <span className="type-badge">{TYPE_LABELS[q.type] || "Question"}</span>
      </legend>

      <p className="question-text">{q.question}</p>

      {q.type === "mcq" && (
        <div className="options">
          {q.options.map((opt, oi) => (
            <Option
              key={oi}
              name={`q-${index}`}
              value={oi}
              letter={LETTERS[oi]}
              text={opt}
              checked={answer === oi}
              onSelect={() => onAnswer(oi)}
              locked={submitted}
              isAnswer={submitted && oi === q.correct_index}
              isWrongPick={submitted && answer === oi && oi !== q.correct_index}
            />
          ))}
        </div>
      )}

      {q.type === "true_false" && (
        <div className="options">
          {TRUE_FALSE.map((opt) => (
            <Option
              key={opt.label}
              name={`q-${index}`}
              value={String(opt.value)}
              text={opt.label}
              checked={answer === opt.value}
              onSelect={() => onAnswer(opt.value)}
              locked={submitted}
              isAnswer={submitted && opt.value === q.correct_answer}
              isWrongPick={submitted && answer === opt.value && opt.value !== q.correct_answer}
            />
          ))}
        </div>
      )}

      {q.type === "fill_blank" && (
        <div className="field blank-field">
          <label htmlFor={`fill-${index}`}>Your answer</label>
          <input
            id={`fill-${index}`}
            type="text"
            maxLength={80}
            autoComplete="off"
            value={answer ?? ""}
            onChange={(e) => onAnswer(e.target.value)}
            disabled={submitted}
          />
        </div>
      )}

      {q.type === "short_answer" && (
        <div className="field answer-field">
          <label htmlFor={`short-${index}`}>Your answer (2 to 3 sentences)</label>
          <textarea
            id={`short-${index}`}
            maxLength={600}
            value={answer ?? ""}
            onChange={(e) => onAnswer(e.target.value)}
            disabled={submitted}
          />
          <span className="hint">{(answer ?? "").length}/600</span>
        </div>
      )}

      {submitted && (
        <div className="explanation">
          <p className="verdict"><strong>{verdictText(result)}</strong></p>

          {q.type === "fill_blank" && result.status !== "correct" && (
            <p>Accepted answer: <strong>{q.accepted_answers.join(" / ")}</strong></p>
          )}

          {q.type === "short_answer" && (
            <>
              <p><strong>Model answer:</strong> {q.model_answer}</p>

              {result.keyPoints && (
                <ul className="keypoints" aria-label="Key points">
                  {result.keyPoints.map((k, i) => (
                    <li key={i}>
                      <span className="kp-state">{k.hit ? "Included:" : "Not found:"}</span> {k.point}
                    </li>
                  ))}
                </ul>
              )}

              {answered && (
                <fieldset className="review-box">
                  <legend>Review your answer</legend>
                  <p className="hint">
                    The estimate counts how many key points appear in your answer. It can miss correct answers
                    that use different words, so compare with the model answer and adjust the score if needed.
                  </p>
                  {REVIEW_OPTIONS.map((opt) => (
                    <label className="review-choice" key={opt.value || "auto"}>
                      <input
                        type="radio"
                        name={`review-${index}`}
                        checked={(review || "") === opt.value}
                        onChange={() => onReview(opt.value || null)}
                      />
                      {opt.label}
                    </label>
                  ))}
                </fieldset>
              )}
            </>
          )}

          {q.explanation && <p>{q.explanation}</p>}
        </div>
      )}
    </fieldset>
  );
}