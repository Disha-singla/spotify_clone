import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { PlayerContext } from "../context/PlayerContext";
import useDebounce from "../hooks/useDebounce";
import useSearchHistory from "../hooks/useSearchHistory";
import { useAlbums, useSongs } from "../api/songApi";
import { songToTrack } from "../utils/songAdapter";
import Navbar from "./Navbar";

const SearchPage = () => {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { playTrack } = useContext(PlayerContext);
  const { history, addToHistory, removeFromHistory, clearHistory } = useSearchHistory();

  // Debounce the raw input — only updates after user stops typing for 400ms
  const debouncedQuery = useDebounce(query, 400);
  const hasQuery = debouncedQuery.trim().length > 0;

  const { data: songResults, isFetching: songsFetching } = useSongs({
    q: debouncedQuery,
    pageSize: 10,
  });
  const { data: albumResults, isFetching: albumsFetching } = useAlbums({
    q: debouncedQuery,
    pageSize: 8,
  });

  const songs = hasQuery ? songResults?.songs || [] : [];
  const albums = hasQuery ? albumResults?.albums || [] : [];
  const showLoading = hasQuery && (songsFetching || albumsFetching);
  const hasNoResults = hasQuery && !showLoading && songs.length === 0 && albums.length === 0;

  return (
    <>
      <Navbar query={query} setQuery={setQuery} />
      <div className="mt-6">
        <input
          type="text"
          placeholder="What do you want to listen to?"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-md px-4 py-2 rounded-full bg-white text-black outline-none text-sm"
          autoFocus
        />
      </div>

      <div className="mt-6">
        {!query && <p className="text-[#a7a7a7]">Start typing to search for songs.</p>}

        {showLoading && (
          <div className="flex items-center gap-2 text-[#a7a7a7]">
            <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
            <p>Searching...</p>
          </div>
        )}

        {hasNoResults && (
          <p className="text-[#a7a7a7]">
            No results for "<span className="text-white">{debouncedQuery}</span>"
          </p>
        )}

        {/* Recent searches — only show when input is empty */}
        {!query && history.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-white font-bold text-xl">Recent searches</h2>
              <button onClick={clearHistory} className="text-[#a7a7a7] text-sm hover:text-white">
                Clear all
              </button>
            </div>
            {history.map((term) => (
              <div
                key={term}
                className="flex items-center justify-between p-3 hover:bg-[#ffffff1a] rounded cursor-pointer group"
              >
                <div className="flex items-center gap-4 flex-1" onClick={() => setQuery(term)}>
                  <div className="w-10 h-10 bg-[#333] rounded-full flex items-center justify-center">
                    <img src={assets.search_icon} className="w-4 opacity-60" alt="" />
                  </div>
                  <p className="text-white">{term}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromHistory(term);
                  }}
                  className="text-[#a7a7a7] hover:text-white opacity-0 group-hover:opacity-100 transition-opacity text-lg leading-none"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Song results */}
        {songs.length > 0 && (
          <div className="mb-8">
            <h2 className="text-white font-bold text-xl mb-4">Songs</h2>
            {songs.map((song) => {
              const track = songToTrack(song);
              return (
                <div
                  key={song.id}
                  onClick={() => {
                    playTrack(track, songs.map(songToTrack));
                    addToHistory(track.name);
                  }}
                  className="flex items-center gap-4 p-3 hover:bg-[#ffffff1a] rounded cursor-pointer"
                >
                  {track.image && (
                    <img src={track.image} className="w-12 h-12 rounded object-cover" alt={track.name} />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{track.name}</p>
                    <p className="text-[#a7a7a7] text-sm truncate">{track.desc}</p>
                  </div>
                  <p className="text-[#a7a7a7] text-sm flex-shrink-0">{track.duration}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Album results */}
        {albums.length > 0 && (
          <div>
            <h2 className="text-white font-bold text-xl mb-4">Albums</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {albums.map((album) => (
                <div
                  key={album.id}
                  onClick={() => {
                    addToHistory(album.title);
                    navigate(`/album/${album.id}`);
                  }}
                  className="bg-[#181818] hover:bg-[#282828] p-4 rounded-lg cursor-pointer transition"
                >
                  <div
                    className="w-full aspect-square rounded-md mb-3 flex items-center justify-center"
                    style={{
                      background: album.coverUrl
                        ? `url(${album.coverUrl}) center/cover`
                        : "linear-gradient(135deg,#3a3a3a,#1a1a1a)",
                    }}
                  >
                    {!album.coverUrl && <span className="text-3xl opacity-40">💿</span>}
                  </div>
                  <p className="text-white font-semibold truncate">{album.title}</p>
                  <p className="text-[#a7a7a7] text-sm line-clamp-2">{album.artist?.name}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default SearchPage;
