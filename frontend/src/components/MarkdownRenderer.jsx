import { useState } from "react";

function renderInline(text) {
  const tokens = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s)]+)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code key={match.index} className="inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("*") && token.endsWith("*")) {
      tokens.push(<em key={match.index}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("http")) {
      tokens.push(
        <a key={match.index} href={token} target="_blank" rel="noreferrer" className="md-link">
          {token}
        </a>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="md-code-block">
      <div className="md-code-head">
        <span>{language || "code"}</span>
        <button type="button" onClick={copy} className="copy-code-btn">
          {copied ? "Nusxalandi" : "Nusxalash"}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function MarkdownRenderer({ content = "" }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="md-body">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const lines = segment.slice(3, -3).split("\n");
          const language = lines[0]?.trim() || "";
          const code = (language ? lines.slice(1) : lines).join("\n").trim();
          return <CodeBlock key={segIdx} language={language} code={code} />;
        }

        const blocks = segment.split(/\n{2,}/).filter((b) => b.trim());
        return blocks.map((block, blockIdx) => {
          const lines = block.split("\n");
          if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
            return (
              <ul key={`${segIdx}-${blockIdx}`} className="md-list">
                {lines.map((l, i) => (
                  <li key={i}>{renderInline(l.replace(/^\s*[-*]\s+/, ""))}</li>
                ))}
              </ul>
            );
          }

          if (lines.every((l) => /^\s*\d+\.\s+/.test(l))) {
            return (
              <ol key={`${segIdx}-${blockIdx}`} className="md-list">
                {lines.map((l, i) => (
                  <li key={i}>{renderInline(l.replace(/^\s*\d+\.\s+/, ""))}</li>
                ))}
              </ol>
            );
          }

          return lines.map((line, lineIdx) => {
            const trimmed = line.trim();
            if (!trimmed) return null;
            if (trimmed.startsWith("### ")) {
              return <h4 key={`${segIdx}-${blockIdx}-${lineIdx}`}>{renderInline(trimmed.slice(4))}</h4>;
            }
            if (trimmed.startsWith("## ")) {
              return <h3 key={`${segIdx}-${blockIdx}-${lineIdx}`}>{renderInline(trimmed.slice(3))}</h3>;
            }
            if (trimmed.startsWith("> ")) {
              return (
                <blockquote key={`${segIdx}-${blockIdx}-${lineIdx}`} className="md-quote">
                  {renderInline(trimmed.slice(2))}
                </blockquote>
              );
            }
            return <p key={`${segIdx}-${blockIdx}-${lineIdx}`}>{renderInline(trimmed)}</p>;
          });
        });
      })}
    </div>
  );
}
