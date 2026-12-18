import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { saveProfile } from "../lib/profileService";
import "../styles/profile.css";

const LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];
const DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];
const LANGUAGES = ["English", "Tamil", "Hindi", "Telugu", "Malayalam", "Kannada"];

export default function Profile() {
  const { user, role, profile, refreshProfile } = useAuth();
  const isStudent = role === "student";

  const [values, setValues] = useState({
    display_name: profile?.display_name ?? "",
    subject: profile?.subject ?? "",
    academic_level: profile?.academic_level ?? "beginner",
    language: profile?.language ?? "English",
    difficulty: profile?.difficulty ?? "easy",
    learning_goal: profile?.learning_goal ?? "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [serverError, setServerError] = useState("");

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  function validate() {
    const next = {};
    if (isStudent && !values.subject.trim()) next.subject = "Please enter your main subject.";
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      display_name: values.display_name.trim() || null,
      subject: values.subject.trim() || null,
    };
    if (isStudent) {
      payload.academic_level = values.academic_level;
      payload.language = values.language;
      payload.difficulty = values.difficulty;
      payload.learning_goal = values.learning_goal.trim() || null;
    }

    setSaving(true);
    try {
      await saveProfile(user.id, payload);
      await refreshProfile();
      setMessage("Profile saved.");
    } catch (err) {
      setServerError(err.message || "Could not save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="form-card">
      <h1>Your profile</h1>
      <p className="auth-sub">
        {isStudent
          ? "These choices shape your notes and quizzes."
          : "Tell your students a little about you."}
      </p>
      <p className="profile-meta">
        Signed in as <strong>{user.email}</strong>
        <span className="role-pill">{role}</span>
      </p>

      {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
      {message && <div className="alert alert-success" role="status">{message}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="display_name">Display name</label>
            <input
              id="display_name" name="display_name" type="text" maxLength={60}
              value={values.display_name} onChange={handleChange}
            />
          </div>

          <div className="field">
            <label htmlFor="subject">{isStudent ? "Main subject" : "Subject you teach"}</label>
            <input
              id="subject" name="subject" type="text" maxLength={80}
              placeholder="e.g. Java, Physics"
              value={values.subject} onChange={handleChange}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={errors.subject ? "subject-error" : undefined}
            />
            {errors.subject && <span id="subject-error" className="field-error">{errors.subject}</span>}
          </div>

          {isStudent && (
            <>
              <div className="field">
                <label htmlFor="academic_level">Academic level</label>
                <select id="academic_level" name="academic_level"
                        value={values.academic_level} onChange={handleChange}>
                  {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>

              <div className="field">
                <label htmlFor="language">Language</label>
                <select id="language" name="language"
                        value={values.language} onChange={handleChange}>
                  {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>

              <div className="field">
                <label htmlFor="difficulty">Difficulty</label>
                <select id="difficulty" name="difficulty"
                        value={values.difficulty} onChange={handleChange}>
                  {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
            </>
          )}
        </div>

        {isStudent && (
          <div className="field">
            <label htmlFor="learning_goal">Learning goal</label>
            <textarea
              id="learning_goal" name="learning_goal" maxLength={300}
              placeholder="e.g. Pass my semester exam, learn the basics of OOP"
              value={values.learning_goal} onChange={handleChange}
            />
            <span className="hint">{values.learning_goal.length}/300</span>
          </div>
        )}

        <button type="submit" className="btn" disabled={saving}>
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </section>
  );
}