import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import QuoteCard from "../components/QuoteCard";
import "../styles/profile.css";

const FEATURES = [
  { num: "01", title: "Generate Notes", text: "Notes tailored to your level and language.", status: "Coming on Day 8" },
  { num: "02", title: "Create Quiz", text: "Practise with instantly scored questions.", status: "Coming on Day 10" },
  { num: "03", title: "Ask Doubt", text: "Get clear explanations and follow-ups.", status: "Coming on Day 17" },
  { num: "04", title: "My Progress", text: "Scores by topic and revision tips.", status: "Coming on Day 14" },
];

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const name = profile?.display_name || user?.email?.split("@")[0] || "there";
  const hasPrefs = Boolean(profile?.subject);

  return (
    <section className="page">
      <header className="dash-header">
        <div>
          <h1>Hello, {name}</h1>
          <p>Pick what you want to work on today.</p>
        </div>
        <span className="role-pill">Student</span>
      </header>

      <QuoteCard />

      <section className="prefs-card" aria-label="Learning preferences">
        <div>
          <h2>Your learning preferences</h2>
          {hasPrefs ? (
            <ul className="chips">
              <li><span>Subject</span> {profile.subject}</li>
              <li><span>Level</span> {profile.academic_level}</li>
              <li><span>Language</span> {profile.language}</li>
              <li><span>Difficulty</span> {profile.difficulty}</li>
            </ul>
          ) : (
            <p>Set your subject, level and language so notes and quizzes match you.</p>
          )}
        </div>
        <Link to="/profile" className="btn btn-small btn-outline">
          {hasPrefs ? "Edit profile" : "Complete profile"}
        </Link>
      </section>

      <div className="card-grid">
        {FEATURES.map((f) => (
          <article className="card" key={f.num}>
            <span className="card-num">{f.num}</span>
            <h2>{f.title}</h2>
            <p>{f.text}</p>
            <span className="status">{f.status}</span>
          </article>
        ))}
      </div>
    </section>
  );
}