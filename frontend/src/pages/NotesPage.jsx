import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { generateText } from "../lib/aiService";
import MarkdownView from "../components/MarkdownView";
import "../styles/profile.css";
import "../styles/notes.css";

export default function NotesPage() {
  const { profile } = useAuth();
  const level = profile?.academic_level || "beginner";
  const language = profile?.language || "English";

  const [values, setValues] = useState({ subject: profile?.subject || "", topic: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const lastInput = useRef(null);
  const resultHeading = useRef(null);

  useEffect(() => {
    if (result) resultHeading.current?.focus();
  }, [result]);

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
    setResult(null);
    try {
      const out = await generateText({ task: "study_notes", ...input });
      setResult({ ...out, request: input });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    generate({ subject: values.subject.trim(), topic: values.topic.trim(), level, language });
  }

  return (
    <section className="form-card notes-card">
      <h1>Generate notes</h1>
      <p className="auth-sub">Enter a topic and get structured study notes.</p>
      <p className="profile-note">
        Using your profile: {level}, {language}. <Link to="/profile">Change in profile</Link>
      </p>

      <form onSubmit={handleSubmit} noValidate>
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
          </div>

          <div className="notes-actions">
            <button type="submit" className="btn">
              {loading ? "Generating..." : "Generate notes"}
            </button>
          </div>
        </fieldset>
      </form>

      {loading && (
        <div className="loading-box" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          Generating your notes. This can take a few seconds.
        </div>
      )}

      {error && !loading && (
        <div className="alert alert-error" role="alert" style={{ marginTop: 20 }}>
          {error}{" "}
          <button type="button" className="btn btn-small btn-outline" onClick={() => generate(lastInput.current)}>
            Retry
          </button>
        </div>
      )}

      {result && (
        <article className="result-panel">
          <div className="result-head">
            <h2 ref={resultHeading} tabIndex={-1}>Notes: {result.request.topic}</h2>
            {result.demo && <span className="demo-tag">Demo mode</span>}
          </div>

          {result.truncated && (
            <div className="alert alert-warn" role="status">
              The notes were cut short. Try again or choose a shorter topic.
            </div>
          )}

          <MarkdownView text={result.text} />
          <p className="disclaimer">
            AI-generated content can contain mistakes. Check important points against your course material.
          </p>
        </article>
      )}
    </section>
  );
}