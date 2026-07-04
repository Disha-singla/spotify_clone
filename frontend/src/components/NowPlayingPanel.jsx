import { useContext } from "react";
import { useSelector, useDispatch } from "react-redux";
import { PlayerContext } from "../context/PlayerContext";
import { toggleLikeSong } from "../store/playerSlice";
import { useLikeSong, useLikedSongs, useUnlikeSong } from "../api/libraryApi";
import { assets } from "../assets/assets";

const NowPlayingPanel = ({ onClose }) => {
  const { track, playStatus, time } = useContext(PlayerContext);
  const dispatch = useDispatch();
  const { likedSongs, queue, currentTrack } = useSelector((s) => s.player);
  const { user } = useSelector((s) => s.auth);

  const isDbTrack = track?.source === "db";
  const { data: dbLikedSongs = [] } = useLikedSongs(!!user && isDbTrack);
  const likeSong = useLikeSong();
  const unlikeSong = useUnlikeSong();

  const isLiked = !track
    ? false
    : isDbTrack
      ? dbLikedSongs.some((s) => s.id === track.id)
      : likedSongs.includes(track.id);

  const handleToggleLike = () => {
    if (!track) return;
    if (isDbTrack) {
      if (!user) return;
      isLiked ? unlikeSong.mutate(track.id) : likeSong.mutate(track.id);
    } else {
      dispatch(toggleLikeSong(track.id));
    }
  };

  const curIdx  = currentTrack ? queue.findIndex((s) => s.id === currentTrack.id) : -1;
  const nextSong = curIdx >= 0 ? queue[curIdx + 1] : null;

  return (
    <div className="w-72 flex-shrink-0 bg-[#121212] rounded-lg overflow-hidden flex flex-col">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between flex-shrink-0 border-b border-[#ffffff1a]">
        <h3 className="text-white font-bold text-base">Now Playing</h3>
        <button onClick={onClose} className="text-[#a7a7a7] hover:text-white transition-colors text-xl w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#ffffff1a]">✕</button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {!track ? (
          <div className="text-center py-12 text-[#a7a7a7]">
            <p className="text-4xl mb-3">🎵</p>
            <p className="text-sm">Nothing playing yet</p>
          </div>
        ) : (
          <>
            {/* Album art */}
            <img
              src={track.image}
              alt={track.name}
              className="w-full aspect-square object-cover rounded-lg shadow-2xl mb-5"
            />

            {/* Info */}
            <div className="flex items-start justify-between mb-4">
              <div className="min-w-0">
                <p className="text-white font-bold text-lg truncate">{track.name}</p>
                <p className="text-[#a7a7a7] text-sm truncate">{track.desc}</p>
              </div>
              <button
                onClick={handleToggleLike}
                className={`text-2xl ml-3 flex-shrink-0 transition-colors ${isLiked ? "text-green-500" : "text-[#a7a7a7] hover:text-white"}`}
              >
                {isLiked ? "♥" : "♡"}
              </button>
            </div>

            {/* Progress bar (read-only mirror) */}
            <div className="mb-4">
              <div className="h-1 bg-[#4d4d4d] rounded-full overflow-hidden mb-1">
                <div
                  className={`h-full bg-white rounded-full transition-all ${playStatus ? "" : "opacity-70"}`}
                  style={{
                    width: `${
                      time.totalTime.minute * 60 + time.totalTime.second > 0
                        ? ((time.currentTime.minute * 60 + time.currentTime.second) /
                           (time.totalTime.minute  * 60 + time.totalTime.second)) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-[#a7a7a7] text-xs">
                <span>{time.currentTime.minute}:{String(time.currentTime.second).padStart(2,"0")}</span>
                <span>{time.totalTime.minute}:{String(time.totalTime.second).padStart(2,"0")}</span>
              </div>
            </div>

            {/* Next in queue */}
            {nextSong && (
              <div className="border-t border-[#ffffff1a] pt-4">
                <p className="text-[#a7a7a7] text-xs font-semibold uppercase tracking-wider mb-3">Next in queue</p>
                <div className="flex items-center gap-3">
                  <img src={nextSong.image} className="w-10 h-10 rounded object-cover flex-shrink-0" alt="" />
                  <div className="min-w-0">
                    <p className="text-white text-sm font-medium truncate">{nextSong.name}</p>
                    <p className="text-[#a7a7a7] text-xs">{nextSong.duration}</p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default NowPlayingPanel;