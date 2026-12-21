import ReactMarkdown from "react-markdown";

// Shows AI text as formatted content. Raw HTML, links and images are removed.
export default function MarkdownView({ text }) {
  return (
    <div className="markdown">
      <ReactMarkdown skipHtml disallowedElements={["img", "a"]} unwrapDisallowed>
        {text}
      </ReactMarkdown>
    </div>
  );
}