import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../lib/apiClient";

export function useLikedSongs(enabled = true) {
  return useQuery({
    queryKey: ["library", "songs"],
    queryFn: async () => (await apiClient.get("/library/songs")).data.songs,
    enabled,
  });
}

export function useLikeSong() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (songId) => apiClient.put(`/library/songs/${songId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library", "songs"] }),
  });
}

export function useUnlikeSong() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (songId) => apiClient.delete(`/library/songs/${songId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library", "songs"] }),
  });
}

export function useSavedAlbums(enabled = true) {
  return useQuery({
    queryKey: ["library", "albums"],
    queryFn: async () => (await apiClient.get("/library/albums")).data.albums,
    enabled,
  });
}

export function useSaveAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (albumId) => apiClient.put(`/library/albums/${albumId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library", "albums"] }),
  });
}

export function useUnsaveAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (albumId) => apiClient.delete(`/library/albums/${albumId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library", "albums"] }),
  });
}

export function useFollowedArtists(enabled = true) {
  return useQuery({
    queryKey: ["library", "artists"],
    queryFn: async () => (await apiClient.get("/library/artists")).data.artists,
    enabled,
  });
}

export function useHistory(enabled = true) {
  return useQuery({
    queryKey: ["library", "history"],
    queryFn: async () => (await apiClient.get("/library/history")).data.history,
    enabled,
  });
}

export function useRecordHistory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (songId) => apiClient.post("/library/history", { songId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library", "history"] }),
  });
}
