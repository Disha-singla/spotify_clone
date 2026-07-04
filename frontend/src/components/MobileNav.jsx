import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { PlayerContext } from "../context/PlayerContext";

/**
 * Mobile-only bottom bar:
 *  - Mini now-playing strip (tap to see queue)
 *  - Play / Pause
 *  - Home / Search / Library nav
 */
const MobileNav = ({ onQueueClick, showQueue }) => {
  const navigate = useNavigate();
  const { track, playStatus, play, pause } = useContext(PlayerContext);

  return (
    <div className="bg-[#0d0d0d] border-t border-[#282828] safe-area-inset-bottom">
      {/* Mini player strip */}
      {track && (
        <div
          className="flex items-center gap-3 px-3 py-2 bg-[#1a1a1a] mx-2 mt-2 rounded-xl cursor-pointer"
          onClick={onQueueClick}
        >
          <img
            src={track.image}
            alt={track.name}
            className="w-10 h-10 rounded object-cover flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">
              {track.name}
            </p>
            <p className="text-[#a7a7a7] text-xs truncate">{track.desc}</p>
          </div>
          {/* Play/Pause */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              playStatus ? pause() : play();
            }}
            className="w-9 h-9 flex-shrink-0 bg-white rounded-full flex items-center justify-center"
          >
            {playStatus ? (
              // Pause icon
              <svg viewBox="0 0 24 24" fill="black" className="w-4 h-4">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            ) : (
              // Play icon
              <svg viewBox="0 0 24 24" fill="black" className="w-4 h-4">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
        </div>
      )}

      {/* Bottom nav tabs */}
      <div className="flex items-center justify-around px-4 py-3">
        <NavTab
          label="Home"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
            </svg>
          }
          onClick={() => navigate("/")}
        />
        <NavTab
          label="Search"
          icon={
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-6 h-6"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          }
          onClick={() => navigate("/search")}
        />
        <NavTab
          label="Library"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z" />
            </svg>
          }
          onClick={() => navigate("/liked")}
        />
      </div>
    </div>
  );
};

const NavTab = ({ label, icon, onClick }) => (
  <button
    onClick={onClick}
    className="flex flex-col items-center gap-1 text-[#a7a7a7] hover:text-white transition-colors min-w-[56px]"
  >
    {icon}
    <span className="text-[10px] font-medium">{label}</span>
  </button>
);

export default MobileNav;
