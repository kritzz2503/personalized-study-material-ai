import { useAuth } from "../context/AuthContext";
import QuoteCard from "../components/QuoteCard";

const FEATURES = [
  { num: "01", title: "My Classes", text: "Create classes and invite students.", status: "Coming on Day 18" },
  { num: "02", title: "Create Assignment", text: "Turn notes or quizzes into assignments.", status: "Coming on Day 18" },
  { num: "03", title: "Share Material", text: "Share study material with your class.", status: "Coming on Day 18" },
  { num: "04", title: "Class Results", text: "Completion and score summaries.", status: "Coming on Day 18" },
];

export default function TeacherDashboard() {
  const { user } = useAuth();
  const name = user?.email?.split("@")[0] ?? "there";

  return (
    <section className="page">
      <header className="dash-header">
        <div>
          <h1>Welcome, {name}</h1>
          <p>Manage classes, assignments and student results.</p>
        </div>
        <span className="role-pill">Teacher</span>
      </header>

      <QuoteCard />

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