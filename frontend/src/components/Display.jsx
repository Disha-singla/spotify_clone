import { lazy, Suspense, useEffect, useRef } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { albumsData } from "../assets/assets";

const DisplayHome    = lazy(() => import("./DisplayHome"));
const DisplayAlbum   = lazy(() => import("./DisplayAlbum"));
const SearchPage     = lazy(() => import("./SearchPage"));
const PlaylistPage   = lazy(() => import("./PlaylistPage"));
const LikedSongsPage = lazy(() => import("./LikedSongsPage"));
const CategoryPage   = lazy(() => import("./CategoryPage"));
const LoginPage          = lazy(() => import("../pages/LoginPage"));
const SignupPage         = lazy(() => import("../pages/SignupPage"));
const ForgotPasswordPage = lazy(() => import("../pages/ForgotPasswordPage"));
const ResetPasswordPage  = lazy(() => import("../pages/ResetPasswordPage"));
const VerifyEmailPage    = lazy(() => import("../pages/VerifyEmailPage"));
const ProfilePage        = lazy(() => import("../pages/ProfilePage"));
const AdminPage          = lazy(() => import("../pages/AdminPage"));

const Display = () => {
  const displayRef = useRef();
  const location   = useLocation();

  const isAlbum = location.pathname.includes("/album/");
  const albumId = isAlbum ? location.pathname.split("/").pop() : "";
  const bgColor = isAlbum ? albumsData[Number(albumId)]?.bgColor ?? "#121212" : "#121212";

  useEffect(() => {
    if (!displayRef.current) return;
    displayRef.current.style.background = isAlbum
      ? `linear-gradient(to bottom, ${bgColor} 0%, #121212 40%)`
      : "#121212";
  }, [isAlbum, bgColor]);

  return (
    <div
      ref={displayRef}
      className="flex-1 rounded-lg text-white overflow-auto min-w-0"
    >
      <div className="min-h-full px-6 pt-4 pb-8">
        <Suspense fallback={<LoadingSkeleton />}>
          <Routes>
            <Route path="/"                 element={<DisplayHome />} />
            <Route path="/album/:id"        element={<DisplayAlbum />} />
            <Route path="/search"           element={<SearchPage />} />
            <Route path="/playlist/:id"     element={<PlaylistPage />} />
            <Route path="/liked"            element={<LikedSongsPage />} />
            <Route path="/category/:id"     element={<CategoryPage />} />
            <Route path="/profile/:username" element={<ProfilePage />} />
            <Route path="/admin"            element={<AdminPage />} />
            <Route path="/login"            element={<LoginPage />} />
            <Route path="/signup"           element={<SignupPage />} />
            <Route path="/forgot-password"  element={<ForgotPasswordPage />} />
            <Route path="/reset-password"   element={<ResetPasswordPage />} />
            <Route path="/verify-email"     element={<VerifyEmailPage />} />
            <Route path="*"                 element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
};

const LoadingSkeleton = () => (
  <div className="animate-pulse p-8">
    <div className="h-8 bg-[#333] rounded w-48 mb-6" />
    <div className="flex gap-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="min-w-[160px]">
          <div className="aspect-square bg-[#333] rounded mb-3" />
          <div className="h-4 bg-[#333] rounded w-3/4 mb-2" />
          <div className="h-3 bg-[#333] rounded w-1/2" />
        </div>
      ))}
    </div>
  </div>
);

const NotFound = () => (
  <div className="flex flex-col items-center justify-center h-64">
    <p className="text-6xl mb-4">🎵</p>
    <p className="text-white text-xl font-bold">Page not found</p>
    <p className="text-[#a7a7a7] mt-2">The page you're looking for doesn't exist.</p>
  </div>
);

export default Display;