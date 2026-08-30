"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Rocket, EyeOff, Trash2, Plus, X, AlertCircle } from "lucide-react";
import { MAGNIFICATIONS } from "@bioverse/shared";
import { useAuthStore } from "@/lib/auth-store";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { resolveFileUrl } from "@/lib/resolve-file-url";
import type { MicroscopeHotspot, MicroscopeSlideDetail } from "@/lib/microscope-types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/* Magnification is held as a string like every other field here so the form
   stays one plain object; it is turned into a number just before saving,
   because the API only accepts 40, 100, 400 or 1000. */
const EMPTY_FORM = {
  label: "",
  tissueFunction: "",
  characteristics: "",
  location: "",
  magnification: "",
};

/** What the API actually receives — magnification as a real number. */
type HotspotPayload = Omit<typeof EMPTY_FORM, "magnification"> & { magnification: number };

export default function AnnotateSlidePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, status } = useAuthStore();
  const queryClient = useQueryClient();
  // Measured against the <img> itself, never the wrapper: the wrapper is a grid
  // item and stretches to whichever column is taller, so its box stops matching
  // the picture as soon as the side panel outgrows it.
  const imageRef = useRef<HTMLImageElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (status === "authenticated" && user && user.role !== "TEACHER") router.replace("/");
  }, [status, user, router]);

  const slideQuery = useQuery({
    queryKey: ["teacher-microscope-slide", params.id],
    queryFn: () => apiClient.get<{ slide: MicroscopeSlideDetail }>(`/api/teacher/microscope/slides/${params.id}`),
    enabled: status === "authenticated" && user?.role === "TEACHER",
  });

  const [pendingPos, setPendingPos] = useState<{ x: number; y: number } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (data: HotspotPayload & { xPercent: number; yPercent: number }) =>
      apiClient.post(`/api/teacher/microscope/slides/${params.id}/hotspots`, data),
    onSuccess: () => {
      setPendingPos(null);
      setForm(EMPTY_FORM);
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ["teacher-microscope-slide", params.id] });
    },
    onError: (err) => setFormError(err instanceof ApiClientError ? err.message : "Gagal menyimpan label"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: HotspotPayload }) =>
      apiClient.patch(`/api/teacher/microscope/hotspots/${id}`, data),
    onSuccess: () => {
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ["teacher-microscope-slide", params.id] });
    },
    onError: (err) => setFormError(err instanceof ApiClientError ? err.message : "Gagal menyimpan label"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/teacher/microscope/hotspots/${id}`),
    onSuccess: () => {
      setEditingId(null);
      setForm(EMPTY_FORM);
      queryClient.invalidateQueries({ queryKey: ["teacher-microscope-slide", params.id] });
    },
  });

  // Labels made before Perbesaran existed have no value, and opening each one
  // by hand to fix that is exactly the tedium this avoids. One picture was shot
  // down one objective, so the whole slide can be set in a single action.
  const [bulkMagnification, setBulkMagnification] = useState("");
  const [bulkNote, setBulkNote] = useState<string | null>(null);

  const bulkMagnificationMutation = useMutation({
    mutationFn: (magnification: number) =>
      apiClient.post<{ count: number; message: string }>(
        `/api/teacher/microscope/slides/${params.id}/magnification`,
        { magnification }
      ),
    onSuccess: (data) => {
      setBulkNote(data.message);
      queryClient.invalidateQueries({ queryKey: ["teacher-microscope-slide", params.id] });
    },
    onError: (err) =>
      setBulkNote(err instanceof ApiClientError ? err.message : "Gagal menerapkan perbesaran"),
  });

  const publishMutation = useMutation({
    mutationFn: () => apiClient.post(`/api/teacher/microscope/slides/${params.id}/publish`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["teacher-microscope-slide", params.id] }),
  });

  const unpublishMutation = useMutation({
    mutationFn: () => apiClient.post(`/api/teacher/microscope/slides/${params.id}/unpublish`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["teacher-microscope-slide", params.id] }),
  });

  // Tapping a dot swaps the label list for the edit form, and in the
  // single-column phone layout that form sits *below* the picture: measured
  // 836px down on a 412x740 screen, so not one pixel of it was on screen. The
  // tap looked like it did nothing — the list simply vanished. Bring the form
  // up to just under the sticky header whenever it opens out of view. On the
  // two-column desktop layout it is already beside the picture, so the guard
  // below skips the scroll entirely.
  useEffect(() => {
    if (!pendingPos && !editingId) return;
    const el = formRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const headerOffset = 72;
    if (top >= headerOffset && top <= window.innerHeight - 120) return;
    window.scrollTo({ top: window.scrollY + top - headerOffset, behavior: "smooth" });
  }, [pendingPos, editingId]);

  function handleImageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    // A click on the frame around the picture isn't a position on the slide.
    if (x < 0 || x > 100 || y < 0 || y > 100) return;
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setPendingPos({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }

  function startEdit(h: MicroscopeHotspot) {
    setPendingPos(null);
    setFormError(null);
    setEditingId(h.id);
    setForm({
      label: h.label,
      tissueFunction: h.tissueFunction,
      characteristics: h.characteristics,
      location: h.location,
      magnification: h.magnification ? String(h.magnification) : "",
    });
  }

  function cancelForm() {
    setPendingPos(null);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  }

  function submitForm() {
    if (!form.label.trim() || !form.tissueFunction.trim()) {
      setFormError("Label dan fungsi wajib diisi.");
      return;
    }
    if (!form.magnification) {
      setFormError("Pilih perbesaran mikroskopnya.");
      return;
    }
    const payload: HotspotPayload = { ...form, magnification: Number(form.magnification) };
    if (pendingPos) {
      createMutation.mutate({ ...payload, xPercent: pendingPos.x, yPercent: pendingPos.y });
    } else if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    }
  }

  if (status === "idle" || status === "loading" || (status === "authenticated" && user?.role !== "TEACHER")) {
    return <div className="py-24 text-center text-sm text-muted-foreground">Memuat...</div>;
  }

  const slide = slideQuery.data?.slide;
  const isFormOpen = !!pendingPos || !!editingId;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/kelola-mikroskop" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Kembali
      </Link>

      {slide && (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground">{slide.tissueName}</h1>
              <p className="text-sm text-muted-foreground">{slide.materialSection.title}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={slide.isPublished ? "success" : "muted"}>
                {slide.isPublished ? "Terbit" : "Draft"}
              </Badge>
              {slide.isPublished ? (
                <Button variant="outline" size="sm" onClick={() => unpublishMutation.mutate()} loading={unpublishMutation.isPending}>
                  <EyeOff className="size-4" /> Batalkan Terbit
                </Button>
              ) : (
                <Button size="sm" onClick={() => publishMutation.mutate()} loading={publishMutation.isPending}>
                  <Rocket className="size-4" /> Terbitkan
                </Button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-border bg-muted/30 p-3">
            <div className="min-w-[190px] flex-1">
              <Label htmlFor="bulk-magnification">Perbesaran seluruh preparat</Label>
              <select
                id="bulk-magnification"
                value={bulkMagnification}
                onChange={(e) => {
                  setBulkMagnification(e.target.value);
                  setBulkNote(null);
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="">Pilih perbesaran...</option>
                {MAGNIFICATIONS.map((m) => (
                  <option key={m} value={m}>
                    {m} kali
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={!bulkMagnification}
              loading={bulkMagnificationMutation.isPending}
              onClick={() => bulkMagnificationMutation.mutate(Number(bulkMagnification))}
            >
              Terapkan ke semua label
            </Button>
            <p className="basis-full text-xs text-muted-foreground">
              Satu foto diambil pada satu perbesaran, jadi semua label di preparat ini memakai angka
              yang sama. {bulkNote && <span className="font-medium text-foreground">{bulkNote}</span>}
            </p>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            Klik pada bagian gambar untuk menambahkan label baru. Klik titik yang sudah ada untuk mengedit.
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
            <div
              onClick={handleImageClick}
              className="relative self-start cursor-crosshair overflow-hidden rounded-2xl border border-border bg-black/5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imageRef}
                src={resolveFileUrl(slide.slideImageUrl)}
                alt={slide.tissueName}
                className="block w-full select-none"
                draggable={false}
              />

              {slide.hotspots.map((h, i) => (
                <button
                  key={h.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    startEdit(h);
                  }}
                  style={{ left: `${h.xPercent}%`, top: `${h.yPercent}%` }}
                  className={cn(
                    "absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white shadow-lg transition-transform hover:scale-110",
                    editingId === h.id ? "bg-accent text-accent-foreground" : "bg-primary"
                  )}
                >
                  {i + 1}
                </button>
              ))}

              {pendingPos && (
                <span
                  style={{ left: `${pendingPos.x}%`, top: `${pendingPos.y}%` }}
                  className="absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-accent text-accent-foreground shadow-lg"
                >
                  <Plus className="size-3.5" />
                </span>
              )}
            </div>

            <div>
              {isFormOpen ? (
                <div ref={formRef} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-heading text-sm font-semibold text-foreground">
                      {pendingPos ? "Label Baru" : "Edit Label"}
                    </h2>
                    <button onClick={cancelForm} aria-label="Tutup" className="text-muted-foreground hover:text-foreground">
                      <X className="size-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="label">Label Singkat</Label>
                      <Input
                        id="label"
                        value={form.label}
                        onChange={(e) => setForm({ ...form, label: e.target.value })}
                        placeholder="Contoh: Lumen"
                      />
                    </div>
                    <div>
                      <Label htmlFor="tissueFunction">Fungsi</Label>
                      <Input
                        id="tissueFunction"
                        value={form.tissueFunction}
                        onChange={(e) => setForm({ ...form, tissueFunction: e.target.value })}
                        placeholder="Tempat produksi sel sperma"
                      />
                    </div>
                    <div>
                      <Label htmlFor="characteristics">Ciri-Ciri</Label>
                      <Input
                        id="characteristics"
                        value={form.characteristics}
                        onChange={(e) => setForm({ ...form, characteristics: e.target.value })}
                        placeholder="Berbentuk tubular berkelok"
                      />
                    </div>
                    <div>
                      <Label htmlFor="location">Lokasi</Label>
                      <Input
                        id="location"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        placeholder="Testis"
                      />
                    </div>
                    <div>
                      <Label htmlFor="magnification">Perbesaran</Label>
                      <select
                        id="magnification"
                        value={form.magnification}
                        onChange={(e) => setForm({ ...form, magnification: e.target.value })}
                        className="mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                      >
                        <option value="">Pilih perbesaran...</option>
                        {MAGNIFICATIONS.map((m) => (
                          <option key={m} value={m}>
                            {m} kali
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Perbesaran mikroskop cahaya saat preparat ini difoto.
                      </p>
                    </div>

                    {formError && (
                      <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                        <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <Button size="sm" className="flex-1" onClick={submitForm} loading={isSaving}>
                        Simpan
                      </Button>
                      {editingId && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => deleteMutation.mutate(editingId)}
                          loading={deleteMutation.isPending}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <h2 className="font-heading text-sm font-semibold text-foreground">
                    Daftar Label ({slide.hotspots.length})
                  </h2>
                  {slide.hotspots.map((h, i) => (
                    <button
                      key={h.id}
                      onClick={() => startEdit(h)}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-left text-sm hover:border-primary/50"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{h.label}</p>
                        <p className="truncate text-xs text-muted-foreground">{h.location}</p>
                      </div>
                    </button>
                  ))}
                  {slide.hotspots.length === 0 && (
                    <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                      Belum ada label. Klik pada gambar untuk menambahkan.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
