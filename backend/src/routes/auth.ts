import { Router } from "express";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getRepository } from "../data/index.js";
import { authStore } from "../data/authStore.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const repo = getRepository();
const router = Router();

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(100),
  name: z.string().min(1).max(80),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/signup", validateBody(signupSchema), async (req, res) => {
  const { email, password, name } = req.body as z.infer<typeof signupSchema>;
  const existing = await repo.getProfileByEmail(email);
  if (existing) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }
  const id = randomUUID();
  const hash = await bcrypt.hash(password, 10);
  const profile = await repo.createProfile({ id, email, name });
  authStore.setPassword(id, hash);
  res.status(201).json({ token: signToken(id), profile });
});

router.post("/login", validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const profile = await repo.getProfileByEmail(email);
  if (!profile) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  const hash = authStore.getPassword(profile.id);
  if (!hash || !(await bcrypt.compare(password, hash))) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  res.json({ token: signToken(profile.id), profile });
});

router.post("/forgot", validateBody(z.object({ email: z.string().email() })), (_req, res) => {
  // Mock: never reveal whether the account exists.
  res.json({ message: "If that account exists, a reset link has been sent." });
});

router.get("/me", requireAuth, async (req, res) => {
  const profile = await repo.getProfileById(req.userId!);
  if (!profile) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  res.json({ profile });
});

router.patch(
  "/me",
  requireAuth,
  validateBody(z.object({ name: z.string().min(1).max(80).optional(), avatar_url: z.string().optional() })),
  async (req, res) => {
    const profile = await repo.updateProfile(req.userId!, req.body as { name?: string; avatar_url?: string });
    res.json({ profile });
  },
);

// Google OAuth is handled by Supabase Auth in production. This endpoint exists
// so the client can exchange a Supabase session for a ClipForge profile.
router.post(
  "/oauth",
  validateBody(z.object({ email: z.string().email(), name: z.string().optional(), avatar_url: z.string().optional() })),
  async (req, res) => {
    const { email, name, avatar_url } = req.body;
    let profile = await repo.getProfileByEmail(email);
    if (!profile) {
      profile = await repo.createProfile({
        id: randomUUID(),
        email,
        name: name || email.split("@")[0],
        avatar_url: avatar_url ?? null,
      });
    }
    res.json({ token: signToken(profile.id), profile });
  },
);

router.post("/logout", (_req, res) => {
  // Token is stateless; client discards it. Endpoint kept for symmetry.
  res.json({ message: "Logged out." });
});

export default router;
