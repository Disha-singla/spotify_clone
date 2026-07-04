import { useContext } from "react";
import { useParams } from "react-router-dom";
import { categoriesData, songsData } from "../assets/assets";
import { PlayerContext } from "../context/PlayerContext";
import Navbar from "./Navbar";

const CategoryPage = () => {
  const { id } = useParams();
  const { playWithId } = useContext(PlayerContext);

  const category = categoriesData.find((c) => c.id === id);
  const songs = songsData.filter((s) => s.genre === id);

  if (!category) {
    return (
      <div className="text-white p-8">
        <Navbar />
        <h2 className="text-2xl font-bold">Category not found</h2>
      </div>
    );
  }

  const totalDuration = songs.reduce((acc, song) => {
    const [m, s] = song.duration.split(":").map(Number);
    return acc + m * 60 + s;
  }, 0);

  return (
    <div>
      <Navbar />

      {/* Hero Section */}
      <div
        className="mt-6 p-8 md:p-12 rounded-lg mb-8 flex flex-col justify-end min-h-[280px]"
        style={{
          background: `linear-gradient(180deg, ${category.color} 0%, #121212 100%)`,
        }}
      >
        <p className="text-sm font-medium text-white">Genre</p>

        <h1 className="text-5xl md:text-8xl font-black text-white mt-2">
          {category.name}
        </h1>

        <p className="text-white/70 mt-4">
          {songs.length} song{songs.length !== 1 ? "s" : ""} •{" "}
          {Math.floor(totalDuration / 60)} min
        </p>
      </div>

      {/* Play Button */}
      {songs.length > 0 && (
        <div className="mb-8">
          <button
            onClick={() => playWithId(songs[0].id)}
            className="
        w-14
        h-14
        bg-green-500
        rounded-full
        flex
        items-center
        justify-center
        shadow-lg
        hover:scale-105
        transition-all
      "
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="black"
              className="w-7 h-7 ml-1"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>
      )}

      {/* Empty State */}
      {songs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <h2 className="text-white text-2xl font-bold">No songs found</h2>

          <p className="text-[#a7a7a7] mt-2">Try another category.</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-4">
          {songs.map((song) => (
            <div
              key={song.id}
              onClick={() => playWithId(song.id)}
              className="
      group
      w-[180px]
      p-4
      bg-[#181818]
      rounded-lg
      hover:bg-[#282828]
      transition-all
      cursor-pointer
    "
            >
              <div className="relative group/img">
                <img
                  className="rounded w-full mb-3 shadow-lg"
                  src={song.image}
                  alt={song.name}
                />

                <div
                  className="
          absolute
          bottom-2
          right-2
          w-10
          h-10
          bg-green-500
          rounded-full
          items-center
          justify-center
          opacity-0
          group-hover/img:opacity-100
          transition-all
          translate-y-2
          group-hover/img:translate-y-0
          hover:scale-105
          shadow-lg
          hidden
          group-hover:flex
        "
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="black"
                    className="w-5 h-5 ml-0.5"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>

              <p className="text-white font-bold text-sm truncate">
                {song.name}
              </p>

              <p className="text-[#a7a7a7] text-sm line-clamp-2 mt-1">
                {song.desc}
              </p>

              <p className="text-[#a7a7a7] text-xs mt-2">{song.duration}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryPage;
