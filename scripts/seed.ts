/**
 * Development-only seed script.
 * NEVER run this against a production database — it creates sample
 * users/assets/events for local development and demos only.
 *
 * Usage: npm run seed
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed a production environment.");
  }

  const admin = await prisma.user.upsert({
    where: { email: "admin@sentinel-soc.local" },
    update: {},
    create: {
      email: "admin@sentinel-soc.local",
      name: "Sabir MGALLES",
      passwordHash: await hashPassword("ChangeMe123!"),
      role: "SUPER_ADMIN",
      emailVerifiedAt: new Date(),
    },
  });

  const asset = await prisma.asset.upsert({
    where: { id: "seed-auth-server" },
    update: {},
    create: {
      id: "seed-auth-server",
      name: "Authentication Server",
      hostname: "auth01.internal",
      ipAddress: "10.0.0.5",
      assetType: "server",
      criticality: "HIGH",
    },
  });

  // A small starter set of real MITRE ATT&CK techniques (extend from the
  // official MITRE STIX/TAXII feed for full coverage — this is not the
  // complete matrix, just enough to exercise the module end-to-end).
  const techniques = [
    { techId: "T1190", name: "Exploit Public-Facing Application", tactic: "Initial Access" },
    { techId: "T1566", name: "Phishing", tactic: "Initial Access" },
    { techId: "T1110", name: "Brute Force", tactic: "Credential Access" },
    { techId: "T1555", name: "Credentials from Password Stores", tactic: "Credential Access" },
    { techId: "T1071", name: "Application Layer Protocol", tactic: "Command and Control" },
  ];
  for (const t of techniques) {
    await prisma.mitreTechnique.upsert({ where: { techId: t.techId }, update: {}, create: t });
  }

  const actor = await prisma.threatActor.upsert({
    where: { name: "APT-DEMO-01" },
    update: {},
    create: { name: "APT-DEMO-01", country: "Unknown", motivation: "Financial" },
  });
  const campaign = await prisma.campaign.upsert({
    where: { id: "seed-campaign-1" },
    update: {},
    create: { id: "seed-campaign-1", name: "Credential Sweep 2026", threatActorId: actor.id },
  });
  await prisma.ioc.upsert({
    where: { value_type: { value: "185.220.101.4", type: "IPV4" } },
    update: {},
    create: {
      value: "185.220.101.4",
      type: "IPV4",
      threatLevel: "HIGH",
      confidence: 80,
      source: "internal-detection",
      associatedCampaignId: campaign.id,
    },
  });

  await prisma.securityEvent.upsert({
    where: { eventId: "seed-event-1" },
    update: {},
    create: {
      eventId: "seed-event-1",
      sourceIp: "185.220.101.4",
      destinationIp: asset.ipAddress,
      eventType: "AUTH",
      severity: "HIGH",
      detectionRule: "Repeated failed logins",
      mitreTechniqueId: "T1110",
      assetId: asset.id,
      country: "DE",
    },
  });

  console.log("Seed complete. Admin login: admin@sentinel-soc.local / ChangeMe123!");
  console.log(`Created user ${admin.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
