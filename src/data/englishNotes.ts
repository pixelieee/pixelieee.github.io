import { getCollection } from 'astro:content';

// Translations are optional. Only look up editions that exist in the collection.
export async function englishNotes() {
  const entries = await getCollection('notesEn');
  return new Map(entries.map((entry) => [entry.id, entry]));
}
