import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { apiClient } from "../lib/apiClient";
import { setAccessToken } from "../lib/tokenHolder";
import { clearUser, setUser } from "../store/authSlice";

export function useMe(options = {}) {
  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => (await apiClient.get("/auth/me")).data.user,
    retry: false,
    ...options,
  });
}

export function useSignup() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, username, password, displayName }) =>
      (await apiClient.post("/auth/signup", { email, username, password, displayName })).data,
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      dispatch(setUser(data.user));
      queryClient.setQueryData(["auth", "me"], data.user);
    },
  });
}

export function useLogin() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ emailOrUsername, password }) =>
      (await apiClient.post("/auth/login", { emailOrUsername, password })).data,
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      dispatch(setUser(data.user));
      queryClient.setQueryData(["auth", "me"], data.user);
    },
  });
}

export function useLogout() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => apiClient.post("/auth/logout"),
    onSettled: () => {
      setAccessToken(null);
      dispatch(clearUser());
      queryClient.clear();
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email) => apiClient.post("/auth/forgot-password", { email }),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ token, newPassword }) =>
      apiClient.post("/auth/reset-password", { token, newPassword }),
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (token) => apiClient.post("/auth/verify-email", { token }),
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: async (email) => apiClient.post("/auth/resend-verification", { email }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async ({ currentPassword, newPassword }) =>
      apiClient.patch("/auth/password", { currentPassword, newPassword }),
  });
}
