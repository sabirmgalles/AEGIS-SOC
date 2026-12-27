import { EventEmitter } from "events";

/**
 * In-process event broadcaster used to fan new events out to connected SSE
 * clients (see app/api/realtime/stream/route.ts).
 *
 * LIMITATION: this only broadcasts to clients connected to the SAME server
 * instance/process. That's fine for local dev and a single long-running
 * server, but on Vercel's serverless model, each function invocation may run
 * in a different instance, so a client connected to instance A will never
 * see an event published from instance B. For real multi-instance
 * production use, replace this with a shared pub/sub backend: Redis
 * (pub/sub or Streams), Supabase Realtime, Pusher, or Ably. The publish/
 * subscribe call sites below stay the same either way — only this file
 * changes.
 */
const globalForBroadcaster = globalThis as unknown as { socBroadcaster?: EventEmitter };

export const broadcaster = globalForBroadcaster.socBroadcaster ?? new EventEmitter();
broadcaster.setMaxListeners(0);

if (process.env.NODE_ENV !== "production") globalForBroadcaster.socBroadcaster = broadcaster;

export type RealtimeEventType =
  | "NEW_SECURITY_EVENT"
  | "NEW_INCIDENT"
  | "INCIDENT_STATUS_CHANGED"
  | "NEW_IOC"
  | "IDS_ALERT";

export interface RealtimeMessage {
  type: RealtimeEventType;
  payload: unknown;
  timestamp: string;
}

const CHANNEL = "soc-events";

export function publish(type: RealtimeEventType, payload: unknown) {
  const message: RealtimeMessage = { type, payload, timestamp: new Date().toISOString() };
  broadcaster.emit(CHANNEL, message);
}

export function subscribe(handler: (message: RealtimeMessage) => void): () => void {
  broadcaster.on(CHANNEL, handler);
  return () => broadcaster.off(CHANNEL, handler);
}
