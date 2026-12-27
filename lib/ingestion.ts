import { z } from "zod";
import type { EventType, Severity } from "@prisma/client";

// Generic normalized event accepted by our internal schema
export const NormalizedEventSchema = z.object({
  eventId: z.string(),
  timestamp: z.coerce.date().optional(),
  sourceIp: z.string(),
  destinationIp: z.string().optional(),
  sourcePort: z.number().int().optional(),
  destinationPort: z.number().int().optional(),
  protocol: z.string().optional(),
  user: z.string().optional(),
  device: z.string().optional(),
  hostname: z.string().optional(),
  eventType: z.enum(["ALERT", "FLOW", "DNS", "HTTP", "TLS", "SSH", "FILEINFO", "AUTH", "SYSTEM"]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  mitreTechniqueId: z.string().optional(),
  detectionRule: z.string().optional(),
  country: z.string().optional(),
  rawPayload: z.record(z.unknown()).optional(),
});

export type NormalizedEvent = z.infer<typeof NormalizedEventSchema>;

// Suricata EVE JSON event (subset of fields we care about)
const SuricataEveSchema = z.object({
  timestamp: z.string(),
  event_type: z.enum(["alert", "flow", "dns", "http", "tls", "ssh", "fileinfo"]),
  src_ip: z.string(),
  dest_ip: z.string().optional(),
  src_port: z.number().optional(),
  dest_port: z.number().optional(),
  proto: z.string().optional(),
  alert: z
    .object({
      signature: z.string().optional(),
      severity: z.number().optional(),
      signature_id: z.number().optional(),
    })
    .optional(),
});

const SURICATA_TYPE_MAP: Record<string, EventType> = {
  alert: "ALERT",
  flow: "FLOW",
  dns: "DNS",
  http: "HTTP",
  tls: "TLS",
  ssh: "SSH",
  fileinfo: "FILEINFO",
};

// Suricata severity: 1 = high priority ... 3 = low priority (inverse of ours)
function suricataSeverityToSocSeverity(sev?: number): Severity {
  switch (sev) {
    case 1:
      return "CRITICAL";
    case 2:
      return "HIGH";
    case 3:
      return "MEDIUM";
    default:
      return "LOW";
  }
}

export function normalizeSuricataEvent(raw: unknown): NormalizedEvent {
  const parsed = SuricataEveSchema.parse(raw);
  return {
    eventId: `suricata-${parsed.alert?.signature_id ?? crypto.randomUUID()}-${Date.now()}`,
    timestamp: new Date(parsed.timestamp),
    sourceIp: parsed.src_ip,
    destinationIp: parsed.dest_ip,
    sourcePort: parsed.src_port,
    destinationPort: parsed.dest_port,
    protocol: parsed.proto,
    eventType: SURICATA_TYPE_MAP[parsed.event_type],
    severity: suricataSeverityToSocSeverity(parsed.alert?.severity),
    detectionRule: parsed.alert?.signature,
    rawPayload: raw as Record<string, unknown>,
  };
}
