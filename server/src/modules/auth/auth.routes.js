import { Router } from "express";

/** Phase 5 adds register / login / refresh / logout. For now: the current identity. */
export const authRouter = Router();

authRouter.get("/me", (req, res) => {
  const { id, name, email, role } = req.user;
  res.json({ id, name, email, role, avatarUrl: null });
});
