import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import * as gameService from "./game.service";

// ── Teacher ──────────────────────────────────────────────────────────────

export const createGame = asyncHandler(async (req: Request, res: Response) => {
  // The body has already been through createGameLinkSchema in the route, so
  // the URL here is guaranteed to be a real http(s) link.
  const game = await gameService.createGameLink(req.user!.id, req.body);
  res.status(201).json({ success: true, data: { game } });
});

export const listGames = asyncHandler(async (req: Request, res: Response) => {
  const games = await gameService.listGameLinksForTeacher(req.user!.id);
  res.status(200).json({ success: true, data: { games } });
});

export const updateGame = asyncHandler(async (req: Request, res: Response) => {
  const game = await gameService.updateGameLink(req.params.id, req.user!.id, req.body);
  res.status(200).json({ success: true, data: { game } });
});

export const publishGame = asyncHandler(async (req: Request, res: Response) => {
  const game = await gameService.setGameLinkPublished(req.params.id, req.user!.id, true);
  res.status(200).json({ success: true, data: { game } });
});

export const unpublishGame = asyncHandler(async (req: Request, res: Response) => {
  const game = await gameService.setGameLinkPublished(req.params.id, req.user!.id, false);
  res.status(200).json({ success: true, data: { game } });
});

export const deleteGame = asyncHandler(async (req: Request, res: Response) => {
  await gameService.deleteGameLink(req.params.id, req.user!.id);
  res.status(200).json({ success: true, data: { message: "Game dihapus" } });
});

export const deleteAllGames = asyncHandler(async (req: Request, res: Response) => {
  const count = await gameService.deleteAllGameLinks(req.user!.id);
  res.status(200).json({ success: true, data: { count, message: `${count} game dihapus` } });
});

// ── Public ───────────────────────────────────────────────────────────────

export const listPublicGames = asyncHandler(async (_req: Request, res: Response) => {
  const games = await gameService.listPublicGameLinks();
  res.status(200).json({ success: true, data: { games } });
});
