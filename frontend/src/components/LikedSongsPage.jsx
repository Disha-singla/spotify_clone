import { useContext } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { PlayerContext } from "../context/PlayerContext";
import { useLikedSongs, useUnlikeSong } from "../api/libraryApi";
import { songToTrack } from "../utils/songAdapter";
import Navbar from "./Navbar";

const LikedSongsPage = () => {
  const { playTrack } = useContext(PlayerContext);
  const { user, status } = useSelector((s) => s.auth);
  const navigate = useNavigate();

  const { data: likedSongs = [], isLoading } = useLikedSongs(!!user);
  const unlikeSong = useUnlikeSong();

  if (status === "unauthenticated") {
    return (
      <div>
        <Navbar />
        <div className="mt-16 text-center">
          <p className="text-white text-xl font-bold mb-2">Log in to see your liked songs</p>
          <button
            onClick={() => navigate("/login", { state: { from: "/liked" } })}
            className="mt-4 px-6 py-2 bg-white text-black rounded-full font-semibold"
          >
            Log in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="mt-10 flex gap-8 flex-col md:flex-row md:items-end">
        <div
          className="w-56 h-56 rounded-lg flex items-center justify-center flex-shrink-0 shadow-2xl"
          style={{
            background: "linear-gradient(135deg, #450af5 0%, #8b5cf6 50%, #d8b4fe 100%)",
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="white"
            className="w-20 h-20"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </div>
        <div>
          <p className="text-sm text-[#a7a7a7]">Playlist</p>
          <h2 className="text-5xl font-bold md:text-7xl">Liked Songs</h2>
          <p className="text-[#a7a7a7] mt-2">
            {likedSongs.length} song{likedSongs.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-16 text-center text-[#a7a7a7]">Loading…</div>
      ) : likedSongs.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-white text-xl font-bold mb-2">Songs you like will appear here</p>
          <p className="text-[#a7a7a7]">Save songs by tapping the heart icon on any song</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-4 mt-10 mb-4 pl-2 text-[#a7a7a7]">
            <p>
              <b className="mr-4">#</b>Title
            </p>
            <p>Duration</p>
            <p className="hidden sm:block">Artist</p>
            <p className="text-center">Unlike</p>
          </div>
          <hr className="border-[#a7a7a7]/20" />
          {likedSongs.map((song, index) => {
            const track = songToTrack(song);
            return (
              <div
                key={song.id}
                className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-2 items-center text-[#a7a7a7] hover:bg-[#ffffff2b] rounded group"
              >
                <div
                  className="flex items-center cursor-pointer"
                  onClick={() => playTrack(track, likedSongs.map(songToTrack))}
                >
                  <b className="mr-4 text-[#a7a7a7]">{index + 1}</b>
                  {track.image && (
                    <img className="w-10 mr-5 rounded inline" src={track.image} alt="" />
                  )}
                  <span className="text-white truncate">{track.name}</span>
                </div>
                <p className="text-sm">{track.duration}</p>
                <p className="text-sm hidden sm:block truncate">{track.desc}</p>
                <div className="flex justify-center">
                  <button
                    onClick={() => unlikeSong.mutate(song.id)}
                    disabled={unlikeSong.isPending}
                    className="text-green-500 hover:text-[#a7a7a7] text-xl disabled:opacity-50"
                  >
                    ♥
                  </button>
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};

export default LikedSongsPage;
