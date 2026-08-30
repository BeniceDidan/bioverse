import { z } from "zod";

/** Game hosts the teacher is most likely to paste, mapped to the name shown on
 * the card. Anything unknown still works — the service falls back to the bare
 * hostname — this list only makes the common ones read nicely. */
export const GAME_PROVIDERS: Record<string, string> = {
  "wordwall.net": "Wordwall",
  "quizizz.com": "Quizizz",
  "kahoot.it": "Kahoot",
  "create.kahoot.it": "Kahoot",
  "learningapps.org": "LearningApps",
  "educaplay.com": "Educaplay",
  "blooket.com": "Blooket",
  "quizlet.com": "Quizlet",
  "baamboozle.com": "Baamboozle",
  "genially.com": "Genially",
  "liveworksheets.com": "Liveworksheets",
};

/** Only real web links may be stored. Without this an entry could carry a
 * `javascript:` URL that runs when a student clicks the card. */
const webUrl = z
  .string()
  .trim()
  .min(1, "Link game wajib diisi")
  .max(2000)
  .refine((value) => {
    try {
      const { protocol } = new URL(value);
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "Link harus diawali http:// atau https://");

export const createGameLinkSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(120),
  description: z.string().trim().min(1, "Deskripsi wajib diisi").max(500),
  url: webUrl,
  // Optional so a teacher can gather general Jaringan Hewan games before any
  // submateri has been published.
  materialSectionId: z.string().trim().min(1).optional().nullable(),
});
export type CreateGameLinkInput = z.infer<typeof createGameLinkSchema>;

export const updateGameLinkSchema = createGameLinkSchema.partial();
export type UpdateGameLinkInput = z.infer<typeof updateGameLinkSchema>;
