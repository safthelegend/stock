"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

/* Download / copy for a text document shown on the page. The download is
   built from the same text that is on screen, so they never drift apart. */

export default function DocActions({ text, filename }: { text: string; filename: string }) {
  const [copied, setCopied] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function download(e: MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const tmp = document.createElement("a");
    tmp.href = url;
    tmp.download = filename;
    document.body.appendChild(tmp);
    tmp.click();
    document.body.removeChild(tmp);
    timers.current.push(setTimeout(() => URL.revokeObjectURL(url), 1000));
  }
  function copy() {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        timers.current.push(setTimeout(() => setCopied(false), 1600));
      },
      () => {},
    );
  }
  return (
    <div className="doc-actions">
      <a className="doc-download" href="#" onClick={download}>
        Download checklist
      </a>
      <button type="button" className="doc-copy" onClick={copy}>
        {copied ? "Copied" : "Copy to clipboard"}
      </button>
    </div>
  );
}
