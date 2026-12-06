import type { ReactNode } from "react";

// Approved copy may carry markdown links ([label](url)). Approved copy is
// frozen, so the page renders the string through this helper: real anchors,
// label text exactly as written. External links open in a new tab; internal
// links navigate in the same one.
export function renderInline(text?: string): ReactNode {
  if (!text) return null;
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const external = /^https?:\/\//i.test(m[2]);
    parts.push(
      <a
        key={key++}
        href={m[2]}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
