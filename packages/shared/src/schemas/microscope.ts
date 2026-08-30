import { z } from "zod";

/** The four magnifications a light microscope offers. Declared once and reused
 * by both the per-label form and the "apply to every label" action so the two
 * can never accept different values. */
export const magnificationSchema = z.union(
  [z.literal(40), z.literal(100), z.literal(400), z.literal(1000)],
  { errorMap: () => ({ message: "Pilih perbesaran" }) }
);

export const setSlideMagnificationSchema = z.object({
  magnification: magnificationSchema,
});
export type SetSlideMagnificationInput = z.infer<typeof setSlideMagnificationSchema>;

export const createHotspotSchema = z.object({
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  label: z.string().trim().min(1, "Nama label wajib diisi").max(80),
  // Optional on purpose: the slide already carries the tissue name, so asking
  // for it again per label duplicated it and let the two drift apart. The
  // server fills it in from the slide when the client omits it.
  tissueName: z.string().trim().max(120).optional(),
  tissueFunction: z.string().trim().min(1, "Fungsi wajib diisi").max(500),
  characteristics: z.string().trim().min(1, "Ciri-ciri wajib diisi").max(500),
  location: z.string().trim().min(1, "Lokasi wajib diisi").max(200),
  magnification: magnificationSchema,
});

/** The magnifications a light microscope actually offers, in the order a
 * student meets them on the revolving nosepiece. Kept here so the teacher
 * form, the API and the student view can never disagree about the options. */
export const MAGNIFICATIONS = [40, 100, 400, 1000] as const;
export type Magnification = (typeof MAGNIFICATIONS)[number];
export type CreateHotspotInput = z.infer<typeof createHotspotSchema>;

export const updateHotspotSchema = createHotspotSchema.partial();
export type UpdateHotspotInput = z.infer<typeof updateHotspotSchema>;

export const createSlideMetaSchema = z.object({
  materialSectionId: z.string().trim().min(1, "Pilih submateri"),
  tissueName: z.string().trim().min(1, "Nama jaringan wajib diisi").max(120),
  description: z.string().trim().min(1, "Deskripsi wajib diisi").max(500),
});
export type CreateSlideMetaInput = z.infer<typeof createSlideMetaSchema>;
