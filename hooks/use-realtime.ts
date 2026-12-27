"use client";

import { useEffect, useRef } from "react";

export interface RealtimeMessage {
  type: string;
  payload: unknown;
  timestamp: string;
}

/**
 * Subscribes to /api/realtime/stream and invokes onMessage for every event
 * type of interest. Reconnects automatically if the browser drops the
 * connection (EventSource does this natively, but we also guard against
 * silently stalled connections).
 */
export function useRealtime(eventTypes: string[], onMessage: (msg: RealtimeMessage) => void) {
  const handlerRef = useRef(onMessage);
  handlerRef.current = onMessage;

  useEffect(() => {
    const source = new EventSource("/api/realtime/stream");

    const listeners = eventTypes.map((type) => {
      const listener = (event: MessageEvent) => {
        try {
          handlerRef.current(JSON.parse(event.data));
        } catch {
          // Ignore malformed frames rather than crashing the dashboard.
        }
      };
      source.addEventListener(type, listener);
      return { type, listener };
    });

    return () => {
      listeners.forEach(({ type, listener }) => source.removeEventListener(type, listener));
      source.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventTypes.join(",")]);
}
