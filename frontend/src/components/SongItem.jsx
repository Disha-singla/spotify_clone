import { useContext } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PlayerContext } from "../context/PlayerContext";
import { toggleLikeSong } from "../store/playerSlice";

const SongItem = ({ name, image, desc, id }) => {
  const { playWithId } = useContext(PlayerContext);
  const dispatch = useDispatch();
  const likedSongs = useSelector((state) => state.player.likedSongs);
  const isLiked = likedSongs.includes(id);

  return (
    <div className="min-w-[180px] p-2 px-3 rounded cursor-pointer hover:bg-[#ffffff26] relative group">
      <div className="relative group/img" onClick={() => playWithId(id)}>
        <img className="rounded w-full" src={image} alt={name ? `${name} cover art` : ""} />
        <div className="absolute bottom-2 right-2 w-10 h-10 bg-green-500 rounded-full items-center justify-center opacity-0 group-hover/img:opacity-100 transition-all translate-y-2 group-hover/img:translate-y-0 shadow-lg hidden group-hover:flex">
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
      <p className="font-bold mt-2 mb-1">{name}</p>
      <div className="flex items-center justify-between">
        <p className="text-slate-200 text-sm truncate">{desc}</p>
        <button
          onClick={(e) => {
            e.stopPropagation();
            dispatch(toggleLikeSong(id));
          }}
          className={`flex-shrink-0 ml-2 text-lg transition-colors ${isLiked ? "text-green-500" : "text-[#a7a7a7] opacity-0 group-hover:opacity-100"}`}
        >
          {isLiked ? "♥" : "♡"}
        </button>
      </div>
    </div>
  );
};

export default SongItem;
