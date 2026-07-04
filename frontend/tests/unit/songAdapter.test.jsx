import { describe, expect, it } from "vitest";
import { songToTrack } from "../../src/utils/songAdapter";

describe("songToTrack", () => {
  it("maps core backend Song fields onto the player track shape", () => {
    const song = {
      id: "song-1",
      title: "Test Song",
      durationMs: 185000, // 3:05
      audioUrl: "https://cdn.example.com/song.mp3",
      artist: { name: "Test Artist" },
      album: { coverUrl: "https://cdn.example.com/cover.jpg" },
    };

    const track = songToTrack(song);

    expect(track).toEqual({
      id: "song-1",
      name: "Test Song",
      image: "https://cdn.example.com/cover.jpg",
      file: "https://cdn.example.com/song.mp3",
      duration: "3:05",
      desc: "Test Artist",
      source: "db",
    });
  });

  it("pads single-digit seconds with a leading zero", () => {
    const song = { id: "s", title: "t", durationMs: 65000, audioUrl: "x", artist: {}, album: {} }; // 1:05
    expect(songToTrack(song).duration).toBe("1:05");
  });

  it("rounds down to whole seconds and formats sub-minute durations correctly", () => {
    const song = { id: "s", title: "t", durationMs: 9000, audioUrl: "x", artist: {}, album: {} }; // 0:09
    expect(songToTrack(song).duration).toBe("0:09");
  });

  it("falls back to 0:00 when durationMs is missing", () => {
    const song = { id: "s", title: "t", audioUrl: "x", artist: {}, album: {} };
    expect(songToTrack(song).duration).toBe("0:00");
  });

  it("falls back to null image and empty desc when album/artist are missing", () => {
    const song = { id: "s", title: "No Metadata Song", durationMs: 1000, audioUrl: "x" };
    const track = songToTrack(song);

    expect(track.image).toBeNull();
    expect(track.desc).toBe("");
  });

  it("falls back to null image when album has no coverUrl", () => {
    const song = { id: "s", title: "t", durationMs: 1000, audioUrl: "x", artist: { name: "A" }, album: {} };
    expect(songToTrack(song).image).toBeNull();
  });

  it("always tags the result with source: 'db'", () => {
    const song = { id: "s", title: "t", durationMs: 1000, audioUrl: "x" };
    expect(songToTrack(song).source).toBe("db");
  });
});
