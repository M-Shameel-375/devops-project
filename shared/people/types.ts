/** A person as shown in lists, chats and cards, in any module. */
export interface PersonSummary {
  id: string;
  name: string;
  /** Used in profile links: /people/username. */
  username: string;
  initials: string;
  avatarUrl: string | null;
  headline: string;
  location: string;
  trust: number;
  rating: number;
  sessions: number;
  online: boolean;
}
