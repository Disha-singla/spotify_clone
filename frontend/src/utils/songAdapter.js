export function songToTrack(song) {
  const totalSec = Math.round((song.durationMs ?? 0) / 1000);
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;

  return {
    id: song.id,
    name: song.title,
    image: song.album?.coverUrl || null,
    file: song.audioUrl,
    duration: `${mm}:${ss.toString().padStart(2, "0")}`,
    desc: song.artist?.name || "",
    source: "db", // distinguishes real backend songs from the local mock catalog
  };
}
