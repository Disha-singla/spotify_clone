import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import { songsData } from "../assets/assets";
import { apiClient } from "../lib/apiClient";
import {
  cycleRepeat,
  playNext,
  playPrevious,
  setPlayStatus,
  setQueue,
  setTrack,
  setVolume,
} from "../store/playerSlice";

export const PlayerContext = createContext();

const PlayerContextProvider = ({ children }) => {
  const audioRef = useRef();
  const seekBg = useRef();
  const seekBar = useRef();

  const initialRestoreDone = useRef(false);

  const dispatch = useDispatch();
  const { currentTrack, playStatus, volume, repeatMode } = useSelector(
    (s) => s.player
  );

  const [time, setTime] = useState({
    currentTime: { second: 0, minute: 0 },
    totalTime: { second: 0, minute: 0 },
  });

  // ── Volume sync ────────────────────────────────────────
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, []); // eslint-disable-line

  // ── Load track ─────────────────────────────────────────
  useEffect(() => {
    if (!audioRef.current || !currentTrack) return;

    const audio = audioRef.current;
    audio.src = currentTrack.file;
    audio.currentTime = 0;
    if (seekBar.current) seekBar.current.style.width = "0%";

    const key = `spp_${currentTrack.id}`;
    const saved = Number(localStorage.getItem(key));

    audio.onloadedmetadata = () => {
      if (!initialRestoreDone.current && saved > 0 && saved < audio.duration) {
        audio.currentTime = saved;
        if (seekBar.current && audio.duration) {
          seekBar.current.style.width = `${(saved / audio.duration) * 100}%`;
        }
      }
      initialRestoreDone.current = true;

      setTime({
        currentTime: {
          second: Math.floor(audio.currentTime % 60),
          minute: Math.floor(audio.currentTime / 60),
        },
        totalTime: {
          second: Math.floor(audio.duration % 60),
          minute: Math.floor(audio.duration / 60),
        },
      });
    };
  }, [currentTrack]);

  // ── Save position while playing ────────────────────────
  useEffect(() => {
    if (!currentTrack || !playStatus) return;
    const id = setInterval(() => {
      if (audioRef.current) {
        localStorage.setItem(
          `spp_${currentTrack.id}`,
          audioRef.current.currentTime
        );
      }
    }, 1000);
    return () => clearInterval(id);
  }, [currentTrack, playStatus]);

  // ── onended handler ────────────────────────────────────
  const handleEnded = useCallback(() => {
    if (!audioRef.current) return;
    if (repeatMode === 2) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
      return;
    }
    dispatch(playNext());
    setTimeout(() => {
      audioRef.current?.play();
      dispatch(setPlayStatus(true));
    }, 50);
  }, [repeatMode, dispatch]);

  // ── ontimeupdate ───────────────────────────────────────
  useEffect(() => {
    if (!audioRef.current) return;
    let lastT = 0;

    audioRef.current.ontimeupdate = () => {
      const audio = audioRef.current;
      if (!audio?.duration) return;

      if (seekBar.current) {
        seekBar.current.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
      }

      const now = Date.now();
      if (now - lastT < 900) return;
      lastT = now;

      setTime({
        currentTime: {
          second: Math.floor(audio.currentTime % 60),
          minute: Math.floor(audio.currentTime / 60),
        },
        totalTime: {
          second: Math.floor(audio.duration % 60),
          minute: Math.floor(audio.duration / 60),
        },
      });
    };

    audioRef.current.onended = handleEnded;
  }, [handleEnded]);

  // ── Playback controls ──────────────────────────────────
  const play = useCallback(() => {
    if (!audioRef.current || !currentTrack) return;
    audioRef.current.play();
    dispatch(setPlayStatus(true));
  }, [currentTrack, dispatch]);

  const pause = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    dispatch(setPlayStatus(false));
  }, [dispatch]);

  // FIX: playWithId now sets queue context from all songs
  const playWithId = useCallback(
    (id, contextQueue) => {
      const song = songsData.find((s) => s.id === id);
      if (!song) return;

      // If a specific context queue is provided (e.g. from album/playlist), use it
      if (contextQueue && contextQueue.length > 0) {
        dispatch(setQueue(contextQueue));
      } else {
        // Default: use full songs list as context
        dispatch(setQueue(songsData));
      }

      dispatch(setTrack(song));

      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play();
          dispatch(setPlayStatus(true));
        }
      }, 50);
    },
    [dispatch]
  );

  // Plays an explicit track object (used for backend-sourced songs, e.g. from
  // a real playlist, which aren't present in the local songsData catalog that
  // playWithId looks up against).
  const playTrack = useCallback(
    (track, contextQueue) => {
      if (!track) return;
      dispatch(setQueue(contextQueue && contextQueue.length > 0 ? contextQueue : [track]));
      dispatch(setTrack(track));

      if (track.source === "db") {
        apiClient.post("/library/history", { songId: track.id }).catch(() => {
          // Not authenticated or transient error — playback should never be
          // blocked by history logging, so this is intentionally swallowed.
        });
      }

      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play();
          dispatch(setPlayStatus(true));
        }
      }, 50);
    },
    [dispatch]
  );

  const previous = useCallback(() => {
    if (!currentTrack) return;
    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }
    dispatch(playPrevious());
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
        dispatch(setPlayStatus(true));
      }
    }, 50);
  }, [currentTrack, dispatch]);

  const next = useCallback(() => {
    if (!currentTrack) return;
    dispatch(playNext());
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
        dispatch(setPlayStatus(true));
      }
    }, 50);
  }, [currentTrack, dispatch]);

  const seekSong = useCallback((e) => {
    if (!audioRef.current?.duration || !seekBg.current) return;
    const newTime =
      (e.nativeEvent.offsetX / seekBg.current.offsetWidth) *
      audioRef.current.duration;
    audioRef.current.currentTime = newTime;
  }, []);

  const ctx = useMemo(
    () => ({
      audioRef,
      seekBar,
      seekBg,
      track: currentTrack,
      playStatus,
      time,
      play,
      pause,
      playWithId,
      next,
      playTrack,
      previous,
      seekSong,
      cycleRepeat: () => dispatch(cycleRepeat()),
      setVolume: (v) => dispatch(setVolume(v)),
      volume,
      repeatMode,
    }),
    [
      currentTrack,
      playStatus,
      time,
      play,
      pause,
      playWithId,
      next,
      playTrack,
      previous,
      seekSong,
      dispatch,
      volume,
      repeatMode,
    ]
  );

  return (
    <PlayerContext.Provider value={ctx}>{children}</PlayerContext.Provider>
  );
};

export default PlayerContextProvider;