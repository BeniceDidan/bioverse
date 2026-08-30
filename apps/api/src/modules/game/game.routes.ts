import { Router } from "express";
import { createGameLinkSchema, updateGameLinkSchema } from "@bioverse/shared";
import { requireAuth, requireRole } from "../../middleware/auth";
import { csrfProtection } from "../../middleware/security";
import { validateBody } from "../../middleware/validate";
import * as gameController from "./game.controller";

export const teacherGameRouter = Router();

teacherGameRouter.use(requireAuth, requireRole("TEACHER"));

teacherGameRouter.get("/games", gameController.listGames);
teacherGameRouter.post("/games", csrfProtection, validateBody(createGameLinkSchema), gameController.createGame);
// Declared before "/games/:id" so "all" is never read as a game id — the same
// ordering trap the materi routes hit.
teacherGameRouter.delete("/games/all", csrfProtection, gameController.deleteAllGames);
teacherGameRouter.patch("/games/:id", csrfProtection, validateBody(updateGameLinkSchema), gameController.updateGame);
teacherGameRouter.post("/games/:id/publish", csrfProtection, gameController.publishGame);
teacherGameRouter.post("/games/:id/unpublish", csrfProtection, gameController.unpublishGame);
teacherGameRouter.delete("/games/:id", csrfProtection, gameController.deleteGame);

export const gameRouter = Router();

// Public like the other content modules: the student-facing page is
// server-rendered with no session available, and requiring auth here is
// exactly what once made published quizzes invisible to everyone.
gameRouter.get("/games", gameController.listPublicGames);
