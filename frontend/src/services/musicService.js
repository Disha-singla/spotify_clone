import { albumsData, songsData } from "../assets/assets";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const fetchSearchData = async () => {
  const response = await fetch("/search-data.json", {
    method: "GET",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch search data");
  }

  return response.json();
};

export const fetchAlbums = async () => {
  await delay(150);
  return albumsData;
};

export const fetchSongs = async () => {
  await delay(150);
  return songsData;
};

export const fetchAlbumById = async (id) => {
  await delay(100);
  const album = albumsData.find((a) => a.id === Number(id));
  if (!album) throw new Error(`Album ${id} not found`);
  return album;
};

// REAL GET-based search
export const searchAll = async (query) => {
  const trimmed = query.trim().toLowerCase();

  if (!trimmed) {
    return { songs: [], albums: [] };
  }

  // real network hit visible in DevTools
  const data = await fetchSearchData();

  // optional small delay so loading state is noticeable
  await delay(150);

  const matchedSongIds = (data.songs || [])
    .filter(
      (song) =>
        song.name?.toLowerCase().includes(trimmed) ||
        song.desc?.toLowerCase().includes(trimmed) ||
        song.genre?.toLowerCase().includes(trimmed),
    )
    .map((song) => song.id);

  const matchedAlbumIds = (data.albums || [])
    .filter(
      (album) =>
        album.name?.toLowerCase().includes(trimmed) ||
        album.desc?.toLowerCase().includes(trimmed),
    )
    .map((album) => album.id);

  // map ids back to full asset-backed objects so images/files still work
  const songs = songsData.filter((song) => matchedSongIds.includes(song.id));
  const albums = albumsData.filter((album) =>
    matchedAlbumIds.includes(album.id),
  );

  return {
    songs: songs.slice(0, 5),
    albums: albums.slice(0, 4),
  };
};
