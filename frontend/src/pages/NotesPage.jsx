import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { generateText } from "../lib/aiService";
import MarkdownView from "../components/MarkdownView";
import "../styles/profile.css";
import "../styles/notes.css";

const LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];
const DEPTHS = [
  { value: "short", label: "Short" },
  { value: "normal", label: "Normal" },
  { value: "detailed", label: "Detailed" },
];
const LANGUAGES = ["English", "Tamil", "Hindi", "Telugu", "Malayalam", "Kannada"];

export default function NotesPage() {
  const { profile } = useAuth();

  const [values, setValues] = useState({
    subject: profile?.subject || "",
    topic: "",
    level: profile?.academic_level || "beginner",
    language: profile?.language || "English",
    depth: "normal",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");

  const lastInput = useRef(null);
  const resultHeading = useRef(null);
  const copyTimer = useRef(null);

  useEffect(() => {
    if (result) resultHeading.current?.focus();
  }, [result]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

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
    setCopyStatus("");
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
    generate({
      subject: values.subject.trim(),
      topic: values.topic.trim(),
      level: values.level,
      language: values.language,
      depth: values.depth,
    });
  }

  async function copyNotes() {
    try {
      await navigator.clipboard.writeText(result.text);
      setCopyStatus("Copied to clipboard.");
    } catch {
      setCopyStatus("Could not copy. Select the text and copy it manually.");
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus(""), 3000);
  }

  return (
    <section className="form-card notes-card">
      <div className="no-print">
        <h1>Generate notes</h1>
        <p className="auth-sub">Choose a topic and how you want your notes.</p>
        <p className="profile-note">
          Defaults come from your profile. <Link to="/profile">Edit profile</Link>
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

              <div className="field">
                <label htmlFor="level">Academic level</label>
                <select id="level" name="level" value={values.level} onChange={handleChange}>
                  {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>

              <div className="field">
                <label htmlFor="language">Language</label>
                <select id="language" name="language" value={values.language} onChange={handleChange}>
                  {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>

              <div className="field">
                <label htmlFor="depth">Depth</label>
                <select id="depth" name="depth" value={values.depth} onChange={handleChange}>
                  {DEPTHS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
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
      </div>

      {result && (
        <article className="result-panel">
          <div className="result-head">
            <h2 ref={resultHeading} tabIndex={-1}>Notes: {result.request.topic}</h2>
            {result.demo && <span className="demo-tag">Demo mode</span>}
          </div>

          <ul className="chips">
            <li><span>Subject</span> {result.request.subject}</li>
            <li><span>Level</span> {result.request.level}</li>
            <li><span>Language</span> {result.request.language}</li>
            <li><span>Depth</span> {result.request.depth}</li>
          </ul>

          <div className="result-actions no-print">
            <button type="button" className="btn btn-small btn-outline" onClick={() => generate(lastInput.current)} disabled={loading}>
              Generate again
            </button>
            <button type="button" className="btn btn-small btn-outline" onClick={copyNotes}>
              Copy
            </button>
            <button type="button" className="btn btn-small btn-outline" onClick={() => window.print()}>
              Print
            </button>
            {copyStatus && <span className="copy-status" role="status">{copyStatus}</span>}
          </div>

          {result.truncated && (
            <div className="alert alert-warn no-print" role="status">
              The notes were cut short. Try the Short depth or a narrower topic.
            </div>
          )}

          <MarkdownView text={result.text} />

          <p className="disclaimer no-print">
            AI-generated content can contain mistakes. Check important points against your course material.
          </p>
          <p className="print-only">
            Generated with Personalized Study AI. Verify important points against your course material.
          </p>
        </article>
      )}
    </section>
  );
}