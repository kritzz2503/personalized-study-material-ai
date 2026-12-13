import { Link } from "react-router-dom";

export default function Home() {
  return (
    <section className="hero">
      <h1>Study smarter with AI-made notes and quizzes</h1>
      <p>
        Choose your subject, level, language and difficulty. Get notes, practise
        quizzes, ask doubts and track your progress.
      </p>
      <div className="hero-actions">
        <Link to="/register" className="btn">Get Started</Link>
        <Link to="/login" className="btn btn-outline">Login</Link>
      </div>

      <ul className="feature-grid">
        <li><h2>Personalized notes</h2><p>Matched to your level and language.</p></li>
        <li><h2>Practice quizzes</h2><p>Instant scoring with explanations.</p></li>
        <li><h2>Doubt solving</h2><p>Ask follow-up questions anytime.</p></li>
        <li><h2>Progress tracking</h2><p>See which topics need revision.</p></li>
      </ul>
    </section>
  );
}