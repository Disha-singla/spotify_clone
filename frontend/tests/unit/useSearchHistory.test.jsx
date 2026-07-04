import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import useSearchHistory from "../../src/hooks/useSearchHistory";

describe("useSearchHistory", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts empty when localStorage has nothing stored", () => {
    const { result } = renderHook(() => useSearchHistory());
    expect(result.current.history).toEqual([]);
  });

  it("hydrates initial state from localStorage", () => {
    localStorage.setItem("spotify_search_history", JSON.stringify(["old query"]));
    const { result } = renderHook(() => useSearchHistory());
    expect(result.current.history).toEqual(["old query"]);
  });

  it("adds a query to the front of history and persists it", () => {
    const { result } = renderHook(() => useSearchHistory());

    act(() => result.current.addToHistory("lofi beats"));

    expect(result.current.history).toEqual(["lofi beats"]);
    expect(JSON.parse(localStorage.getItem("spotify_search_history"))).toEqual(["lofi beats"]);
  });

  it("ignores blank/whitespace-only queries", () => {
    const { result } = renderHook(() => useSearchHistory());
    act(() => result.current.addToHistory("   "));
    expect(result.current.history).toEqual([]);
  });

  it("de-duplicates case-insensitively, moving the existing entry to the front", () => {
    const { result } = renderHook(() => useSearchHistory());

    act(() => result.current.addToHistory("Rock"));
    act(() => result.current.addToHistory("Jazz"));
    act(() => result.current.addToHistory("rock"));

    expect(result.current.history).toEqual(["rock", "Jazz"]);
  });

  it("caps history at 8 entries, dropping the oldest", () => {
    const { result } = renderHook(() => useSearchHistory());

    for (let i = 1; i <= 9; i++) {
      act(() => result.current.addToHistory(`query-${i}`));
    }

    expect(result.current.history).toHaveLength(8);
    expect(result.current.history[0]).toBe("query-9");
    expect(result.current.history).not.toContain("query-1");
  });

  it("removes a specific entry from history", () => {
    const { result } = renderHook(() => useSearchHistory());

    act(() => result.current.addToHistory("keep-me"));
    act(() => result.current.addToHistory("remove-me"));
    act(() => result.current.removeFromHistory("remove-me"));

    expect(result.current.history).toEqual(["keep-me"]);
    expect(JSON.parse(localStorage.getItem("spotify_search_history"))).toEqual(["keep-me"]);
  });

  it("clears all history and localStorage", () => {
    const { result } = renderHook(() => useSearchHistory());

    act(() => result.current.addToHistory("a"));
    act(() => result.current.clearHistory());

    expect(result.current.history).toEqual([]);
    expect(localStorage.getItem("spotify_search_history")).toBeNull();
  });

  it("falls back to empty history if localStorage contains invalid JSON", () => {
    localStorage.setItem("spotify_search_history", "{not valid json");
    const { result } = renderHook(() => useSearchHistory());
    expect(result.current.history).toEqual([]);
  });
});
