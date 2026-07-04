import { useState } from "react";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import {
  useAdminAnalytics,
  useAdminUsers,
  useUpdateAdminUser,
  useDeleteAdminUser,
  useAdminPlaylists,
  useDeleteAdminPlaylist,
  useAdminReports,
  useResolveReport,
  useAdminCreateSong,
  useAdminCreateArtist,
  useAdminCreateAlbum,
} from "../api/adminApi";
import { useArtists } from "../api/songApi";

const TABS = ["Overview", "Users", "Content", "Playlists", "Reports"];

const AdminPage = () => {
  const { user, status } = useSelector((s) => s.auth);
  const [tab, setTab] = useState("Overview");

  if (status === "idle" || status === "loading") {
    return <div className="text-white p-8">Loading...</div>;
  }
  if (!user || user.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mt-6 mb-6">Admin</h1>

      <div className="flex gap-2 mb-6 border-b border-[#ffffff1a]">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition ${
              tab === t ? "border-green-500 text-white" : "border-transparent text-[#a7a7a7] hover:text-white"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && <OverviewTab />}
      {tab === "Users" && <UsersTab currentUserId={user.id} />}
      {tab === "Content" && <ContentTab />}
      {tab === "Playlists" && <PlaylistsTab />}
      {tab === "Reports" && <ReportsTab />}
    </div>
  );
};

const StatCard = ({ label, value }) => (
  <div className="bg-[#181818] rounded-lg p-4">
    <p className="text-[#a7a7a7] text-xs uppercase tracking-wide">{label}</p>
    <p className="text-white text-2xl font-bold mt-1">{value}</p>
  </div>
);

const OverviewTab = () => {
  const { data, isLoading } = useAdminAnalytics();
  if (isLoading) return <p className="text-[#a7a7a7]">Loading analytics...</p>;
  if (!data) return null;

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Users" value={data.userCount} />
        <StatCard label="Songs" value={data.songCount} />
        <StatCard label="Albums" value={data.albumCount} />
        <StatCard label="Artists" value={data.artistCount} />
        <StatCard label="Playlists" value={data.playlistCount} />
        <StatCard label="Total plays" value={data.totalPlays} />
        <StatCard label="Unresolved reports" value={data.unresolvedReports} />
      </div>

      <h2 className="text-white font-bold text-lg mb-3">Top songs</h2>
      {data.topSongs.map((s, i) => (
        <div key={s.id} className="flex items-center gap-3 py-2 text-[#a7a7a7]">
          <span className="w-5">{i + 1}</span>
          <span className="text-white">{s.title}</span>
          <span className="text-sm">— {s.artist?.name}</span>
          <span className="ml-auto text-sm">{s.playCount} plays</span>
        </div>
      ))}
    </div>
  );
};

const UsersTab = ({ currentUserId }) => {
  const [q, setQ] = useState("");
  const { data, isLoading } = useAdminUsers({ q });
  const updateUser = useUpdateAdminUser();
  const deleteUser = useDeleteAdminUser();

  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search users..."
        className="w-full max-w-sm px-3 py-2 rounded-full bg-[#2a2a2a] text-white text-sm outline-none mb-4"
      />

      {isLoading ? (
        <p className="text-[#a7a7a7]">Loading...</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[#a7a7a7] border-b border-[#ffffff1a]">
              <th className="py-2">User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Verified</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data?.users.map((u) => (
              <tr key={u.id} className="border-b border-[#ffffff0d]">
                <td className="py-2 text-white">
                  {u.displayName} <span className="text-[#a7a7a7]">@{u.username}</span>
                </td>
                <td>
                  <select
                    value={u.role}
                    disabled={u.id === currentUserId}
                    onChange={(e) => updateUser.mutate({ id: u.id, patch: { role: e.target.value } })}
                    className="bg-[#2a2a2a] text-white text-xs rounded px-2 py-1 disabled:opacity-40"
                  >
                    <option value="USER">USER</option>
                    <option value="ARTIST">ARTIST</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
                <td>
                  <button
                    disabled={u.id === currentUserId}
                    onClick={() => updateUser.mutate({ id: u.id, patch: { isBanned: !u.isBanned } })}
                    className={`text-xs px-2 py-1 rounded-full disabled:opacity-40 ${
                      u.isBanned ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400"
                    }`}
                  >
                    {u.isBanned ? "Banned" : "Active"}
                  </button>
                </td>
                <td className="text-[#a7a7a7]">{u.emailVerified ? "Yes" : "No"}</td>
                <td>
                  <button
                    disabled={u.id === currentUserId}
                    onClick={() => {
                      if (confirm(`Delete ${u.username}? This cannot be undone.`)) deleteUser.mutate(u.id);
                    }}
                    className="text-[#a7a7a7] hover:text-red-400 disabled:opacity-30"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

const ContentTab = () => {
  const { data: artists = [] } = useArtists();
  const createSong = useAdminCreateSong();
  const createArtist = useAdminCreateArtist();
  const createAlbum = useAdminCreateAlbum();

  const [artistName, setArtistName] = useState("");
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumArtistId, setAlbumArtistId] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [songArtistId, setSongArtistId] = useState("");
  const [songDuration, setSongDuration] = useState("180");
  const [songAudioUrl, setSongAudioUrl] = useState("");
  const [songGenre, setSongGenre] = useState("");

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="bg-[#181818] rounded-lg p-4">
        <h3 className="text-white font-bold mb-3">New artist</h3>
        <input
          value={artistName}
          onChange={(e) => setArtistName(e.target.value)}
          placeholder="Artist name"
          className="w-full px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm mb-2 outline-none"
        />
        <button
          onClick={() => artistName.trim() && createArtist.mutate({ name: artistName }).then(() => setArtistName(""))}
          className="px-4 py-1.5 bg-green-500 text-black text-sm rounded-full font-semibold"
        >
          Create
        </button>
      </div>

      <div className="bg-[#181818] rounded-lg p-4">
        <h3 className="text-white font-bold mb-3">New album</h3>
        <input
          value={albumTitle}
          onChange={(e) => setAlbumTitle(e.target.value)}
          placeholder="Album title"
          className="w-full px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm mb-2 outline-none"
        />
        <select
          value={albumArtistId}
          onChange={(e) => setAlbumArtistId(e.target.value)}
          className="w-full px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm mb-2 outline-none"
        >
          <option value="">Select artist</option>
          {artists.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        <button
          onClick={() =>
            albumTitle.trim() &&
            albumArtistId &&
            createAlbum
              .mutate({ title: albumTitle, artistId: albumArtistId })
              .then(() => setAlbumTitle(""))
          }
          className="px-4 py-1.5 bg-green-500 text-black text-sm rounded-full font-semibold"
        >
          Create
        </button>
      </div>

      <div className="bg-[#181818] rounded-lg p-4">
        <h3 className="text-white font-bold mb-3">New song</h3>
        <input
          value={songTitle}
          onChange={(e) => setSongTitle(e.target.value)}
          placeholder="Song title"
          className="w-full px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm mb-2 outline-none"
        />
        <select
          value={songArtistId}
          onChange={(e) => setSongArtistId(e.target.value)}
          className="w-full px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm mb-2 outline-none"
        >
          <option value="">Select artist</option>
          {artists.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        <input
          value={songAudioUrl}
          onChange={(e) => setSongAudioUrl(e.target.value)}
          placeholder="Audio URL (e.g. /audio/song1.mp3)"
          className="w-full px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm mb-2 outline-none"
        />
        <div className="flex gap-2 mb-2">
          <input
            value={songDuration}
            onChange={(e) => setSongDuration(e.target.value)}
            placeholder="Duration (sec)"
            type="number"
            className="w-1/2 px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm outline-none"
          />
          <input
            value={songGenre}
            onChange={(e) => setSongGenre(e.target.value)}
            placeholder="Genre"
            className="w-1/2 px-3 py-2 rounded bg-[#2a2a2a] text-white text-sm outline-none"
          />
        </div>
        <button
          onClick={() =>
            songTitle.trim() &&
            songArtistId &&
            songAudioUrl.trim() &&
            createSong
              .mutate({
                title: songTitle,
                artistId: songArtistId,
                audioUrl: songAudioUrl,
                durationMs: Number(songDuration) * 1000,
                genre: songGenre || undefined,
              })
              .then(() => setSongTitle(""))
          }
          className="px-4 py-1.5 bg-green-500 text-black text-sm rounded-full font-semibold"
        >
          Create
        </button>
      </div>
    </div>
  );
};

const PlaylistsTab = () => {
  const [q, setQ] = useState("");
  const { data, isLoading } = useAdminPlaylists({ q });
  const deletePlaylist = useDeleteAdminPlaylist();

  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search playlists..."
        className="w-full max-w-sm px-3 py-2 rounded-full bg-[#2a2a2a] text-white text-sm outline-none mb-4"
      />
      {isLoading ? (
        <p className="text-[#a7a7a7]">Loading...</p>
      ) : (
        data?.playlists.map((pl) => (
          <div key={pl.id} className="flex items-center justify-between py-2 border-b border-[#ffffff0d]">
            <div>
              <p className="text-white text-sm">{pl.title}</p>
              <p className="text-[#a7a7a7] text-xs">
                by {pl.owner.displayName} · {pl._count.songs} songs · {pl.isPublic ? "public" : "private"}
              </p>
            </div>
            <button
              onClick={() => {
                if (confirm(`Delete playlist "${pl.title}"?`)) deletePlaylist.mutate(pl.id);
              }}
              className="text-[#a7a7a7] hover:text-red-400 text-sm"
            >
              Delete
            </button>
          </div>
        ))
      )}
    </div>
  );
};

const ReportsTab = () => {
  const { data, isLoading } = useAdminReports();
  const resolveReport = useResolveReport();

  if (isLoading) return <p className="text-[#a7a7a7]">Loading...</p>;
  if (!data?.reports.length) return <p className="text-[#a7a7a7]">No reports.</p>;

  return (
    <div>
      {data.reports.map((r) => (
        <div key={r.id} className="flex items-center justify-between py-3 border-b border-[#ffffff0d]">
          <div>
            <p className="text-white text-sm">
              {r.targetType} · {r.reason}
            </p>
            <p className="text-[#a7a7a7] text-xs">reported by {r.reporter.displayName}</p>
          </div>
          {r.resolved ? (
            <span className="text-green-400 text-xs">Resolved</span>
          ) : (
            <button
              onClick={() => resolveReport.mutate(r.id)}
              className="text-xs px-3 py-1 bg-green-500 text-black rounded-full font-semibold"
            >
              Resolve
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default AdminPage;
