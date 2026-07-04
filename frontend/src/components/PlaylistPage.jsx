import { useContext, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { assets } from "../assets/assets";
import { PlayerContext } from "../context/PlayerContext";
import {
  useAddSongToPlaylist,
  useDeletePlaylist,
  usePlaylist,
  useRemoveSongFromPlaylist,
  useUpdatePlaylist,
} from "../api/playlistApi";
import { useSongs } from "../api/songApi";
import { songToTrack } from "../utils/songAdapter";
import Navbar from "./Navbar";

const PlaylistPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playTrack } = useContext(PlayerContext);
  const { user } = useSelector((s) => s.auth);

  const [songSearch, setSongSearch] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameTitle, setRenameTitle] = useState("");
  const [descValue, setDescValue] = useState("");
  const [renameError, setRenameError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { data: playlist, isLoading, isError, error } = usePlaylist(id);
  const updatePlaylist = useUpdatePlaylist(id);
  const deletePlaylist = useDeletePlaylist(user?.username);
  const addSong = useAddSongToPlaylist(id);
  const removeSong = useRemoveSongFromPlaylist(id);

  const { data: searchResults } = useSongs({ q: songSearch, pageSize: 5 });

  if (isLoading) {
    return (
      <div>
        <Navbar />
        <div className="text-white p-8">Loading playlist…</div>
      </div>
    );
  }

  if (isError || !playlist) {
    const status = error?.response?.status;
    return (
      <div className="text-white p-8">
        <p>{status === 403 ? "This playlist is private." : "Playlist not found."}</p>
        <button onClick={() => navigate("/")} className="mt-4 text-green-500 underline">
          Go home
        </button>
      </div>
    );
  }

  const songs = playlist.songs.map((ps) => ps.song);
  const existingSongIds = new Set(songs.map((s) => s.id));
  const availableSongs = (searchResults?.songs || []).filter((s) => !existingSongIds.has(s.id));

  const totalSec = songs.reduce((acc, s) => acc + Math.round((s.durationMs ?? 0) / 1000), 0);
  const durationDisplay =
    totalSec >= 3600
      ? `${Math.floor(totalSec / 3600)} hr ${Math.floor((totalSec % 3600) / 60)} min`
      : `${Math.floor(totalSec / 60)} min ${totalSec % 60} sec`;

  const handleSaveEdit = async () => {
    const title = renameTitle.trim();
    if (!title) {
      setRenameError("Name cannot be empty.");
      return;
    }
    try {
      await updatePlaylist.mutateAsync({ title, description: descValue.trim() });
      setIsRenaming(false);
      setRenameError("");
    } catch (err) {
      setRenameError(err?.response?.data?.error || "Couldn't save changes.");
    }
  };

  const handleDelete = async () => {
    await deletePlaylist.mutateAsync(id);
    navigate("/");
  };

  const handlePlaySong = (song) => {
    playTrack(songToTrack(song), songs.map(songToTrack));
  };

  return (
    <div>
      <Navbar />

      {/* Playlist header */}
      <div className="mt-10 flex gap-8 flex-col md:flex-row md:items-end">
        {playlist.coverUrl || songs[0]?.album?.coverUrl ? (
          <img
            src={playlist.coverUrl || songs[0].album.coverUrl}
            className="w-48 h-48 rounded object-cover flex-shrink-0 shadow-2xl"
            alt={playlist.title}
          />
        ) : (
          <div className="w-48 h-48 bg-gradient-to-br from-purple-700 to-blue-900 rounded flex items-center justify-center flex-shrink-0 shadow-2xl">
            <img src={assets.plays_icon} className="w-16 opacity-40" alt="" />
          </div>
        )}

        <div className="flex flex-col gap-1">
          <p className="text-sm text-[#a7a7a7]">
            {playlist.isPublic ? "Public Playlist" : "Private Playlist"}
          </p>

          <div className="flex items-center gap-3">
            <h2 className="text-5xl font-bold md:text-7xl">{playlist.title}</h2>

            {playlist.isOwner && (
              <button
                onClick={() => {
                  setIsRenaming(true);
                  setRenameTitle(playlist.title);
                  setDescValue(playlist.description || "");
                  setRenameError("");
                }}
                className="text-[#a7a7a7] hover:text-white transition"
              >
                ✎
              </button>
            )}
          </div>

          <p className="text-[#a7a7a7] text-sm">
            {playlist.description || (playlist.isOwner ? "Add description..." : "")}
          </p>

          <p className="text-[#a7a7a7] text-sm">
            By {playlist.owner.displayName} · {songs.length} song{songs.length !== 1 ? "s" : ""} •{" "}
            {durationDisplay}
          </p>

          {playlist.isOwner && (
            <div className="flex items-center gap-4 mt-4">
              <button
                onClick={() =>
                  updatePlaylist.mutate({ isPublic: !playlist.isPublic })
                }
                className="text-[#a7a7a7] hover:text-white text-sm"
              >
                Make {playlist.isPublic ? "private" : "public"}
              </button>

              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="text-[#a7a7a7] hover:text-red-400 text-sm"
              >
                Delete playlist
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Edit modal */}
      {isRenaming && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#282828] w-[420px] rounded-xl shadow-2xl p-6">
            <h3 className="text-white text-xl font-bold mb-4">Edit playlist</h3>

            <label className="text-[#a7a7a7] text-xs">Name</label>
            <input
              autoFocus
              value={renameTitle}
              onChange={(e) => {
                setRenameTitle(e.target.value);
                setRenameError("");
              }}
              className="w-full mt-1 mb-3 px-3 py-2 rounded-md bg-[#3a3a3a] text-white outline-none focus:ring-1 focus:ring-green-500"
            />

            {renameError && <p className="text-red-400 text-xs mb-2">{renameError}</p>}

            <label className="text-[#a7a7a7] text-xs">Description</label>
            <textarea
              value={descValue}
              onChange={(e) => setDescValue(e.target.value)}
              rows={3}
              className="w-full mt-1 px-3 py-2 rounded-md bg-[#3a3a3a] text-white outline-none resize-none focus:ring-1 focus:ring-green-500"
            />

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setIsRenaming(false)}
                className="px-5 py-2 text-white text-sm hover:text-[#b3b3b3]"
              >
                Cancel
              </button>

              <button
                onClick={handleSaveEdit}
                disabled={updatePlaylist.isPending}
                className="px-5 py-2 bg-green-500 text-black text-sm rounded-full font-semibold hover:bg-green-400 disabled:opacity-50"
              >
                {updatePlaylist.isPending ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#282828] rounded-lg p-8 max-w-sm w-full mx-4">
            <h3 className="text-white font-bold text-xl mb-2">Delete playlist?</h3>
            <p className="text-[#a7a7a7] mb-6">
              This will delete <span className="text-white">"{playlist.title}"</span>.
            </p>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-6 py-2 text-white hover:text-[#a7a7a7]"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={deletePlaylist.isPending}
                className="px-6 py-2 bg-green-500 text-black rounded-full font-semibold hover:bg-green-400 disabled:opacity-50"
              >
                {deletePlaylist.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Song list */}
      {songs.length === 0 ? (
        <div className="mt-10 text-center py-16">
          <p className="text-white text-xl font-bold mb-2">This playlist is empty</p>
          <p className="text-[#a7a7a7]">Add songs from the catalog below</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-4 mt-10 mb-4 pl-2 text-[#a7a7a7]">
            <p>
              <b className="mr-4">#</b>Title
            </p>
            <p>Duration</p>
            <p className="hidden sm:block">Artist</p>
            <p className="text-center">Remove</p>
          </div>

          <hr className="border-[#a7a7a7]/20" />

          {songs.map((song, index) => (
            <div
              key={song.id}
              className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-2 items-center text-[#a7a7a7] hover:bg-[#ffffff2b] rounded group"
            >
              <div
                className="flex items-center cursor-pointer"
                onClick={() => handlePlaySong(song)}
              >
                <b className="mr-4">{index + 1}</b>
                {song.album?.coverUrl && (
                  <img className="w-10 mr-5 rounded" src={song.album.coverUrl} alt="" />
                )}
                <span className="text-white truncate">{song.title}</span>
              </div>

              <p className="text-sm">{songToTrack(song).duration}</p>
              <p className="text-sm hidden sm:block">{song.artist?.name}</p>

              <div className="flex justify-center">
                {playlist.isOwner && (
                  <button
                    onClick={() => removeSong.mutate(song.id)}
                    className="text-[#a7a7a7] hover:text-red-400 opacity-0 group-hover:opacity-100 text-lg"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          ))}
        </>
      )}

      {/* Add songs — owner only */}
      {playlist.isOwner && (
        <div className="mt-10 border-t border-[#ffffff1a] pt-6">
          <h3 className="text-white font-bold text-xl mb-4">Add songs</h3>

          <input
            type="text"
            placeholder="Search for songs..."
            value={songSearch}
            onChange={(e) => setSongSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 rounded-full bg-[#2a2a2a] text-white outline-none text-sm mb-4 focus:ring-1 focus:ring-green-500"
          />

          {availableSongs.map((song) => (
            <div
              key={song.id}
              className="flex items-center gap-4 p-3 hover:bg-[#ffffff1a] rounded group"
            >
              {song.album?.coverUrl && (
                <img src={song.album.coverUrl} className="w-10 h-10 rounded" alt="" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{song.title}</p>
                <p className="text-[#a7a7a7] text-xs">
                  {song.artist?.name} • {songToTrack(song).duration}
                </p>
              </div>

              <button
                onClick={() => addSong.mutate(song.id)}
                disabled={addSong.isPending}
                className="opacity-0 group-hover:opacity-100 px-4 py-1 border border-white text-white text-sm rounded-full hover:bg-white hover:text-black disabled:opacity-50"
              >
                Add
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PlaylistPage;
