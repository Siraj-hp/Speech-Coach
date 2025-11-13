import { HistoryItem } from '../types';

const STORAGE_KEY = 'speechCoachHistory';

export function getHistory(): HistoryItem[] {
  try {
    const storedHistory = localStorage.getItem(STORAGE_KEY);
    if (storedHistory) {
      return JSON.parse(storedHistory) as HistoryItem[];
    }
  } catch (error) {
    console.error("Failed to parse history from localStorage", error);
    // If parsing fails, clear the corrupted data
    localStorage.removeItem(STORAGE_KEY);
  }
  return [];
}

function saveHistory(history: HistoryItem[]): void {
  try {
    // Keep history to a reasonable size, e.g., 50 items
    const sortedHistory = history.sort((a, b) => b.id - a.id);
    const limitedHistory = sortedHistory.slice(0, 50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(limitedHistory));
  } catch (error) {
    console.error("Failed to save history to localStorage", error);
  }
}

export function addHistoryItem(item: HistoryItem): void {
  const currentHistory = getHistory();
  const updatedHistory = [item, ...currentHistory];
  saveHistory(updatedHistory);
}
