import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/apiClient";

export function useSimilarSongs(songId, enabled = true) {
  return useQuery({
    queryKey: ["recommendations", "similar-songs", songId],
    queryFn: async () => (await apiClient.get(`/recommendations/songs/${songId}/similar`)).data.songs,
    enabled: enabled && !!songId,
  });
}

export function useSimilarArtists(artistId, enabled = true) {
  return useQuery({
    queryKey: ["recommendations", "similar-artists", artistId],
    queryFn: async () => (await apiClient.get(`/recommendations/artists/${artistId}/similar`)).data.artists,
    enabled: enabled && !!artistId,
  });
}

export function useForYou(enabled = true) {
  return useQuery({
    queryKey: ["recommendations", "for-you"],
    queryFn: async () => (await apiClient.get("/recommendations/for-you")).data,
    enabled,
  });
}
