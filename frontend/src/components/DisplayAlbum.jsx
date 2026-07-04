import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { useParams } from "react-router-dom";
import { assets, songsData } from "../assets/assets";
import { PlayerContext } from "../context/PlayerContext";
import { fetchAlbumById, fetchSongs } from "../services/musicService";
import { apiClient } from "../lib/apiClient";
import { useSimilarSongs } from "../api/recommendationApi";
import { songToTrack } from "../utils/songAdapter";
import Navbar from "./Navbar";

// Real backend IDs are UUIDs (e.g. "a1b2c3d4-..."); the local mock catalog
// uses small numeric IDs. This tells the two catalogs apart at the route
// boundary until Milestone 9b fully unifies them.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DisplayAlbum = () => {
  const { id } = useParams();
  const { playWithId, playTrack } = useContext(PlayerContext);
  const isRealAlbum = UUID_RE.test(id || "");

  return isRealAlbum ? (
    <RealAlbum id={id} playTrack={playTrack} />
  ) : (
    <MockAlbum id={id} playWithId={playWithId} />
  );
};

const RealAlbum = ({ id, playTrack }) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["album", "real", id],
    queryFn: async () => (await apiClient.get(`/albums/${id}`)).data.album,
  });

  if (isLoading) return <div className="text-white p-8">Loading album...</div>;
  if (isError || !data) return <div className="text-white p-8">Album not found.</div>;

  const tracks = data.songs.map(songToTrack);
  const totalSec = data.songs.reduce((acc, s) => acc + Math.round((s.durationMs ?? 0) / 1000), 0);

  return <AlbumBody data={data} tracks={tracks} totalSec={totalSec} playTrack={playTrack} />;
};

const AlbumBody = ({ data, tracks, totalSec, playTrack }) => {
  const seedSongId = data.songs[0]?.id;
  const { data: similar = [] } = useSimilarSongs(seedSongId, !!seedSongId);
  const similarTracks = similar.map(songToTrack).filter((t) => !tracks.some((tr) => tr.id === t.id));

  return (
    <div>
      <Navbar />
      <div className="mt-10 flex gap-8 flex-col md:flex-row md:items-end">
        <div
          className="w-48 h-48 rounded flex-shrink-0 flex items-center justify-center"
          style={{
            background: data.coverUrl
              ? `url(${data.coverUrl}) center/cover`
              : "linear-gradient(135deg,#3a3a3a,#1a1a1a)",
          }}
        >
          {!data.coverUrl && <span className="text-4xl opacity-40">💿</span>}
        </div>
        <div className="flex flex-col">
          <p>Album</p>
          <h2 className="text-5xl font-bold mb-4 md:text-7xl">{data.title}</h2>
          <p className="mt-1">
            <b>{data.artist?.name}</b> • {data.songs.length} songs • about{" "}
            {Math.floor(totalSec / 60)} min
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 mt-10 mb-4 pl-2 text-[#a7a7a7]">
        <p>
          <b className="mr-4">#</b>Title
        </p>
        <p>Artist</p>
        <p className="hidden sm:block">Duration</p>
        <img className="m-auto w-4" src={assets.clock_icon} alt="" />
      </div>
      <hr />
      {tracks.map((track, index) => (
        <div
          key={track.id}
          onClick={() => playTrack(track, tracks)}
          className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-2 items-center text-[#a7a7a7] hover:bg-[#ffffff2b] cursor-pointer relative group"
        >
          <p className="text-white">
            <b className="mr-4 text-[#a7a7a7]">{index + 1}</b>
            {track.name}
          </p>
          <p className="text-[15px]">{track.desc}</p>
          <p className="text-[15px] hidden sm:block">{track.duration}</p>
          <div className="flex items-center justify-center gap-2">
            <p className="text-[15px]">{track.duration}</p>
          </div>
        </div>
      ))}

      {similarTracks.length > 0 && (
        <div className="mt-10">
          <h3 className="text-white font-bold text-xl mb-4">You might also like</h3>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {similarTracks.map((track) => (
              <button
                key={track.id}
                onClick={() => playTrack(track, similarTracks)}
                className="flex-shrink-0 w-36 text-left group"
              >
                <div
                  className="w-36 h-36 rounded-lg mb-2 flex items-center justify-center bg-[#181818] group-hover:brightness-110 transition"
                  style={{ background: track.image ? `url(${track.image}) center/cover` : undefined }}
                >
                  {!track.image && <span className="text-2xl opacity-40">🎵</span>}
                </div>
                <p className="text-white text-sm font-medium truncate">{track.name}</p>
                <p className="text-[#a7a7a7] text-xs truncate">{track.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const MockAlbum = ({ id, playWithId }) => {
  const { data: albumData, isLoading } = useQuery({
    queryKey: ["album", id],
    queryFn: () => fetchAlbumById(id),
    staleTime: 5 * 60 * 1000,
  });

  const { data: songs } = useQuery({
    queryKey: ["songs"],
    queryFn: fetchSongs,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) return <div className="text-white p-8">Loading album...</div>;
  if (!albumData) return <div className="text-white p-8">Album not found.</div>;

  return (
    <div>
      <Navbar />
      <div className="mt-10 flex gap-8 flex-col md:flex-row md:items-end">
        <img className="w-48 rounded" src={albumData.image} alt="" />
        <div className="flex flex-col">
          <p>Playlist</p>
          <h2 className="text-5xl font-bold mb-4 md:text-7xl">{albumData.name}</h2>
          <h4>{albumData.desc}</h4>
          <p className="mt-1">
            <img className="inline-block w-5 m-4" src={assets.spotify_logo} alt="" />
            <b>Spotify</b> • {songs?.length || 0} songs • about{" "}
            {Math.floor((songs?.reduce((acc, s) => acc + parseInt(s.duration), 0) || 0) / 60)} hr
          </p>
        </div>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 mt-10 mb-4 pl-2 text-[#a7a7a7]">
        <p>
          <b className="mr-4">#</b>Title
        </p>
        <p>Album</p>
        <p className="hidden sm:block">Date Added</p>
        <img className="m-auto w-4" src={assets.clock_icon} alt="" />
      </div>
      <hr />
      {(songs || songsData).map((item, index) => (
        <div
          key={item.id}
          className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-2 items-center text-[#a7a7a7] hover:bg-[#ffffff2b] cursor-pointer relative group"
        >
          <p className="text-white" onClick={() => playWithId(item.id)}>
            <b className="mr-4 text-[#a7a7a7]">{index + 1}</b>
            <img className="inline w-10 mr-5" src={item.image} alt="" />
            {item.name}
          </p>
          <p className="text-[15px]" onClick={() => playWithId(item.id)}>
            {albumData.name}
          </p>
          <p className="text-[15px] hidden sm:block" onClick={() => playWithId(item.id)}>
            5 days ago
          </p>
          <div className="flex items-center justify-center gap-2">
            <p className="text-[15px]">{item.duration}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DisplayAlbum;
