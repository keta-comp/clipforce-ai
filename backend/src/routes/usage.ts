import { Router } from "express";
import { getRepository } from "../data/index.js";
import { requireAuth } from "../middleware/auth.js";
import { planLimits } from "../lib/plan.js";

const repo = getRepository();
const router = Router();

function monthKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

router.get("/", requireAuth, async (req, res) => {
  const profile = await repo.getProfileById(req.userId!);
  const usage = await repo.getUsage(req.userId!, monthKey());
  const limits = planLimits(profile?.plan ?? "free");
  res.json({ usage, limits, plan: profile?.plan ?? "free" });
});

export default router;
