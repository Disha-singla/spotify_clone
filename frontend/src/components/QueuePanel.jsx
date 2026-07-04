import { useContext } from "react";
import { useSelector } from "react-redux";
import { PlayerContext } from "../context/PlayerContext";

const QueuePanel = ({ onClose }) => {
  const { currentTrack, queue } = useSelector((s) => s.player);
  const { playWithId } = useContext(PlayerContext);

  const curIdx = currentTrack ? queue.findIndex((s) => s.id === currentTrack.id) : -1;
  const upNext = curIdx >= 0 ? queue.slice(curIdx + 1, curIdx + 10) : queue.slice(0, 10);

  return (
    <div className="w-72 flex-shrink-0 bg-[#121212] rounded-lg overflow-hidden flex flex-col">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between flex-shrink-0 border-b border-[#ffffff1a]">
        <h3 className="text-white font-bold text-base">Queue</h3>
        <button onClick={onClose} className="text-[#a7a7a7] hover:text-white transition-colors text-xl w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#ffffff1a]">✕</button>
      </div>

      <div className="overflow-y-auto flex-1 p-3">
        {/* Now playing */}
        {currentTrack && (
          <section className="mb-4">
            <p className="text-[#a7a7a7] text-xs font-semibold uppercase tracking-wider mb-2 px-1">Now playing</p>
            <div className="flex items-center gap-3 p-2 bg-[#1a1a1a] rounded-md">
              <img src={currentTrack.image} className="w-10 h-10 rounded object-cover flex-shrink-0" alt="" />
              <div className="min-w-0">
                <p className="text-green-400 text-sm font-medium truncate">{currentTrack.name}</p>
                <p className="text-[#a7a7a7] text-xs truncate">{currentTrack.desc}</p>
              </div>
              {/* Equalizer animation */}
              <div className="flex gap-0.5 items-end h-4 ml-auto flex-shrink-0">
                {[3, 5, 2, 4].map((h, i) => (
                  <div key={i} className="w-0.5 bg-green-500 rounded-full animate-bounce" style={{ height: `${h * 3}px`, animationDelay: `${i * 0.1}s` }} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Next up */}
        {upNext.length > 0 && (
          <section>
            <p className="text-[#a7a7a7] text-xs font-semibold uppercase tracking-wider mb-2 px-1">Next up</p>
            {upNext.map((song) => (
              <button
                key={song.id}
                onClick={() => playWithId(song.id)}
                className="w-full flex items-center gap-3 p-2 hover:bg-[#ffffff1a] rounded-md cursor-pointer text-left group transition-colors"
              >
                <img src={song.image} className="w-9 h-9 rounded object-cover flex-shrink-0" alt="" />
                <div className="min-w-0 flex-1">
                  <p className="text-white text-sm truncate">{song.name}</p>
                  <p className="text-[#a7a7a7] text-xs">{song.duration}</p>
                </div>
              </button>
            ))}
          </section>
        )}

        {upNext.length === 0 && !currentTrack && (
          <div className="text-center py-12 text-[#a7a7a7]">
            <p className="text-3xl mb-2">🎵</p>
            <p className="text-sm">No songs queued</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default QueuePanel;

