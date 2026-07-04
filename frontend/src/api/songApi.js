import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/apiClient";

export function useSongs({ q = "", page = 1, pageSize = 20 } = {}) {
  return useQuery({
    queryKey: ["songs", q, page, pageSize],
    queryFn: async () =>
      (await apiClient.get("/songs", { params: { q: q || undefined, page, pageSize } })).data,
    keepPreviousData: true,
  });
}

export function useAlbums({ q = "", page = 1, pageSize = 20 } = {}) {
  return useQuery({
    queryKey: ["albums", q, page, pageSize],
    queryFn: async () =>
      (await apiClient.get("/albums", { params: { q: q || undefined, page, pageSize } })).data,
    keepPreviousData: true,
  });
}

export function useArtists() {
  return useQuery({
    queryKey: ["artists"],
    queryFn: async () => (await apiClient.get("/artists")).data.artists,
  });
}
