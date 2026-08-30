"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Gamepad2,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
} from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { apiClient, ApiClientError } from "@/lib/api-client";
import type { MaterialSectionOption } from "@/lib/microscope-types";
import type { GameLinkSummary } from "@/lib/game-types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog, type ConfirmState } from "@/components/ui/confirm-dialog";

export default function KelolaGamifikasiPage() {
  const router = useRouter();
  const { user, status } = useAuthStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (status === "authenticated" && user && user.role !== "TEACHER") router.replace("/");
  }, [status, user, router]);

  const [materialSectionId, setMaterialSectionId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const sectionsQuery = useQuery({
    queryKey: ["teacher-sections"],
    queryFn: () => apiClient.get<{ sections: MaterialSectionOption[] }>("/api/teacher/materials/sections"),
    enabled: status === "authenticated" && user?.role === "TEACHER",
  });

  const gamesQuery = useQuery({
    queryKey: ["teacher-games"],
    queryFn: () => apiClient.get<{ games: GameLinkSummary[] }>("/api/teacher/games/games"),
    enabled: status === "authenticated" && user?.role === "TEACHER",
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient.post("/api/teacher/games/games", {
        title,
        description,
        url,
        // Empty means "not tied to one submateri" — the API stores null.
        materialSectionId: materialSectionId || null,
      }),
    onSuccess: () => {
      setFormError(null);
      setTitle("");
      setDescription("");
      setUrl("");
      setMaterialSectionId("");
      queryClient.invalidateQueries({ queryKey: ["teacher-games"] });
    },
    onError: (err) => setFormError(err instanceof ApiClientError ? err.message : "Gagal menambahkan game"),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      apiClient.post(`/api/teacher/games/games/${id}/${publish ? "publish" : "unpublish"}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["teacher-games"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/teacher/games/games/${id}`),
    onSuccess: () => {
      setConfirmState(null);
      queryClient.invalidateQueries({ queryKey: ["teacher-games"] });
    },
  });

  const deleteAllMutation = useMutation({
    mutationFn: () => apiClient.delete<{ message: string }>("/api/teacher/games/games/all"),
    onSuccess: () => {
      setConfirmState(null);
      queryClient.invalidateQueries({ queryKey: ["teacher-games"] });
    },
    onError: (err) =>
      setFormError(err instanceof ApiClientError ? err.message : "Gagal menghapus semua game"),
  });

  function handleDeleteAll() {
    setConfirmState({
      title: `Hapus semua ${games.length} game?`,
      description:
        "Seluruh daftar game akan terhapus dan hilang dari halaman Gamifikasi siswa. Game aslinya di Wordwall dan sejenisnya tidak ikut terhapus. Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: "Hapus Semua",
      onConfirm: () => {
        setConfirmState(null);
        deleteAllMutation.mutate();
      },
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !description.trim()) return setFormError("Judul dan deskripsi wajib diisi.");
    if (!url.trim()) return setFormError("Link game wajib diisi.");
    createMutation.mutate();
  }

  if (status === "idle" || status === "loading" || (status === "authenticated" && user?.role !== "TEACHER")) {
    return <div className="py-24 text-center text-sm text-muted-foreground">Memuat...</div>;
  }

  const sections = sectionsQuery.data?.sections ?? [];
  const games = gamesQuery.data?.games ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Gamepad2 className="size-7" />
        </span>
        <h1 className="mt-4 font-heading text-3xl font-bold text-foreground">Kelola Gamifikasi</h1>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          Kumpulkan link game Jaringan Hewan dari Wordwall, Quizizz, dan sejenisnya.
        </p>
      </div>

      <Card className="mt-8">
        <CardContent className="p-6">
          <h2 className="flex items-center gap-2 font-heading font-semibold text-foreground">
            <PlusCircle className="size-4 text-primary" /> Tambah Game Baru
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <Label htmlFor="url">Link Game</Label>
              <Input
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://wordwall.net/resource/..."
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Tempel link dari Wordwall, Quizizz, Kahoot, LearningApps, atau situs game lain. Nama
                aplikasinya terbaca otomatis dari link.
              </p>
            </div>

            <div>
              <Label htmlFor="title">Judul Game</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Tebak Jaringan Epitel"
              />
            </div>

            <div>
              <Label htmlFor="description">Deskripsi Singkat</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Cocokkan gambar preparat dengan nama jaringannya."
              />
            </div>

            <div>
              <Label htmlFor="section">Submateri Terkait (opsional)</Label>
              <select
                id="section"
                value={materialSectionId}
                onChange={(e) => setMaterialSectionId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground"
              >
                <option value="">Umum — tidak terikat submateri</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} {s.isPublished ? "" : "(draft)"}
                  </option>
                ))}
              </select>
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <Button type="submit" className="w-full" loading={createMutation.isPending}>
              <PlusCircle className="size-4" /> Tambah Game
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="mt-10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading font-semibold text-foreground">Game Anda</h2>
          {games.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10"
              onClick={handleDeleteAll}
              loading={deleteAllMutation.isPending}
            >
              <Trash2 className="size-4" /> Hapus Semua
            </Button>
          )}
        </div>
        {games.map((game) => (
          <Card key={game.id}>
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Gamepad2 className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{game.title}</p>
                <a
                  href={game.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1 truncate text-xs text-muted-foreground hover:text-primary"
                >
                  <span className="truncate">{game.url}</span>
                  <ExternalLink className="size-3 shrink-0" />
                </a>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge variant={game.isPublished ? "success" : "muted"}>
                    {game.isPublished ? <CheckCircle2 className="size-3" /> : null}
                    {game.isPublished ? "Terbit" : "Draft"}
                  </Badge>
                  <Badge variant="outline">{game.provider}</Badge>
                  {game.materialSection && <Badge variant="secondary">{game.materialSection.title}</Badge>}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => publishMutation.mutate({ id: game.id, publish: !game.isPublished })}
                  loading={publishMutation.isPending}
                >
                  {game.isPublished ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {game.isPublished ? "Batalkan Terbit" : "Terbitkan"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    setConfirmState({
                      title: "Hapus game ini?",
                      description: `"${game.title}" akan hilang dari daftar dan dari halaman Gamifikasi siswa. Game aslinya di ${game.provider} tidak ikut terhapus.`,
                      onConfirm: () => deleteMutation.mutate(game.id),
                    })
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {games.length === 0 && !gamesQuery.isLoading && (
          <p className="py-8 text-center text-sm text-muted-foreground">Belum ada game yang ditambahkan.</p>
        )}
      </div>

      <ConfirmDialog
        state={confirmState}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
        loading={deleteMutation.isPending || deleteAllMutation.isPending}
      />
    </div>
  );
}
