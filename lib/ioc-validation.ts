import { z } from "zod";

/**
 * IOC validation — one regex/check per indicator type.
 * `detectIocType` is used when a user pastes a raw value and we need to
 * guess its type before they confirm it (e.g. bulk import).
 */

const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6_RE = /^([0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{0,4}$/;
const DOMAIN_RE = /^(?!-)[a-zA-Z0-9-]{1,63}(?<!-)(\.[a-zA-Z0-9-]{1,63})*\.[a-zA-Z]{2,63}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MD5_RE = /^[a-fA-F0-9]{32}$/;
const SHA1_RE = /^[a-fA-F0-9]{40}$/;
const SHA256_RE = /^[a-fA-F0-9]{64}$/;

export const IOC_TYPES = [
  "IPV4",
  "IPV6",
  "DOMAIN",
  "URL",
  "EMAIL",
  "FILE_HASH_MD5",
  "FILE_HASH_SHA1",
  "FILE_HASH_SHA256",
] as const;

export type IocTypeValue = (typeof IOC_TYPES)[number];

function isValidIpv4(value: string): boolean {
  if (!IPV4_RE.test(value)) return false;
  return value.split(".").every((octet) => Number(octet) >= 0 && Number(octet) <= 255);
}

export function detectIocType(value: string): IocTypeValue | null {
  const v = value.trim();
  if (isValidIpv4(v)) return "IPV4";
  if (IPV6_RE.test(v)) return "IPV6";
  if (SHA256_RE.test(v)) return "FILE_HASH_SHA256";
  if (SHA1_RE.test(v)) return "FILE_HASH_SHA1";
  if (MD5_RE.test(v)) return "FILE_HASH_MD5";
  if (EMAIL_RE.test(v)) return "EMAIL";
  if (/^https?:\/\//i.test(v)) return "URL";
  if (DOMAIN_RE.test(v)) return "DOMAIN";
  return null;
}

export function validateIocValue(value: string, type: IocTypeValue): boolean {
  switch (type) {
    case "IPV4":
      return isValidIpv4(value);
    case "IPV6":
      return IPV6_RE.test(value);
    case "DOMAIN":
      return DOMAIN_RE.test(value);
    case "URL":
      try {
        new URL(value);
        return true;
      } catch {
        return false;
      }
    case "EMAIL":
      return EMAIL_RE.test(value);
    case "FILE_HASH_MD5":
      return MD5_RE.test(value);
    case "FILE_HASH_SHA1":
      return SHA1_RE.test(value);
    case "FILE_HASH_SHA256":
      return SHA256_RE.test(value);
    default:
      return false;
  }
}

export const CreateIocSchema = z
  .object({
    value: z.string().min(1),
    type: z.enum(IOC_TYPES),
    threatLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
    confidence: z.number().int().min(0).max(100).default(50),
    source: z.string().optional(),
    associatedCampaignId: z.string().optional(),
    associatedMalwareId: z.string().optional(),
    tags: z.array(z.string()).default([]),
  })
  .refine((data) => validateIocValue(data.value, data.type), {
    message: "IOC value does not match the declared type's format",
    path: ["value"],
  });

export const UpdateIocSchema = z.object({
  threatLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  confidence: z.number().int().min(0).max(100).optional(),
  status: z.enum(["ACTIVE", "EXPIRED", "FALSE_POSITIVE"]).optional(),
  tags: z.array(z.string()).optional(),
  lastSeen: z.coerce.date().optional(),
});
