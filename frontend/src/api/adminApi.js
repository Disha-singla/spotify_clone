import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../lib/apiClient";

export function useAdminAnalytics(enabled = true) {
  return useQuery({
    queryKey: ["admin", "analytics"],
    queryFn: async () => (await apiClient.get("/admin/analytics")).data,
    enabled,
  });
}

export function useAdminUsers({ q = "", page = 1, pageSize = 20 } = {}, enabled = true) {
  return useQuery({
    queryKey: ["admin", "users", q, page, pageSize],
    queryFn: async () =>
      (await apiClient.get("/admin/users", { params: { q: q || undefined, page, pageSize } })).data,
    enabled,
    keepPreviousData: true,
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }) => (await apiClient.patch(`/admin/users/${id}`, patch)).data.user,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useDeleteAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/users/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useAdminPlaylists({ q = "", page = 1, pageSize = 20 } = {}, enabled = true) {
  return useQuery({
    queryKey: ["admin", "playlists", q, page, pageSize],
    queryFn: async () =>
      (await apiClient.get("/admin/playlists", { params: { q: q || undefined, page, pageSize } })).data,
    enabled,
    keepPreviousData: true,
  });
}

export function useDeleteAdminPlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/playlists/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "playlists"] }),
  });
}

export function useAdminReports(enabled = true) {
  return useQuery({
    queryKey: ["admin", "reports"],
    queryFn: async () => (await apiClient.get("/admin/reports")).data,
    enabled,
  });
}

export function useResolveReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => apiClient.patch(`/admin/reports/${id}/resolve`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "reports"] }),
  });
}

export function useAdminCreateSong() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => (await apiClient.post("/admin/songs", data)).data.song,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["songs"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
    },
  });
}

export function useAdminDeleteSong() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/songs/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["songs"] }),
  });
}

export function useAdminCreateArtist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => (await apiClient.post("/admin/artists", data)).data.artist,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useAdminCreateAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => (await apiClient.post("/admin/albums", data)).data.album,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["albums"] }),
  });
}
