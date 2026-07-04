import { useState } from "react";
import { Link } from "react-router-dom";
import { useForgotPassword } from "../api/authApi";

const ForgotPasswordPage = () => {
  const forgotPassword = useForgotPassword();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await forgotPassword.mutateAsync(email);
    setSubmitted(true); // Always show success — never reveal whether the email exists.
  };

  return (
    <div className="min-h-full flex items-center justify-center py-16">
      <div className="w-full max-w-sm bg-[#181818] rounded-xl p-8">
        <h1 className="text-white text-2xl font-bold mb-2 text-center">Reset your password</h1>

        {submitted ? (
          <p className="text-[#a7a7a7] text-sm text-center mt-4">
            If an account exists for <span className="text-white">{email}</span>, we've sent a
            password reset link. Check your inbox.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-6">
            <div>
              <label className="text-[#a7a7a7] text-xs">Email</label>
              <input
                autoFocus
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full mt-1 px-3 py-2 rounded-md bg-[#2a2a2a] text-white outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>

            <button
              type="submit"
              disabled={forgotPassword.isPending}
              className="mt-2 px-4 py-2.5 bg-green-500 text-black rounded-full font-semibold hover:bg-green-400 disabled:opacity-50"
            >
              {forgotPassword.isPending ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="text-[#a7a7a7] text-sm text-center mt-6">
          <Link to="/login" className="text-white underline">
            Back to log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
