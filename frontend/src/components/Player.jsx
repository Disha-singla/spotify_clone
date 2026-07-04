import { useContext, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { assets } from "../assets/assets";
import { PlayerContext } from "../context/PlayerContext";
import {
  cycleRepeat,
  setVolume,
  toggleLikeSong,
  toggleShuffle,
} from "../store/playerSlice";
import { useLikeSong, useLikedSongs, useUnlikeSong } from "../api/libraryApi";

// repeatMode labels
const REPEAT_STATES = [
  { label: "No repeat", dot: false, green: false }, // 0
  { label: "Repeat all", dot: false, green: true }, // 1
  { label: "Repeat one", dot: true, green: true }, // 2
];

const Player = ({
  onQueueClick,
  onNowPlayingClick,
  onDevicesClick,
  showQueue,
  showNowPlaying,
}) => {
  const {
    track,
    seekBar,
    seekBg,
    playStatus,
    play,
    pause,
    seekSong,
    time,
    previous,
    next,
  } = useContext(PlayerContext);

  const dispatch = useDispatch();
  const { isShuffle, repeatMode, volume, likedSongs } = useSelector(
    (s) => s.player,
  );
  const { user } = useSelector((s) => s.auth);

  const isDbTrack = track?.source === "db";
  const { data: dbLikedSongs = [] } = useLikedSongs(!!user && isDbTrack);
  const likeSong = useLikeSong();
  const unlikeSong = useUnlikeSong();

  const [prevVol, setPrevVol] = useState(volume);
  const isMuted = volume === 0;
  const isLiked = !track
    ? false
    : isDbTrack
      ? dbLikedSongs.some((s) => s.id === track.id)
      : likedSongs.includes(track.id);

  const handleToggleLike = () => {
    if (!track) return;
    if (isDbTrack) {
      if (!user) return; // heart is only interactive for signed-in users on real tracks
      isLiked ? unlikeSong.mutate(track.id) : likeSong.mutate(track.id);
    } else {
      dispatch(toggleLikeSong(track.id));
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      dispatch(setVolume(prevVol || 0.5));
    } else {
      setPrevVol(volume);
      dispatch(setVolume(0));
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement)
      document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  };

  const repeat = REPEAT_STATES[repeatMode];

  // ── Empty state ───────────────────────────────────────
  if (!track) {
    return (
      <div className="h-[72px] bg-[#181818] border border-[#282828] rounded-lg flex items-center justify-center text-[#a7a7a7] text-sm">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="w-5 h-5 mr-2 opacity-40"
        >
          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
        </svg>
        Select a song to start playing
      </div>
    );
  }

  return (
    <div className="h-[72px] bg-[#181818] border border-[#282828] rounded-lg flex items-center justify-between text-white px-4 overflow-hidden">
      {/* ── Left: track info ─────────────────────────────── */}
      <div className="flex items-center gap-3 w-[28%] min-w-0">
        <img
          src={track.image}
          alt={track.name}
          className="w-14 h-14 rounded object-cover flex-shrink-0 cursor-pointer"
          onClick={onNowPlayingClick}
          title="Now playing view"
        />
        <div className="min-w-0 hidden md:block">
          <p className="text-sm font-medium hover:underline cursor-pointer truncate">
            {track.name}
          </p>
          <p className="text-xs text-[#a7a7a7] truncate">{track.desc}</p>
        </div>
        {/* Like */}
        <button
          onClick={handleToggleLike}
          className={`cursor-pointer flex-shrink-0 ml-1 text-lg transition-colors ${
            isLiked ? "text-green-500" : "text-[#a7a7a7] hover:text-white"
          }`}
          title={isLiked ? "Remove from Liked Songs" : "Save to Liked Songs"}
        >
          {isLiked ? "♥" : "♡"}
        </button>
      </div>

      {/* ── Center: controls + seek ───────────────────────── */}
      <div className="flex flex-col items-center gap-1 flex-1 max-w-[44%]">
        {/* Control row */}
        <div className="flex items-center gap-4 md:gap-5">
          {/* Shuffle */}
          <button
            onClick={() => dispatch(toggleShuffle())}
            className={`relative cursor-pointer transition-colors ${
              isShuffle ? "text-green-500" : "text-[#a7a7a7] hover:text-white"
            }`}
            title={isShuffle ? "Shuffle: On" : "Shuffle: Off"}
          >
            <img
              src={assets.shuffle_icon}
              className="w-4"
              style={
                isShuffle
                  ? {
                      filter:
                        "invert(55%) sepia(80%) saturate(400%) hue-rotate(90deg)",
                    }
                  : { opacity: 0.6 }
              }
              alt="Shuffle"
            />
            {isShuffle && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-green-500" />
            )}
          </button>

          {/* Previous */}
          <button
            onClick={previous}
            className="text-[#a7a7a7] cursor-pointer hover:text-white transition-colors"
            title="Previous"
          >
            <img src={assets.prev_icon} className="w-4" alt="Previous" />
          </button>

          {/* Play / Pause */}
          {playStatus ? (
            <button
              onClick={pause}
              className="w-9 h-9 cursor-pointer bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-md"
            >
              <img src={assets.pause_icon} className="w-4 invert" alt="Pause" />
            </button>
          ) : (
            <button
              onClick={play}
              className="w-9 h-9 cursor-pointer bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-md"
            >
              <img src={assets.play_icon} className="w-4 invert" alt="Play" />
            </button>
          )}

          {/* Next */}
          <button
            onClick={next}
            className="text-[#a7a7a7] cursor-pointer hover:text-white transition-colors"
            title="Next"
          >
            <img src={assets.next_icon} className="w-4" alt="Next" />
          </button>

          {/* Repeat */}
          <button
            onClick={() => dispatch(cycleRepeat())}
            className={`relative cursor-pointer transition-colors ${
              repeat.green
                ? "text-green-500"
                : "text-[#a7a7a7] hover:text-white"
            }`}
            title={repeat.label}
          >
            {repeatMode === 2 ? (
              <span className="relative">
                <img
                  src={assets.loop_icon}
                  className="w-4"
                  style={{
                    filter:
                      "invert(55%) sepia(80%) saturate(400%) hue-rotate(90deg)",
                  }}
                  alt="Repeat one"
                />
                <span className="absolute -top-1 -right-2 text-[9px] font-bold text-green-400 leading-none">
                  1
                </span>
              </span>
            ) : (
              <img
                src={assets.loop_icon}
                className="w-4"
                style={
                  repeat.green
                    ? {
                        filter:
                          "invert(55%) sepia(80%) saturate(400%) hue-rotate(90deg)",
                      }
                    : { opacity: 0.6 }
                }
                alt="Repeat"
              />
            )}
            {repeat.dot && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-green-500" />
            )}
          </button>
        </div>

        {/* Seek row */}
        <div className="flex items-center gap-2 w-full">
          <p className="text-xs text-[#a7a7a7] w-8 text-right flex-shrink-0 tabular-nums">
            {time.currentTime.minute}:
            {String(time.currentTime.second).padStart(2, "0")}
          </p>
          <div
            ref={seekBg}
            onClick={seekSong}
            className="flex-1 h-1 bg-[#4d4d4d] rounded-full cursor-pointer group"
          >
            <div
              ref={seekBar}
              className="h-1 bg-white group-hover:bg-green-500 rounded-full transition-colors w-0"
            />
          </div>
          <p className="text-xs text-[#a7a7a7] w-8 flex-shrink-0 tabular-nums">
            {time.totalTime.minute}:
            {String(time.totalTime.second).padStart(2, "0")}
          </p>
        </div>
      </div>

      {/* ── Right: utility controls ───────────────────────── */}
      <div className="hidden lg:flex items-center gap-3 w-[28%] justify-end">
        {/* Now Playing view */}
        <button
          onClick={onNowPlayingClick}
          className={`cursor-pointer transition-colors ${
            showNowPlaying
              ? "text-green-500"
              : "text-[#a7a7a7] hover:text-white"
          }`}
          title="Now Playing view"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-4 h-4"
          >
            <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
          </svg>
        </button>

        {/* Lyrics (mic) — DISABLED, non-functional */}
        <button
          title="Lyrics not available"
          disabled
          className="text-[#a7a7a7] opacity-40 cursor-not-allowed"
          aria-disabled="true"
        >
          <img src={assets.mic_icon} className="w-4" alt="Lyrics" />
        </button>

        {/* Queue */}
        <button
          onClick={onQueueClick}
          className={`cursor-pointer transition-colors ${
            showQueue ? "text-green-500" : "text-[#a7a7a7] hover:text-white"
          }`}
          title="Queue"
        >
          <img
            src={assets.queue_icon}
            className="w-4"
            style={
              showQueue
                ? {
                    filter:
                      "invert(55%) sepia(80%) saturate(400%) hue-rotate(90deg)",
                  }
                : { opacity: 0.6 }
            }
            alt="Queue"
          />
        </button>

        {/* Connect device */}
        <button
          onClick={onDevicesClick}
          className="cursor-pointer text-[#a7a7a7] hover:text-white transition-colors"
          title="Connect to a device"
        >
          <img
            src={assets.speaker_icon}
            className="w-4 opacity-60 hover:opacity-100"
            alt="Devices"
          />
        </button>

        {/* Volume */}
        <button
          onClick={toggleMute}
          className="cursor-pointer text-[#a7a7a7] hover:text-white transition-colors"
          title={isMuted ? "Unmute" : "Mute"}
        >
          <img
            src={isMuted ? assets.mute_icon : assets.volume_icon}
            className="w-4 opacity-70 hover:opacity-100"
            alt="Volume"
          />
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => dispatch(setVolume(Number(e.target.value)))}
          className="w-20 h-1 accent-green-500 cursor-pointer"
        />

        {/* Fullscreen */}
        <button
          onClick={toggleFullscreen}
          className="cursor-pointer text-[#a7a7a7] hover:text-white transition-colors"
          title="Fullscreen"
        >
          <img
            src={assets.zoom_icon}
            className="w-4 opacity-60 hover:opacity-100"
            alt="Fullscreen"
          />
        </button>
      </div>
    </div>
  );
};

export default Player;
