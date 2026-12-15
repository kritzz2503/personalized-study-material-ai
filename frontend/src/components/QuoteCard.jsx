import { useState } from "react";
import { getCurrentQuote } from "../lib/quotes";

export default function QuoteCard() {
  const [quote] = useState(() => getCurrentQuote());

  return (
    <figure className="quote-card">
      <span className="quote-mark" aria-hidden="true">“</span>
      <p className="quote-label">Thought for this session</p>
      <blockquote>{quote.text}</blockquote>
      <figcaption>— {quote.author}</figcaption>
    </figure>
  );
}