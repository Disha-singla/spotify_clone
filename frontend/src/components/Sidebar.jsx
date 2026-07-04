import { useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { useCreatePlaylist, useUserPlaylists } from "../api/playlistApi";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useSelector((s) => s.auth);
  const currentTrack = useSelector((s) => s.player.currentTrack);

  const { data: playlists = [] } = useUserPlaylists(user?.username);
  const createPlaylist = useCreatePlaylist(user?.username);

  const [isLibraryOpen, setIsLibraryOpen] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");

  const handleCreate = async () => {
    const title = newName.trim();

    if (!title) {
      setError("Name cannot be empty.");
      return;
    }
    if (playlists.some((p) => p.title.toLowerCase() === title.toLowerCase())) {
      setError(`"${title}" already exists.`);
      return;
    }

    try {
      const playlist = await createPlaylist.mutateAsync({ title });
      setNewName("");
      setIsCreating(false);
      setError("");
      navigate(`/playlist/${playlist.id}`);
    } catch (err) {
      setError(err?.response?.data?.error || "Couldn't create playlist. Try again.");
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter") handleCreate();
    if (e.key === "Escape") {
      setIsCreating(false);
      setNewName("");
      setError("");
    }
  };

  const startCreating = () => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    setIsCreating(true);
    setError("");
  };

  return (
    <div
      className={`flex-shrink-0 h-full flex flex-col gap-2 text-white hidden lg:flex transition-all duration-300 ease-in-out
      ${isLibraryOpen ? "w-[280px]" : "w-[72px]"}`}
    >
      {/* ── Logo ── */}
      <div className="bg-[#121212] rounded-lg p-3 flex items-center justify-center">
        <img
          src={assets.logo_icon}
          alt="Spotify"
          className="h-10 w-10 cursor-pointer transition-all duration-200 hover:scale-105 hover:drop-shadow-[0_0_6px_rgba(29,185,84,0.4)]"
        />
      </div>

      {/* ── Library Container ── */}
      <div className="bg-[#121212] rounded-lg flex flex-col flex-1 overflow-hidden">
        {/* Header */}
        <div className="px-3 pt-4 pb-2 flex items-center justify-between">
          <button
            onClick={() => setIsLibraryOpen((v) => !v)}
            className="flex items-center gap-2 text-[#b3b3b3] hover:text-white transition w-full"
          >
            <img
              src={assets.stack_icon}
              className="w-5 opacity-70"
              alt="Library"
            />

            <span
              className={`text-sm font-semibold transition-all duration-200 overflow-hidden whitespace-nowrap
              ${isLibraryOpen ? "opacity-100 ml-2" : "opacity-0 ml-0 w-0"}`}
            >
              Your Library
            </span>
          </button>

          <button
            onClick={startCreating}
            className={`w-8 h-8 rounded-full hover:bg-[#ffffff1a] flex items-center justify-center transition-all duration-200
            ${isLibraryOpen ? "opacity-100 scale-100" : "opacity-0 scale-0 pointer-events-none"}`}
            title="Create playlist"
          >
            <img src={assets.plus_icon} className="w-4 opacity-70" />
          </button>
        </div>

        {/* Create playlist */}
        {isCreating && isLibraryOpen && (
          <div className="px-4 pb-3">
            <input
              autoFocus
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setError("");
              }}
              onKeyDown={handleKey}
              placeholder="Playlist name…"
              className="w-full px-3 py-2 rounded-md bg-[#2a2a2a] text-white text-sm outline-none focus:ring-1 focus:ring-green-500"
            />

            {error && <p className="text-red-400 text-xs mt-1">{error}</p>}

            <div className="flex gap-2 mt-2">
              <button
                onClick={handleCreate}
                disabled={createPlaylist.isPending}
                className="px-3 py-1 bg-green-500 text-black text-xs rounded-full font-semibold hover:bg-green-400 disabled:opacity-50"
              >
                {createPlaylist.isPending ? "Creating…" : "Create"}
              </button>

              <button
                onClick={() => {
                  setIsCreating(false);
                  setNewName("");
                  setError("");
                }}
                className="px-3 py-1 bg-[#333] text-white text-xs rounded-full hover:bg-[#444]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="overflow-y-auto flex-1 px-2 pb-2">
          {!user ? (
            <div className="px-2 py-4 text-center">
              <p className="text-[#a7a7a7] text-sm mb-3">Log in to see your playlists</p>
              <button
                onClick={() => navigate("/login")}
                className="px-4 py-1.5 bg-white text-black text-xs rounded-full font-semibold"
              >
                Log in
              </button>
            </div>
          ) : isLibraryOpen ? (
            <>
              <LibraryItem
                gradient="linear-gradient(135deg,#450af5,#8b5cf6)"
                emoji="♥"
                name="Liked Songs"
                subtitle="Playlist"
                active={location.pathname === "/liked"}
                onClick={() => navigate("/liked")}
              />

              {playlists.map((pl) => (
                <LibraryItem
                  key={pl.id}
                  image={pl.coverUrl}
                  gradient="linear-gradient(135deg,#3a3a3a,#1a1a1a)"
                  emoji="🎵"
                  name={pl.title}
                  subtitle={`Playlist • ${pl._count?.songs ?? 0} song${
                    pl._count?.songs !== 1 ? "s" : ""
                  }`}
                  active={location.pathname === `/playlist/${pl.id}`}
                  onClick={() => navigate(`/playlist/${pl.id}`)}
                />
              ))}
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 mt-2">
              <button
                onClick={() => navigate("/liked")}
                className="w-10 h-10 rounded-md bg-[#2a2a2a] flex items-center justify-center hover:bg-[#3a3a3a]"
                title="Liked Songs"
              >
                ♥
              </button>

              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => navigate(`/playlist/${pl.id}`)}
                  className="w-10 h-10 rounded-md bg-[#2a2a2a] flex items-center justify-center hover:bg-[#3a3a3a]"
                  title={pl.title}
                >
                  🎵
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Now Playing (only in full mode) */}
        {currentTrack && isLibraryOpen && (
          <div className="flex-shrink-0 px-3 py-2 border-t border-[#ffffff1a] flex items-center gap-2">
            <div className="flex gap-0.5 items-end h-4">
              {[3, 5, 2, 4].map((h, i) => (
                <div
                  key={i}
                  className="w-0.5 bg-green-500 rounded-full animate-bounce"
                  style={{
                    height: `${h * 3}px`,
                    animationDelay: `${i * 0.1}s`,
                  }}
                />
              ))}
            </div>

            <p className="text-green-400 text-xs truncate">
              {currentTrack.name}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

/* ───────── Library Item ───────── */

const LibraryItem = ({
  image,
  gradient,
  emoji,
  name,
  subtitle,
  active,
  onClick,
}) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 p-2 rounded-md transition-colors text-left ${
      active ? "bg-[#ffffff1a]" : "hover:bg-[#ffffff0d]"
    }`}
  >
    <div
      className="w-10 h-10 rounded flex items-center justify-center flex-shrink-0"
      style={{ background: gradient }}
    >
      {image ? (
        <img src={image} className="w-full h-full object-cover" />
      ) : (
        <span className="text-lg">{emoji}</span>
      )}
    </div>

    <div className="min-w-0">
      <p
        className={`text-sm font-medium truncate ${
          active ? "text-green-400" : "text-white"
        }`}
      >
        {name}
      </p>
      <p className="text-[#a7a7a7] text-xs truncate">{subtitle}</p>
    </div>
  </button>
);

export default Sidebar;
