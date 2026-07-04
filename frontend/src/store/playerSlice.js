import { createSlice } from "@reduxjs/toolkit";
import { songsData } from "../assets/assets";

// Fisher-Yates shuffle (pure function, returns new array)
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const persistedState = (() => {
  try {
    return JSON.parse(localStorage.getItem("spotify_player_state"));
  } catch {
    return null;
  }
})();

const defaultState = {
  currentTrack: null,
  playStatus: false,
  volume: 0.8,
  isShuffle: false,
  repeatMode: 0, // 0=off  1=repeat-all  2=repeat-one
  queue: [...songsData],        // current ordered queue (shuffled or not)
  originalQueue: [...songsData],// always the natural order
  history: [],
  likedSongs: (() => {
    try {
      return JSON.parse(localStorage.getItem("spotify_liked_songs") || "[]");
    } catch {
      return [];
    }
  })(),
};

const initialState = {
  ...defaultState,
  ...persistedState,
  playStatus: false, // always reset on refresh
  // Re-derive queue on reload to avoid stale shuffle state confusion
  queue: persistedState?.queue ?? defaultState.queue,
  originalQueue: persistedState?.originalQueue ?? defaultState.originalQueue,
};

const playerSlice = createSlice({
  name: "player",
  initialState,
  reducers: {
    setTrack: (state, action) => {
      if (state.currentTrack) {
        state.history.push(state.currentTrack);
        if (state.history.length > 50) state.history.shift();
      }
      state.currentTrack = action.payload;
    },

    setPlayStatus: (state, action) => {
      state.playStatus = action.payload;
    },

    setVolume: (state, action) => {
      state.volume = Math.max(0, Math.min(1, action.payload));
    },

    // FIX: toggleShuffle now properly reorders the queue
    toggleShuffle: (state) => {
      state.isShuffle = !state.isShuffle;

      if (state.isShuffle) {
        // Build shuffled queue: current song first, rest shuffled
        const current = state.currentTrack;
        const others = state.originalQueue.filter(
          (s) => !current || s.id !== current.id
        );
        const shuffled = shuffleArray(others);
        state.queue = current ? [current, ...shuffled] : shuffled;
      } else {
        // Restore original order
        state.queue = [...state.originalQueue];
      }
    },

    // Cycles: 0 (off) → 1 (repeat all) → 2 (repeat one) → 0
    cycleRepeat: (state) => {
      state.repeatMode = (state.repeatMode + 1) % 3;
    },

    // FIX: setQueue updates BOTH queue and originalQueue; respects shuffle state
    setQueue: (state, action) => {
      const newQueue = action.payload;
      state.originalQueue = newQueue;
      if (state.isShuffle && state.currentTrack) {
        const others = newQueue.filter((s) => s.id !== state.currentTrack.id);
        state.queue = [state.currentTrack, ...shuffleArray(others)];
      } else {
        state.queue = newQueue;
      }
    },

    playNext: (state) => {
      if (!state.currentTrack) return;

      if (state.repeatMode === 2) {
        // repeat-one via next button skips to real next (Spotify behaviour)
        const idx = state.queue.findIndex((s) => s.id === state.currentTrack.id);
        const next = state.queue[(idx + 1) % state.queue.length];
        state.history.push(state.currentTrack);
        state.currentTrack = next;
      } else {
        const idx = state.queue.findIndex((s) => s.id === state.currentTrack.id);
        if (idx < state.queue.length - 1) {
          state.history.push(state.currentTrack);
          state.currentTrack = state.queue[idx + 1];
        } else if (state.repeatMode === 1) {
          // repeat-all: wrap to start
          state.history.push(state.currentTrack);
          state.currentTrack = state.queue[0];
        }
        // else: at end of queue with no repeat → do nothing
      }
      state.playStatus = true;
    },

    playPrevious: (state) => {
      if (!state.currentTrack) return;
      if (state.history.length > 0) {
        state.currentTrack = state.history.pop();
      } else {
        const idx = state.queue.findIndex((s) => s.id === state.currentTrack.id);
        if (idx > 0) state.currentTrack = state.queue[idx - 1];
      }
      state.playStatus = true;
    },

    toggleLikeSong: (state, action) => {
      const songId = action.payload;
      const idx = state.likedSongs.indexOf(songId);
      if (idx === -1) state.likedSongs.push(songId);
      else state.likedSongs.splice(idx, 1);
      try {
        localStorage.setItem(
          "spotify_liked_songs",
          JSON.stringify(state.likedSongs)
        );
      } catch {
        // ignore
      }
    },
  },
});

export const {
  setTrack,
  setPlayStatus,
  setVolume,
  toggleShuffle,
  cycleRepeat,
  playNext,
  playPrevious,
  setQueue,
  toggleLikeSong,
} = playerSlice.actions;

export default playerSlice.reducer;