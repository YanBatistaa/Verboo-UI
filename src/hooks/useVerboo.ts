import { useCallback, useEffect, useRef, useState } from "react";

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:3001";

export interface OutputLine { id: number; text: string; }

export function useVerboo() {
  const [lines,     setLines]     = useState<OutputLine[]>([]);
  const [connected, setConnected] = useState(false);
  const [exited,    setExited]    = useState(false);
  const wsRef   = useRef<WebSocket | null>(null);
  const idRef   = useRef(0);

  const connect = useCallback(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen  = () => { setConnected(true); setExited(false); };
    ws.onclose = () => { setConnected(false); };
    ws.onerror = () => { setConnected(false); };

    ws.onmessage = (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.type === "output") {
        setLines((prev) => [...prev, { id: idRef.current++, text: msg.text }]);
      } else if (msg.type === "exit") {
        setExited(true);
        setConnected(false);
      }
    };
  }, []);

  useEffect(() => {
    connect();
    return () => wsRef.current?.close();
  }, [connect]);

  const sendInput = useCallback((text: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "input", text }));
    }
  }, []);

  const sendResize = useCallback((cols: number, rows: number) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "resize", cols, rows }));
    }
  }, []);

  const reconnect = useCallback(() => {
    wsRef.current?.close();
    setLines([]);
    setExited(false);
    setTimeout(connect, 300);
  }, [connect]);

  return { lines, connected, exited, sendInput, sendResize, reconnect };
}
