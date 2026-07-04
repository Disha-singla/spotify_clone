import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLogin } from "../api/authApi";

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();

  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");

  const from = location.state?.from || "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login.mutateAsync({ emailOrUsername, password });
      navigate(from, { replace: true });
    } catch {
      // error surfaced below via login.isError
    }
  };

  return (
    <div className="min-h-full flex items-center justify-center py-16">
      <div className="w-full max-w-sm bg-[#181818] rounded-xl p-8">
        <h1 className="text-white text-2xl font-bold mb-6 text-center">Log in</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="emailOrUsername" className="text-[#a7a7a7] text-xs">Email or username</label>
            <input
              id="emailOrUsername"
              autoFocus
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-md bg-[#2a2a2a] text-white outline-none focus:ring-1 focus:ring-green-500"
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center">
              <label htmlFor="password" className="text-[#a7a7a7] text-xs">Password</label>
              <Link to="/forgot-password" className="text-xs text-green-400 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-md bg-[#2a2a2a] text-white outline-none focus:ring-1 focus:ring-green-500"
              required
            />
          </div>

          {login.isError && (
            <p className="text-red-400 text-sm">
              {login.error?.response?.data?.error || "Login failed. Check your credentials."}
            </p>
          )}

          <button
            type="submit"
            disabled={login.isPending}
            className="mt-2 px-4 py-2.5 bg-green-500 text-black rounded-full font-semibold hover:bg-green-400 disabled:opacity-50"
          >
            {login.isPending ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p className="text-[#a7a7a7] text-sm text-center mt-6">
          Don't have an account?{" "}
          <Link to="/signup" className="text-white underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
