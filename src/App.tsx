import { useEffect, useRef, useState, useCallback } from "react";
import { useVerboo } from "./hooks/useVerboo";
import "./styles.css";

function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1b\[[0-9;]*[mGKHFABCDJhls]|\x1b\][^\x07]*\x07|\r/g, "");
}

export default function App() {
  const { lines, connected, exited, sendInput, sendResize, reconnect } = useVerboo();
  const [input, setInput]     = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const bottomRef   = useRef<HTMLDivElement>(null);
  const inputRef    = useRef<HTMLTextAreaElement>(null);
  const outputRef   = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  const reportSize = useCallback(() => {
    const el = outputRef.current;
    if (!el) return;
    const charW = 8, charH = 16;
    const cols = Math.max(80, Math.floor(el.clientWidth  / charW));
    const rows = Math.max(24, Math.floor(el.clientHeight / charH));
    sendResize(cols, rows);
  }, [sendResize]);

  useEffect(() => {
    window.addEventListener("resize", reportSize);
    return () => window.removeEventListener("resize", reportSize);
  }, [reportSize]);

  const submit = () => {
    const text = input;
    if (!connected) return;
    sendInput(text + "\n");
    if (text.trim()) setHistory((h) => [text, ...h.slice(0, 99)]);
    setHistIdx(-1);
    setInput("");
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); return; }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(histIdx + 1, history.length - 1);
      setHistIdx(next); setInput(history[next] ?? "");
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = histIdx - 1;
      if (next < 0) { setHistIdx(-1); setInput(""); }
      else { setHistIdx(next); setInput(history[next]); }
    }
    if (e.ctrlKey) {
      const map: Record<string, string> = { c: "\x03", d: "\x04", l: "\x0c", u: "\x15", a: "\x01", e: "\x05" };
      if (map[e.key]) { e.preventDefault(); sendInput(map[e.key]); }
    }
  };

  return (
    <div className="shell">
      <header className="shell__header">
        <div className="shell__logo">
          <svg width="20" height="20" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="#4f98a3" fillOpacity=".15"/>
            <path d="M7 16h4l3-7 4 14 3-9 3 2h1" stroke="#4f98a3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="shell__logo-label">Verboo Code</span>
        </div>
        <div className="shell__status">
          {exited
            ? <><span className="dot dot--off" /> <span className="status-text">Process exited</span><button type="button" className="btn-reconnect" onClick={reconnect}>Restart</button></>
            : connected
              ? <><span className="dot dot--on"  /> <span className="status-text">Connected</span></>
              : <><span className="dot dot--wait"/> <span className="status-text">Connecting…</span></>}
        </div>
      </header>

      <div className="shell__output" ref={outputRef} onClick={() => inputRef.current?.focus()} role="log" aria-live="polite" aria-label="Terminal output">
        {lines.map((l) =>
          stripAnsi(l.text).split("\n").map((seg, i) => (
            <span key={`${l.id}-${i}`} className="shell__line">{seg || " "}</span>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="shell__inputbar">
        <span className="shell__prompt">›</span>
        <textarea
          ref={inputRef}
          className="shell__input"
          rows={1}
          value={input}
          disabled={!connected || exited}
          placeholder={connected ? "Type a message… (Enter to send)" : exited ? "Process exited — click Restart" : "Connecting…"}
          onChange={(e) => {
            setInput(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
          }}
          onKeyDown={handleKey}
          autoFocus
          spellCheck={false}
          aria-label="Input"
        />
        <button type="button" className="btn-send" onClick={submit} disabled={!connected || exited || !input.trim()} aria-label="Send">↑</button>
      </div>
    </div>
  );
}
