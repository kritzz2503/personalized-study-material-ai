import { Link } from "react-router-dom";

export default function Home() {
  return (
    <>
      <section className="hero">
        <span className="badge">Generative AI study companion</span>
        <h1>
          Study smarter with <span className="gradient-text">AI-made notes and quizzes</span>
        </h1>
        <p>
          Choose your subject, level, language and difficulty. Get notes, practise
          quizzes, ask doubts and track your progress.
        </p>
        <div className="hero-actions">
          <Link to="/register" className="btn">Get Started</Link>
          <Link to="/login" className="btn btn-outline">Login</Link>
        </div>
      </section>

      <ul className="feature-grid">
        <li><h2>Personalized notes</h2><p>Matched to your level and language.</p></li>
        <li><h2>Practice quizzes</h2><p>Instant scoring with explanations.</p></li>
        <li><h2>Doubt solving</h2><p>Ask follow-up questions anytime.</p></li>
        <li><h2>Progress tracking</h2><p>See which topics need revision.</p></li>
      </ul>

      <section className="how" aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <ol className="steps">
          <li>
            <h3>Set your preferences</h3>
            <p>Pick your subject, academic level, language and difficulty.</p>
          </li>
          <li>
            <h3>Generate and practise</h3>
            <p>Create notes and quizzes, then check your answers instantly.</p>
          </li>
          <li>
            <h3>Track and improve</h3>
            <p>See your scores by topic and know exactly what to revise next.</p>
          </li>
        </ol>
      </section>
    </>
  );
}