import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useResetPassword } from "../api/authApi";

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const resetPassword = useResetPassword();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [clientError, setClientError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setClientError("");

    if (newPassword.length < 8) {
      setClientError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirm) {
      setClientError("Passwords don't match.");
      return;
    }

    try {
      await resetPassword.mutateAsync({ token, newPassword });
      setDone(true);
      setTimeout(() => navigate("/login", { replace: true }), 2000);
    } catch {
      // surfaced via resetPassword.isError
    }
  };

  if (!token) {
    return (
      <div className="min-h-full flex items-center justify-center py-16">
        <div className="w-full max-w-sm bg-[#181818] rounded-xl p-8 text-center">
          <p className="text-white">This reset link is missing a token.</p>
          <Link to="/forgot-password" className="text-green-400 underline text-sm mt-4 inline-block">
            Request a new one
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex items-center justify-center py-16">
      <div className="w-full max-w-sm bg-[#181818] rounded-xl p-8">
        <h1 className="text-white text-2xl font-bold mb-6 text-center">Choose a new password</h1>

        {done ? (
          <p className="text-green-400 text-sm text-center">
            Password updated. Redirecting to log in…
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="text-[#a7a7a7] text-xs">New password</label>
              <input
                autoFocus
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-md bg-[#2a2a2a] text-white outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="text-[#a7a7a7] text-xs">Confirm password</label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-md bg-[#2a2a2a] text-white outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>

            {clientError && <p className="text-red-400 text-sm">{clientError}</p>}
            {resetPassword.isError && !clientError && (
              <p className="text-red-400 text-sm">
                {resetPassword.error?.response?.data?.error ||
                  "This link may have expired. Request a new one."}
              </p>
            )}

            <button
              type="submit"
              disabled={resetPassword.isPending}
              className="mt-2 px-4 py-2.5 bg-green-500 text-black rounded-full font-semibold hover:bg-green-400 disabled:opacity-50"
            >
              {resetPassword.isPending ? "Saving…" : "Reset password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
