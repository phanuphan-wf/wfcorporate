import React from "react";

const channelByType = { phone: "โทรศัพท์", line: "LINE", email: "Email" };

export function contactHref(type, value) {
  const text = String(value ?? "").trim();
  if (!text) return null;

  if (type === "phone") {
    const match = text.match(/^(\+?[\d\s().-]+)(?:(?:\s*(?:ต่อ|ext\.?|x|#)\s*|;ext=)(\d+))?$/i);
    if (!match) return null;
    const number = match[1].replace(/[^\d+]/g, "");
    if (number.replace(/\D/g, "").length < 3) return null;
    return "tel:" + number + (match[2] ? ";ext=" + match[2] : "");
  }

  if (type === "email") {
    if (!/^[^\s@<>?#\r\n]+@[^\s@<>?#\r\n]+\.[^\s@<>?#\r\n]+$/.test(text)) return null;
    return "mailto:" + encodeURIComponent(text).replace(/%40/g, "@");
  }

  if (type === "web") {
    if (/\s/.test(text) || (!/^https?:\/\//i.test(text) && !/^[\w\u0080-\uFFFF-]+(?:\.[\w\u0080-\uFFFF-]+)+(?:[/:?#]|$)/.test(text))) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text);
      return !url.username && !url.password && url.hostname.includes(".") ? url.href : null;
    } catch { return null; }
  }

  if (type === "line") {
    // Existing LINE invite links can also be used, but never navigate to arbitrary saved URLs.
    if (/^https:\/\//i.test(text)) {
      try {
        const url = new URL(text);
        if ((url.hostname === "line.me" || url.hostname === "lin.ee") &&
            !url.username && !url.password && !url.port) return url.href;
      } catch { /* Invalid link; fall back to plain text. */ }
      return null;
    }
    if (/^@[a-z0-9._-]+$/i.test(text)) {
      return "https://line.me/R/ti/p/" + encodeURIComponent(text);
    }
    // Personal IDs use the conventional ~ID add-friend link.
    if (/^~?[a-z0-9._-]+$/i.test(text)) {
      return "https://line.me/ti/p/~" + encodeURIComponent(text.replace(/^~/, ""));
    }
  }
  return null;
}

export default function ContactActionLink({ type, value, onChannel, onRequestCall }) {
  const text = String(value ?? "").trim();
  if (!text) return <span className="text-zinc-400">—</span>;
  // Allow each phone or email in a legacy multi-value field to be clicked separately.
  const entries = type === "phone" || type === "email"
    ? text.split(type === "phone" ? /[,/\n]+/ : /[,;\n]+/).map(v => v.trim()).filter(Boolean)
    : [text];
  return <span className="min-w-0 break-words">
    {entries.map((entry, index) => {
      const href = contactHref(type, entry);
      return <React.Fragment key={index}>
        {index > 0 && <span className="text-zinc-400"> / </span>}
        {href && type === "phone" ? (
          <button type="button" aria-label={"โทร " + entry}
            onClick={() => onRequestCall({ number: entry, href })}
            className="inline p-0 bg-transparent border-0 font-medium underline underline-offset-2 text-sky-700 hover:text-sky-900 text-left break-words">
            {entry}
          </button>
        ) : href ? (
          <a href={href} onClick={() => { if (channelByType[type]) onChannel?.(channelByType[type]); }}
            target={type === "line" || type === "web" ? "_blank" : undefined}
            rel={type === "line" || type === "web" ? "noopener noreferrer" : undefined}
            className={"font-medium underline underline-offset-2 " + (type === "line" ? "text-green-700 hover:text-green-900" : "text-sky-700 hover:text-sky-900")}>
            {entry}
          </a>
        ) : <span>{entry}</span>}
      </React.Fragment>;
    })}
  </span>;
}
