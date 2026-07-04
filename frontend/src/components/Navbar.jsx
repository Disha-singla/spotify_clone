import { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { assets } from "../assets/assets";
import { PlayerContext } from "../context/PlayerContext";
import { searchAll } from "../services/musicService";
import { useLogout } from "../api/authApi";
import NotificationBell from "./NotificationBell";

const Navbar = () => {
  const navigate = useNavigate();
  const { playWithId } = useContext(PlayerContext);
  const { user, status } = useSelector((s) => s.auth);
  const logout = useLogout();

  // Profile / modal state
  const [showProfile, setShowProfile] = useState(false);
  const [showPremium, setShowPremium] = useState(false);
  const [showInstallApp, setShowInstallApp] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState({
    songs: [],
    albums: [],
  });
  const [showDropdown, setShowDropdown] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);

  const searchRef = useRef(null);
  const profileRef = useRef(null);

  // Load recent searches on mount
  useEffect(() => {
    try {
      const saved =
        JSON.parse(localStorage.getItem("spotify_recent_searches")) || [];
      setRecentSearches(saved);
    } catch {
      setRecentSearches([]);
    }
  }, []);

  // Debounced GET-based search
  useEffect(() => {
    const trimmed = searchQuery.trim();

    if (!trimmed) {
      setSearchResults({ songs: [], albums: [] });
      setShowDropdown(false);
      setLoading(false);
      return;
    }

    setShowRecent(false);
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const data = await searchAll(trimmed);
        setSearchResults(data);
        setShowDropdown(true);
      } catch (err) {
        console.error("Search failed:", err);
        setSearchResults({ songs: [], albums: [] });
        setShowDropdown(true);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close search dropdown / recent on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
        setShowRecent(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const saveRecentSearch = (item, type) => {
    const entry = {
      id: item.id,
      type, // "song" | "album"
      name: item.name,
      desc: type === "song" ? item.desc : "Album",
      image: item.image,
    };

    const updated = [
      entry,
      ...recentSearches.filter(
        (r) => !(r.id === entry.id && r.type === entry.type),
      ),
    ].slice(0, 6);

    setRecentSearches(updated);
    localStorage.setItem("spotify_recent_searches", JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    localStorage.removeItem("spotify_recent_searches");
    setRecentSearches([]);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults({ songs: [], albums: [] });
    setShowDropdown(false);
    setShowRecent(false);
    setLoading(false);
  };

  const handleSongClick = (song) => {
    saveRecentSearch(song, "song");
    playWithId(song.id);
    setShowDropdown(false);
    setShowRecent(false);
    setSearchQuery("");
  };

  const handleAlbumClick = (album) => {
    saveRecentSearch(album, "album");
    navigate(`/album/${album.id}`);
    setShowDropdown(false);
    setShowRecent(false);
    setSearchQuery("");
  };

  const hasResults =
    searchResults.songs.length > 0 || searchResults.albums.length > 0;

  return (
    <>
      <div className="sticky top-0 z-50 bg-[#121212]">
        <div className="w-full flex items-center gap-2 font-semibold min-h-[64px]">
          {/* Back / Forward */}
          <div className=" cursor-pointer flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => navigate(-1)}
              className="cursor-pointer w-8 h-8 bg-black/30 rounded-full flex items-center justify-center hover:bg-[#2a2a2a] transition-colors"
            >
              <img src={assets.arrow_left} className="w-3" alt="Back" />
            </button>

            <button
              onClick={() => navigate(1)}
              className="cursor-pointer  w-8 h-8 bg-black/30 rounded-full flex items-center justify-center hover:bg-[#2a2a2a] transition-colors"
            >
              <img src={assets.arrow_right} className="w-3" alt="Forward" />
            </button>
          </div>

          {/* Home button */}
          <button
            onClick={() => navigate("/")}
            className="cursor-pointer  w-12 h-12 bg-[#1f1f1f] rounded-full flex items-center justify-center hover:bg-[#2a2a2a] transition-colors flex-shrink-0"
            title="Home"
          >
            <img src={assets.home_icon} className="w-5" alt="Home" />
          </button>

          {/* Search bar */}
          <div ref={searchRef} className="relative w-full max-w-[474px]">
            <div className="cursor-pointer  flex items-center gap-3 h-12 w-full rounded-full bg-[#242424] hover:bg-[#2a2a2a] px-4 transition-colors border border-transparent focus-within:border-[#535353]">
              <button
                type="button"
                onClick={() => {
                  if (searchQuery.trim()) {
                    setShowDropdown(true);
                    setShowRecent(false);
                  } else {
                    setShowRecent(true);
                    setShowDropdown(false);
                  }
                }}
                className="cursor-pointer  flex-shrink-0"
              >
                <img
                  src={assets.search_icon}
                  className="cursor-pointer  w-6 opacity-90"
                  alt="Search"
                />
              </button>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (searchQuery.trim()) {
                    setShowDropdown(true);
                    setShowRecent(false);
                  } else {
                    setShowRecent(true);
                    setShowDropdown(false);
                  }
                }}
                placeholder="What do you want to play?"
                className="cursor-pointer  flex-1 bg-transparent outline-none text-white text-base placeholder-[#a7a7a7]"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="text-[#b3b3b3] hover:text-white text-2xl leading-none"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Search results dropdown */}
            {showDropdown && searchQuery.trim() && (
              <div className="absolute top-14 left-0 right-0 bg-[#242424] rounded-xl shadow-2xl border border-white/10 z-50 overflow-hidden">
                {loading ? (
                  <div className="px-4 py-4 text-sm text-[#a7a7a7]">
                    Searching...
                  </div>
                ) : hasResults ? (
                  <>
                    {/* Songs */}
                    {searchResults.songs.length > 0 && (
                      <div className="py-2">
                        <p className="text-[#a7a7a7] text-xs font-semibold px-4 py-2 uppercase tracking-wider">
                          Songs
                        </p>

                        {searchResults.songs.map((song) => (
                          <button
                            key={song.id}
                            onClick={() => handleSongClick(song)}
                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#ffffff12] text-left transition"
                          >
                            <img
                              src={song.image}
                              className="w-10 h-10 rounded object-cover flex-shrink-0"
                              alt={song.name}
                            />

                            <div className="min-w-0 flex-1">
                              <p className="text-white text-sm truncate">
                                {song.name}
                              </p>
                              <p className="text-[#a7a7a7] text-xs truncate">
                                {song.desc}
                              </p>
                            </div>

                            <p className="text-[#a7a7a7] text-xs flex-shrink-0">
                              {song.duration}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Albums */}
                    {searchResults.albums.length > 0 && (
                      <div className="py-2 border-t border-white/10">
                        <p className="text-[#a7a7a7] text-xs font-semibold px-4 py-2 uppercase tracking-wider">
                          Albums
                        </p>

                        {searchResults.albums.map((album) => (
                          <button
                            key={album.id}
                            onClick={() => handleAlbumClick(album)}
                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#ffffff12] text-left transition"
                          >
                            <img
                              src={album.image}
                              className="w-10 h-10 rounded object-cover flex-shrink-0"
                              alt={album.name}
                            />

                            <div className="min-w-0">
                              <p className="text-white text-sm truncate">
                                {album.name}
                              </p>
                              <p className="text-[#a7a7a7] text-xs">Album</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="px-4 py-4 text-sm text-[#a7a7a7]">
                    No results found for{" "}
                    <span className="text-white">"{searchQuery}"</span>
                  </div>
                )}
              </div>
            )}

            {/* Recent searches dropdown */}
            {showRecent && !searchQuery.trim() && (
              <div className="absolute top-14 left-0 right-0 bg-[#242424] rounded-xl shadow-2xl border border-white/10 z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                  <p className="text-white text-sm font-semibold">
                    Recent searches
                  </p>

                  {recentSearches.length > 0 && (
                    <button
                      onClick={clearRecentSearches}
                      className="cursor-pointer text-xs text-[#b3b3b3] hover:text-white"
                    >
                      Clear history
                    </button>
                  )}
                </div>

                {recentSearches.length > 0 ? (
                  <div className="py-2">
                    {recentSearches.map((item, index) => (
                      <button
                        key={`${item.type}-${item.id}-${index}`}
                        onClick={() => {
                          if (item.type === "song") {
                            playWithId(item.id);
                          } else {
                            navigate(`/album/${item.id}`);
                          }
                          setShowRecent(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#ffffff12] text-left transition"
                      >
                        <img
                          src={item.image}
                          className="w-10 h-10 rounded object-cover flex-shrink-0"
                          alt={item.name}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="text-white text-sm truncate">
                            {item.name}
                          </p>
                          <p className="text-[#a7a7a7] text-xs truncate">
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-4 text-sm text-[#a7a7a7]">
                    No recent searches
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Spacer */}
          <div className="flex-1 min-w-[24px]" />

          {/* Right buttons */}
          <div className="flex items-center gap-2 flex-shrink-0 ml-2">
            <button
              onClick={() => setShowPremium(true)}
              className="hidden cursor-pointer  md:flex items-center justify-center bg-white text-black text-[15px] px-8 h-12 rounded-full font-bold hover:scale-[1.03] transition-transform"
            >
              Explore Premium
            </button>

            <button
              onClick={() => setShowInstallApp(true)}
              className="bg-[#121212] cursor-pointer  text-white text-[15px] px-6 h-12 rounded-full hover:scale-[1.03] transition-transform font-semibold"
            >
              Install App
            </button>

            {/* Notifications */}
            {status === "authenticated" && user && <NotificationBell />}

            {/* Avatar dropdown / auth buttons */}
            {status === "authenticated" && user ? (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setShowProfile((prev) => !prev)}
                  className="w-12 h-12 cursor-pointer rounded-full bg-[#8a2be2] flex items-center justify-center text-white text-base font-bold hover:scale-[1.03] transition-transform overflow-hidden"
                  title={user.displayName}
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.displayName} className="w-full h-full object-cover" />
                  ) : (
                    user.displayName?.[0]?.toUpperCase() || "?"
                  )}
                </button>

                {showProfile && (
                  <div className="absolute right-0 top-12 w-48 bg-[#282828] rounded-lg shadow-2xl z-50 py-1 overflow-hidden">
                    <button
                      className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-[#ffffff1a] flex items-center gap-3"
                      onClick={() => {
                        setShowProfile(false);
                        navigate(`/profile/${user.username}`);
                      }}
                    >
                      <span>🎵</span>
                      <span>Profile</span>
                    </button>

                    {user.role === "ADMIN" && (
                      <button
                        className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-[#ffffff1a] flex items-center gap-3"
                        onClick={() => {
                          setShowProfile(false);
                          navigate("/admin");
                        }}
                      >
                        <span>🛠️</span>
                        <span>Admin</span>
                      </button>
                    )}

                    <hr className="border-[#ffffff1a] my-1" />

                    <button
                      className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-[#ffffff1a]"
                      onClick={() => {
                        setShowProfile(false);
                        logout.mutate();
                        navigate("/");
                      }}
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate("/login")}
                  className="text-white text-[15px] px-6 h-12 rounded-full hover:scale-[1.03] transition-transform font-semibold"
                >
                  Log in
                </button>
                <button
                  onClick={() => navigate("/signup")}
                  className="bg-white text-black text-[15px] px-6 h-12 rounded-full hover:scale-[1.03] transition-transform font-bold"
                >
                  Sign up
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Premium Modal */}
        {showPremium && (
          <div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50"
            onClick={() => setShowPremium(false)}
          >
            <div
              className="bg-[#282828] rounded-2xl p-8 max-w-sm w-full mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-white text-2xl font-bold mb-2">
                Try Premium free for 1 month
              </h2>
              <p className="text-[#a7a7a7] mb-6">
                Ad-free music, offline listening, unlimited skips.
              </p>

              <button className="w-full py-3 bg-green-500 text-black font-bold rounded-full hover:scale-105 transition-transform">
                Get Premium
              </button>

              <button
                onClick={() => setShowPremium(false)}
                className="w-full py-2 text-[#a7a7a7] text-sm mt-3 hover:text-white"
              >
                Not now
              </button>
            </div>
          </div>
        )}

        {/* Install App Modal */}
        {showInstallApp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
            <div className="w-full max-w-md rounded-2xl bg-[#121212] p-6 text-white shadow-2xl border border-white/10 relative">
              <button
                onClick={() => setShowInstallApp(false)}
                className="absolute right-4 top-4 text-white/70 hover:text-white text-xl"
              >
                ✕
              </button>

              <div className="mb-4">
                <h2 className="text-2xl font-bold mb-2">Install Spotify App</h2>
                <p className="text-sm text-gray-400">
                  Take your music anywhere with the Spotify desktop app.
                </p>
              </div>

              <div className="space-y-3 mb-6">
                <div className="rounded-xl bg-[#1a1a1a] p-4 border border-white/10">
                  <h3 className="font-semibold mb-1">Why install the app?</h3>
                  <ul className="text-sm text-gray-400 space-y-1 list-disc list-inside">
                    <li>Faster access to your music</li>
                    <li>Better playback experience</li>
                    <li>Easy desktop controls</li>
                    <li>Enjoy a more app-like Spotify feel</li>
                  </ul>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button className="bg-[#1ed760] hover:bg-[#1fdf64] text-black font-semibold px-5 py-2 rounded-full transition">
                  Download App
                </button>

                <button
                  onClick={() => setShowInstallApp(false)}
                  className="border border-white/20 hover:border-white/40 px-5 py-2 rounded-full text-sm transition"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Navbar;
