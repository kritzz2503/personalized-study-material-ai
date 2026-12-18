import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { generateText } from "../lib/aiService";
import "../styles/profile.css";
import "../styles/ai.css";

const LANGUAGES = ["English", "Tamil", "Hindi", "Telugu", "Malayalam", "Kannada"];

export default function AiTest() {
  const { profile } = useAuth();
  const [values, setValues] = useState({
    subject: profile?.subject || "Java",
    topic: "Inheritance",
    level: profile?.academic_level || "beginner",
    language: profile?.language || "English",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  async function run(e) {
    if (e) e.preventDefault();
    if (!values.subject.trim() || !values.topic.trim()) {
      setError("Subject and topic are required.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const out = await generateText({ task: "study_notes", ...values });
      setResult(out);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="form-card">
      <h1>AI connection test</h1>
      <p className="auth-sub">Temporary page to check that the secure AI backend works.</p>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <form onSubmit={run} noValidate>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="subject">Subject</label>
            <input id="subject" name="subject" type="text" maxLength={80}
                   value={values.subject} onChange={handleChange} />
          </div>
          <div className="field">
            <label htmlFor="topic">Topic</label>
            <input id="topic" name="topic" type="text" maxLength={160}
                   value={values.topic} onChange={handleChange} />
          </div>
          <div className="field">
            <label htmlFor="level">Level</label>
            <select id="level" name="level" value={values.level} onChange={handleChange}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="language">Language</label>
            <select id="language" name="language" value={values.language} onChange={handleChange}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        <div className="test-actions">
          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Generating..." : "Run test"}
          </button>
          {error && !loading && (
            <button type="button" className="btn btn-outline" onClick={() => run()}>
              Retry
            </button>
          )}
        </div>
      </form>

      {result && (
        <>
          <h2>
            Result
            {result.demo && <span className="demo-tag">Demo mode</span>}
          </h2>
          <div className="ai-output" role="status">{result.text}</div>
        </>
      )}
    </section>
  );
}