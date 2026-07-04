import { useContext, useState } from "react";
import Display from "./components/Display";
import MobileNav from "./components/MobileNav";
import NowPlayingPanel from "./components/NowPlayingPanel";
import Player from "./components/Player";
import QueuePanel from "./components/QueuePanel";
import Sidebar from "./components/Sidebar";
import { PlayerContext } from "./context/PlayerContext";

const App = () => {
  const { audioRef } = useContext(PlayerContext);
  const [showQueue, setShowQueue] = useState(false);
  const [showNowPlaying, setShowNowPlaying] = useState(false);
  const [showDevices, setShowDevices] = useState(false);

  return (
    <div className="h-screen bg-black flex flex-col select-none overflow-hidden">
      {/* Main area */}
      <div className="flex flex-1 overflow-hidden gap-2 p-2 min-h-0">
        {/* Sidebar: hidden on mobile */}
        <Sidebar />

        {/* Main content */}
        <Display />

        {/* Queue / NowPlaying panels — overlay on mobile, side panel on desktop */}
        {showQueue && (
          <div className="fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto flex justify-end lg:block">
            {/* Mobile backdrop */}
            <div
              className="absolute inset-0 bg-black/60 lg:hidden"
              onClick={() => setShowQueue(false)}
            />
            <div className="relative z-10 h-full lg:h-auto">
              <QueuePanel onClose={() => setShowQueue(false)} />
            </div>
          </div>
        )}

        {showNowPlaying && (
          <div className="fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto flex justify-end lg:block">
            <div
              className="absolute inset-0 bg-black/60 lg:hidden"
              onClick={() => setShowNowPlaying(false)}
            />
            <div className="relative z-10 h-full lg:h-auto">
              <NowPlayingPanel onClose={() => setShowNowPlaying(false)} />
            </div>
          </div>
        )}
      </div>

      {/* Device picker overlay */}
      {showDevices && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowDevices(false)}
        >
          <div
            className="absolute bottom-24 right-4 lg:right-6 w-72 bg-[#282828] rounded-lg p-5 shadow-2xl z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-white font-bold text-base mb-1">
              Connect to a device
            </h3>
            <p className="text-[#a7a7a7] text-xs mb-5">
              Play Spotify on your speakers, TV, and more.
            </p>
            <div className="flex items-center gap-3 p-3 rounded bg-[#1a3a1a] mb-2">
              <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="#1db954"
                  className="w-5 h-5"
                >
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
                </svg>
              </div>
              <div>
                <p className="text-green-400 text-sm font-semibold">
                  This Browser
                </p>
                <p className="text-[#a7a7a7] text-xs">Currently playing</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Player bar — full on desktop, compact on mobile */}
      <div className="flex-shrink-0 px-2 pb-2 hidden sm:block">
        <Player
          onQueueClick={() => {
            setShowQueue((v) => !v);
            setShowNowPlaying(false);
          }}
          onNowPlayingClick={() => {
            setShowNowPlaying((v) => !v);
            setShowQueue(false);
          }}
          onDevicesClick={() => setShowDevices((v) => !v)}
          showQueue={showQueue}
          showNowPlaying={showNowPlaying}
        />
      </div>

      {/* Mobile bottom bar */}
      <div className="flex-shrink-0 sm:hidden">
        <MobileNav
          onQueueClick={() => {
            setShowQueue((v) => !v);
            setShowNowPlaying(false);
          }}
          showQueue={showQueue}
        />
      </div>

      <audio ref={audioRef} preload="auto" />
    </div>
  );
};

export default App;
