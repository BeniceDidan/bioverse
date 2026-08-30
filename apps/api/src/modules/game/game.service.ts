import { GAME_PROVIDERS } from "@bioverse/shared";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/ApiError";

/** Work out which tool a link points at from the URL itself rather than asking
 * the teacher to pick, so the badge on the card can never contradict where the
 * link actually goes. Unknown hosts keep their bare domain, which still reads
 * better than "Lainnya". */
export function detectProvider(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, "").toLowerCase();
    if (GAME_PROVIDERS[host]) return GAME_PROVIDERS[host];
    const known = Object.keys(GAME_PROVIDERS).find((h) => host.endsWith(h));
    return known ? GAME_PROVIDERS[known] : host;
  } catch {
    return "Lainnya";
  }
}

interface CreateGameLinkInput {
  title: string;
  description: string;
  url: string;
  materialSectionId?: string | null;
}

export async function createGameLink(teacherId: string, input: CreateGameLinkInput) {
  if (input.materialSectionId) {
    const section = await prisma.materialSection.findUnique({ where: { id: input.materialSectionId } });
    if (!section) throw ApiError.badRequest("Submateri tidak ditemukan");
  }

  const count = await prisma.gameLink.count({ where: { teacherId } });

  return prisma.gameLink.create({
    data: {
      teacherId,
      title: input.title,
      description: input.description,
      url: input.url,
      provider: detectProvider(input.url),
      materialSectionId: input.materialSectionId || null,
      order: count + 1,
    },
    include: { materialSection: { select: { id: true, title: true } } },
  });
}

export async function listGameLinksForTeacher(teacherId: string) {
  return prisma.gameLink.findMany({
    where: { teacherId },
    orderBy: { createdAt: "desc" },
    include: { materialSection: { select: { id: true, title: true } } },
  });
}

async function getOwnedGameLink(gameId: string, teacherId: string) {
  const game = await prisma.gameLink.findUnique({ where: { id: gameId } });
  if (!game || game.teacherId !== teacherId) throw ApiError.notFound("Game tidak ditemukan");
  return game;
}

export async function updateGameLink(
  gameId: string,
  teacherId: string,
  data: Partial<{ title: string; description: string; url: string; materialSectionId: string | null }>
) {
  await getOwnedGameLink(gameId, teacherId);

  if (data.materialSectionId) {
    const section = await prisma.materialSection.findUnique({ where: { id: data.materialSectionId } });
    if (!section) throw ApiError.badRequest("Submateri tidak ditemukan");
  }

  // Fields are picked by name, never spread from the request body: anything
  // else the client sent would otherwise reach the database — teacherId
  // included, which would hand the game to another account.
  return prisma.gameLink.update({
    where: { id: gameId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.url !== undefined && { url: data.url, provider: detectProvider(data.url) }),
      ...(data.materialSectionId !== undefined && { materialSectionId: data.materialSectionId || null }),
    },
    include: { materialSection: { select: { id: true, title: true } } },
  });
}

export async function setGameLinkPublished(gameId: string, teacherId: string, isPublished: boolean) {
  await getOwnedGameLink(gameId, teacherId);
  return prisma.gameLink.update({ where: { id: gameId }, data: { isPublished } });
}

export async function deleteGameLink(gameId: string, teacherId: string) {
  await getOwnedGameLink(gameId, teacherId);
  await prisma.gameLink.delete({ where: { id: gameId } });
}

export async function deleteAllGameLinks(teacherId: string) {
  const result = await prisma.gameLink.deleteMany({ where: { teacherId } });
  return result.count;
}

// ── Public (student-facing) ──────────────────────────────────────────────

export async function listPublicGameLinks() {
  return prisma.gameLink.findMany({
    where: { isPublished: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: { materialSection: { select: { id: true, title: true, slug: true } } },
  });
}
