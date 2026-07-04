import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { apiClient, onAuthEvent, refreshAccessToken } from "../lib/apiClient";
import { clearUser, setAuthLoading, setUser } from "../store/authSlice";

const AuthBootstrap = ({ children }) => {
  const dispatch = useDispatch();

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      dispatch(setAuthLoading());
      try {
        await refreshAccessToken();
        const { data } = await apiClient.get("/auth/me");
        if (!cancelled) dispatch(setUser(data.user));
      } catch {
        if (!cancelled) dispatch(clearUser());
      }
    }

    bootstrap();

    const unsubscribe = onAuthEvent((event) => {
      if (event === "logout") dispatch(clearUser());
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return children;
};

export default AuthBootstrap;
