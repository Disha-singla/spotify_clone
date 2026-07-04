import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PlayerContext } from "../../src/context/PlayerContext";
import SongItem from "../../src/components/SongItem";
import { makeTestStore, renderWithProviders } from "../utils/renderWithProviders";

function renderSongItem({ playWithId = vi.fn(), likedSongs = [] } = {}) {
  const store = makeTestStore({ player: { likedSongs, queue: [], history: [], currentTrack: null } });

  return {
    playWithId,
    store,
    ...renderWithProviders(
      <PlayerContext.Provider value={{ playWithId }}>
        <SongItem id="song-1" name="Test Track" desc="Test Artist" image="/cover.jpg" />
      </PlayerContext.Provider>,
      { store }
    ),
  };
}

describe("SongItem", () => {
  it("renders the song title, artist, and cover image", () => {
    renderSongItem();

    expect(screen.getByText("Test Track")).toBeInTheDocument();
    expect(screen.getByText("Test Artist")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /test track cover art/i })).toHaveAttribute(
      "src",
      "/cover.jpg"
    );
  });

  it("calls playWithId with the song's id when the artwork is clicked", async () => {
    const user = userEvent.setup();
    const { playWithId } = renderSongItem();

    await user.click(screen.getByRole("img", { name: /test track cover art/i }));

    expect(playWithId).toHaveBeenCalledWith("song-1");
  });

  it("shows an outlined heart when the song is not liked", () => {
    renderSongItem({ likedSongs: [] });
    expect(screen.getByText("♡")).toBeInTheDocument();
  });

  it("shows a filled heart when the song is already liked", () => {
    renderSongItem({ likedSongs: ["song-1"] });
    expect(screen.getByText("♥")).toBeInTheDocument();
  });

  it("toggling like does not also trigger playback (event propagation is stopped)", async () => {
    const user = userEvent.setup();
    const { playWithId, store } = renderSongItem({ likedSongs: [] });

    await user.click(screen.getByText("♡"));

    expect(playWithId).not.toHaveBeenCalled();
    expect(store.getState().player.likedSongs).toContain("song-1");
  });
});
