import { createSlice } from "@reduxjs/toolkit";

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null, // { id, email, username, displayName, avatarUrl, role }
    status: "idle", // 'idle' | 'loading' | 'authenticated' | 'unauthenticated'
  },
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
      state.status = "authenticated";
    },
    clearUser: (state) => {
      state.user = null;
      state.status = "unauthenticated";
    },
    setAuthLoading: (state) => {
      state.status = "loading";
    },
  },
});

export const { setUser, clearUser, setAuthLoading } = authSlice.actions;
export default authSlice.reducer;
