import { useQuery } from "@tanstack/react-query";
import { useContext, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { categoriesData } from "../assets/assets";
import { PlayerContext } from "../context/PlayerContext";
import { fetchAlbums, fetchSongs } from "../services/musicService";
import { useHistory } from "../api/libraryApi";
import { useForYou } from "../api/recommendationApi";
import { songToTrack } from "../utils/songAdapter";
import AlbumItem from "./AlbumItem";
import Navbar from "./Navbar";
import SongItem from "./SongItem";

const DisplayHome = () => {
  const navigate = useNavigate();
  const { playWithId, playTrack } = useContext(PlayerContext);
  const { user } = useSelector((s) => s.auth);
  const localHistory = useSelector((s) => s.player.history);

  // ✅ FIXED: separate states (Spotify-like behavior)
  const [showAlbums, setShowAlbums] = useState(false);
  const [showSongs, setShowSongs] = useState(false);

  const {
    data: albums,
    isLoading: albumsLoading,
    isError: albumsError,
  } = useQuery({
    queryKey: ["albums"],
    queryFn: fetchAlbums,
    staleTime: 5 * 60 * 1000,
  });

  const { data: songs, isLoading: songsLoading } = useQuery({
    queryKey: ["songs"],
    queryFn: fetchSongs,
    staleTime: 5 * 60 * 1000,
  });

  // Real listening history from the backend once logged in; falls back to
  // the local (mock-catalog) session history for anonymous visitors, since
  // /library/history requires auth.
  const { data: backendHistory = [] } = useHistory(!!user);
  const { data: forYou } = useForYou(!!user);
  const forYouTracks = useMemo(
    () => (forYou?.songs || []).map((s) => songToTrack(s)),
    [forYou]
  );

  const recentlyPlayed = useMemo(() => {
    if (user) {
      return backendHistory.map((song) => ({ ...songToTrack(song), __dbSong: song }));
    }
    return [...new Map([...localHistory].reverse().map((s) => [s.id, s])).values()].slice(0, 6);
  }, [user, backendHistory, localHistory]);

  const handlePlayRecent = (item) => {
    if (item.__dbSong) {
      playTrack(item, recentlyPlayed.filter((i) => i.__dbSong));
    } else {
      playWithId(item.id);
    }
  };

  return (
    <>
      <Navbar />

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section className="mt-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Recently played</h2>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {recentlyPlayed.map((song) => (
              <button
                key={song.id}
                onClick={() => handlePlayRecent(song)}
                className="flex items-center gap-3 bg-[#ffffff1a] hover:bg-[#ffffff30] rounded overflow-hidden cursor-pointer transition-colors group text-left"
              >
                <img
                  src={song.image}
                  className="w-16 h-16 object-cover flex-shrink-0"
                  alt={song.name}
                />
                <span className="text-white text-sm font-semibold truncate pr-3">
                  {song.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* For You — real backend recommendations, logged-in users only */}
      {user && forYouTracks.length > 0 && (
        <section className="mt-6 mb-8">
          <h2 className="text-xl font-bold mb-1">Made for you</h2>
          <p className="text-[#a7a7a7] text-sm mb-4">
            Based on {forYou?.basedOn?.length ? forYou.basedOn.join(", ") : "what's popular"}
          </p>

          <div className="flex gap-4 overflow-x-auto pb-2">
            {forYouTracks.map((track) => (
              <button
                key={track.id}
                onClick={() => playTrack(track, forYouTracks)}
                className="flex-shrink-0 w-40 text-left group"
              >
                <div
                  className="w-40 h-40 rounded-lg mb-2 flex items-center justify-center bg-[#181818] group-hover:brightness-110 transition"
                  style={{ background: track.image ? `url(${track.image}) center/cover` : undefined }}
                >
                  {!track.image && <span className="text-3xl opacity-40">🎵</span>}
                </div>
                <p className="text-white text-sm font-medium truncate">{track.name}</p>
                <p className="text-[#a7a7a7] text-xs truncate">{track.desc}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Browse Categories */}
      <section className="mb-8">
        <h2 className="text-xl font-bold mb-4">Browse all</h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {categoriesData.map((cat) => (
            <div
              key={cat.id}
              onClick={() => navigate(`/category/${cat.id}`)}
              className="rounded-lg p-4 h-28 flex items-end cursor-pointer hover:brightness-110 transition-all relative overflow-hidden select-none"
              style={{ backgroundColor: cat.color }}
            >
              <span className="absolute -bottom-2 -right-2 text-7xl rotate-12 drop-shadow-lg">
                {cat.emoji}
              </span>

              <p className="text-white font-bold text-base relative z-10 leading-tight">
                {cat.name}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Charts (Albums) */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Featured Charts</h2>

          <button
            onClick={() => setShowAlbums((v) => !v)}
            className="text-[#a7a7a7] text-sm hover:text-white transition-colors"
          >
            {showAlbums ? "Show less" : "Show all"}
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2">
          {albumsLoading ? (
            [...Array(6)].map((_, i) => <Skeleton key={i} />)
          ) : albumsError ? (
            <p className="text-red-400">Failed to load albums.</p>
          ) : (
            albums?.map((item, i) =>
              showAlbums || i < 6 ? (
                <AlbumItem key={item.id} {...item} />
              ) : null,
            )
          )}
        </div>
      </section>

      {/* Today's Biggest Hits (Songs) */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Today's biggest hits</h2>

          <button
            onClick={() => setShowSongs((v) => !v)}
            className="text-[#a7a7a7] text-sm hover:text-white transition-colors"
          >
            {showSongs ? "Show less" : "Show all"}
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2">
          {songsLoading
            ? [...Array(8)].map((_, i) => <Skeleton key={i} />)
            : songs?.map((item, i) =>
                showSongs || i < 6 ? (
                  <SongItem key={item.id} {...item} />
                ) : null,
              )}
        </div>
      </section>
    </>
  );
};

const Skeleton = () => (
  <div className="min-w-[160px] animate-pulse">
    <div className="aspect-square bg-[#333] rounded-md mb-3" />
    <div className="h-4 bg-[#333] rounded w-3/4 mb-2" />
    <div className="h-3 bg-[#333] rounded w-1/2" />
  </div>
);

export default DisplayHome;
