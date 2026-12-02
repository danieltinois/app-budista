/** Journal module API: free-text reflections, stored only on the device. */

export type JournalEntry = {
  id: number;
  lessonId: string | null;
  prompt: string;
  text: string;
  /** ISO timestamp. */
  createdAt: string;
};

export type NewJournalEntry = {
  lessonId?: string;
  prompt: string;
  text: string;
};

export interface JournalService {
  /** Saves a reflection. Blank text is ignored and returns null. */
  addEntry(entry: NewJournalEntry): Promise<JournalEntry | null>;
  /** Newest first. */
  listEntries(): Promise<JournalEntry[]>;
}
