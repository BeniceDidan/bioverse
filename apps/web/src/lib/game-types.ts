export interface GameLinkSummary {
  id: string;
  title: string;
  description: string;
  url: string;
  /** Derived server-side from the URL host — "Wordwall", "Quizizz", and so on. */
  provider: string;
  isPublished: boolean;
  order: number;
  createdAt: string;
  /** Null when the teacher filed the game under Jaringan Hewan generally
   * rather than one submateri. */
  materialSection: { id: string; title: string; slug?: string } | null;
}
