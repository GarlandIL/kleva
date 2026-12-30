import katex from "katex";
import { Fragment } from "react";

interface MathTextProps {
  text: string;
  className?: string;
}

const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

export function MathText({ text, className }: MathTextProps) {
  const parts = text.split(MATH_TOKEN_RE);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith("$$") && part.endsWith("$$") && part.length > 4) {
          const tex = part.slice(2, -2).trim();
          const html = katex.renderToString(tex, {
            displayMode: true,
            throwOnError: false,
          });
          return (
            <span
              key={idx}
              className="my-2 block overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          const tex = part.slice(1, -1).trim();
          const html = katex.renderToString(tex, {
            displayMode: false,
            throwOnError: false,
          });
          return <span key={idx} dangerouslySetInnerHTML={{ __html: html }} />;
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </span>
  );
}
