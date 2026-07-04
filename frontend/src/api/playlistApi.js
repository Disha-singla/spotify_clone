import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../lib/apiClient";

export function useUserPlaylists(username) {
  return useQuery({
    queryKey: ["playlists", "user", username],
    queryFn: async () => (await apiClient.get(`/playlists/user/${username}`)).data.playlists,
    enabled: !!username,
  });
}

export function usePlaylist(id) {
  return useQuery({
    queryKey: ["playlists", id],
    queryFn: async () => (await apiClient.get(`/playlists/${id}`)).data.playlist,
    enabled: !!id,
  });
}

export function useCreatePlaylist(username) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ title, description, isPublic }) =>
      (await apiClient.post("/playlists", { title, description, isPublic })).data.playlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists", "user", username] });
    },
  });
}

export function useUpdatePlaylist(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch) => (await apiClient.patch(`/playlists/${id}`, patch)).data.playlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists", id] });
      queryClient.invalidateQueries({ queryKey: ["playlists", "user"] });
    },
  });
}

export function useDeletePlaylist(username) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => apiClient.delete(`/playlists/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists", "user", username] });
    },
  });
}

export function useAddSongToPlaylist(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (songId) => (await apiClient.post(`/playlists/${id}/songs`, { songId })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists", id] });
      queryClient.invalidateQueries({ queryKey: ["playlists", "user"] });
    },
  });
}

export function useRemoveSongFromPlaylist(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (songId) => apiClient.delete(`/playlists/${id}/songs/${songId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists", id] });
      queryClient.invalidateQueries({ queryKey: ["playlists", "user"] });
    },
  });
}

export function useReorderPlaylist(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (songIds) => apiClient.put(`/playlists/${id}/songs/order`, { songIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists", id] });
    },
  });
}

export function useUploadPlaylistCover(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file) => {
      const form = new FormData();
      form.append("cover", file);
      return (await apiClient.post(`/playlists/${id}/cover`, form)).data.playlist;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists", id] });
    },
  });
}
