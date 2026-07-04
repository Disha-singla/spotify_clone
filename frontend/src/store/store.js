import { configureStore } from "@reduxjs/toolkit";
import playerReducer from "./playerSlice";
import authReducer from "./authSlice";

export const store = configureStore({
  reducer: {
    player: playerReducer,
    auth: authReducer,
  },
});

// Debounced localStorage persistence — writes at most every 500ms
let saveTimer = null;
store.subscribe(() => {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const s = store.getState().player;
      localStorage.setItem(
        "spotify_player_state",
        JSON.stringify({
          currentTrack: s.currentTrack,
          playStatus: false,
          volume: s.volume,
          isShuffle: s.isShuffle,
          repeatMode: s.repeatMode,
          queue: s.queue,
          history: s.history,
          likedSongs: s.likedSongs,
        }),
      );
    } catch {}
  }, 500);
});
