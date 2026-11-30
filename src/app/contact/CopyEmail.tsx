"use client";

import { useState } from "react";

export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };
  return (
    <button className="btn" type="button" onClick={copy} aria-live="polite">
      {copied ? "Copied" : "Copy email"} <span className="btn__dot" aria-hidden="true">{copied ? "✓" : "⧉"}</span>
    </button>
  );
}
