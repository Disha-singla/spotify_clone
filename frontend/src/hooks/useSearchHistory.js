import { useCallback, useState } from "react";

const STORAGE_KEY = "spotify_search_history";
const MAX_HISTORY = 8;

const useSearchHistory = () => {
  // Initialize from localStorage on first render
  const [history, setHistory] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const addToHistory = useCallback((query) => {
    if (!query.trim()) return;
    setHistory((prev) => {
      // Remove duplicate if it already exists
      const filtered = prev.filter(
        (item) => item.toLowerCase() !== query.toLowerCase(),
      );
      // Add to front, limit to MAX_HISTORY items
      const next = [query, ...filtered].slice(0, MAX_HISTORY);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const removeFromHistory = useCallback((query) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item !== query);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { history, addToHistory, removeFromHistory, clearHistory };
};

export default useSearchHistory;
