import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMutation } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { apiClient } from "../lib/apiClient";
import { useUserPlaylists } from "../api/playlistApi";

const useProfile = (username) =>
  useQuery({
    queryKey: ["profile", username],
    queryFn: async () => (await apiClient.get(`/users/${username}`)).data.user,
    enabled: !!username,
  });

const useFollowToggle = (username) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (isFollowing) =>
      isFollowing
        ? apiClient.delete(`/users/${username}/follow`)
        : apiClient.post(`/users/${username}/follow`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["profile", username] }),
  });
};

const ProfilePage = () => {
  const { username } = useParams();
  const { user: currentUser } = useSelector((s) => s.auth);
  const { data: profile, isLoading, isError } = useProfile(username);
  const { data: playlists } = useUserPlaylists(username);
  const followToggle = useFollowToggle(username);

  if (isLoading) return <div className="text-white p-8">Loading profile…</div>;
  if (isError || !profile) return <div className="text-white p-8">User not found.</div>;

  return (
    <div>
      <div className="flex items-end gap-6 mt-10">
        <div className="w-40 h-40 rounded-full bg-[#8a2be2] flex items-center justify-center text-white text-5xl font-bold overflow-hidden flex-shrink-0">
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt={profile.displayName} className="w-full h-full object-cover" />
          ) : (
            profile.displayName?.[0]?.toUpperCase()
          )}
        </div>
        <div>
          <p className="text-sm text-[#a7a7a7]">Profile</p>
          <h1 className="text-5xl font-bold text-white">{profile.displayName}</h1>
          {profile.bio && <p className="text-[#a7a7a7] mt-2 max-w-md">{profile.bio}</p>}
          <p className="text-[#a7a7a7] text-sm mt-2">
            {profile.followerCount} followers · {profile.followingCount} following ·{" "}
            {profile.playlistCount} playlists
          </p>

          {!profile.isSelf && currentUser && (
            <button
              onClick={() => followToggle.mutate(profile.isFollowing)}
              disabled={followToggle.isPending}
              className={`mt-4 px-6 py-2 rounded-full text-sm font-semibold border ${
                profile.isFollowing
                  ? "border-white text-white hover:border-red-400 hover:text-red-400"
                  : "bg-white text-black border-white"
              }`}
            >
              {profile.isFollowing ? "Following" : "Follow"}
            </button>
          )}
        </div>
      </div>

      <h2 className="text-white text-xl font-bold mt-10 mb-4">Public Playlists</h2>
      {!playlists?.length ? (
        <p className="text-[#a7a7a7]">No public playlists yet.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {playlists.map((pl) => (
            <Link
              key={pl.id}
              to={`/playlist/${pl.id}`}
              className="bg-[#181818] hover:bg-[#282828] rounded-lg p-4 transition-colors"
            >
              <div
                className="aspect-square rounded mb-3 flex items-center justify-center"
                style={{
                  background: pl.coverUrl
                    ? `url(${pl.coverUrl}) center/cover`
                    : "linear-gradient(135deg,#3a3a3a,#1a1a1a)",
                }}
              >
                {!pl.coverUrl && <span className="text-3xl opacity-40">🎵</span>}
              </div>
              <p className="text-white text-sm font-medium truncate">{pl.title}</p>
              <p className="text-[#a7a7a7] text-xs">{pl._count?.songs ?? 0} songs</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
