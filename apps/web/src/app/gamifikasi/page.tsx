import type { Metadata } from "next";
import { Gamepad2, ExternalLink, Sparkles } from "lucide-react";
import { apiServerGet } from "@/lib/api-server";
import type { GameLinkSummary } from "@/lib/game-types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Gamifikasi" };

export default async function GamifikasiPage() {
  const data = await apiServerGet<{ games: GameLinkSummary[] }>("/api/games/games");
  const games = data?.games ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <Badge variant="secondary" className="mb-3">
          <Gamepad2 className="size-3.5" /> Gamifikasi
        </Badge>
        <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">Belajar Sambil Bermain</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
          Kumpulan game Jaringan Hewan pilihan guru. Klik salah satu untuk memainkannya di aplikasi aslinya.
        </p>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          /* Games live on other sites, so this is a plain anchor rather than a
             next/link route. noopener keeps the game page from reaching back
             into this tab through window.opener. */
          <a
            key={game.id}
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group focus-visible:outline-none"
          >
            <Card className="h-full transition-all hover:-translate-y-1 hover:shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-primary">
              <CardContent className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Gamepad2 className="size-5" />
                  </span>
                  <Badge variant="outline">{game.provider}</Badge>
                </div>

                <h2 className="mt-4 font-heading font-semibold text-foreground">{game.title}</h2>
                <p className="mt-1 line-clamp-3 flex-1 text-sm text-muted-foreground">{game.description}</p>

                <div className="mt-4 flex items-center justify-between gap-2">
                  {game.materialSection ? (
                    <Badge variant="secondary" className="max-w-[70%] truncate">
                      {game.materialSection.title}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Umum</Badge>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                    Mainkan <ExternalLink className="size-3.5" />
                  </span>
                </div>
              </CardContent>
            </Card>
          </a>
        ))}

        {games.length === 0 && (
          <div className="col-span-full flex flex-col items-center gap-3 py-16 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Sparkles className="size-7" />
            </span>
            <p className="font-medium text-foreground">Belum ada game</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Game akan muncul di sini setelah guru menambahkannya.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
