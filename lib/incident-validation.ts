import { z } from "zod";

export const CreateIncidentSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  priority: z.number().int().min(1).max(5).default(3),
  sourceIp: z.string().optional(),
  assetId: z.string().optional(),
  assignedToId: z.string().optional(),
  // Optional linkage at creation time
  eventIds: z.array(z.string()).default([]),
  iocIds: z.array(z.string()).default([]),
  mitreTechniqueIds: z.array(z.string()).default([]),
});

export const UpdateIncidentSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  assignedToId: z.string().nullable().optional(),
  status: z.enum([
    "DETECTED",
    "TRIAGED",
    "INVESTIGATING",
    "CONTAINED",
    "ERADICATED",
    "RECOVERED",
    "CLOSED",
  ]).optional(),
  resolution: z.string().max(5000).optional(),
});

export const AddCommentSchema = z.object({
  body: z.string().min(1).max(5000),
});

export const LinkIdsSchema = z.object({
  ids: z.array(z.string()).min(1),
});
