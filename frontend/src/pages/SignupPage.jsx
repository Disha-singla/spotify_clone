import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSignup } from "../api/authApi";

const SignupPage = () => {
  const navigate = useNavigate();
  const signup = useSignup();

  const [form, setForm] = useState({ email: "", username: "", displayName: "", password: "" });
  const [clientError, setClientError] = useState("");

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setClientError("");

    if (form.password.length < 8) {
      setClientError("Password must be at least 8 characters.");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(form.username)) {
      setClientError("Username may only contain letters, numbers, and underscores.");
      return;
    }

    try {
      await signup.mutateAsync(form);
      navigate("/", { replace: true });
    } catch {
      // surfaced via signup.isError below
    }
  };

  const serverFieldErrors = signup.error?.response?.data?.details;

  return (
    <div className="min-h-full flex items-center justify-center py-16">
      <div className="w-full max-w-sm bg-[#181818] rounded-xl p-8">
        <h1 className="text-white text-2xl font-bold mb-6 text-center">Sign up for free</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label="Email" value={form.email} onChange={update("email")} type="email" required />
          <Field label="Username" value={form.username} onChange={update("username")} required />
          <Field label="Display name" value={form.displayName} onChange={update("displayName")} required />
          <Field label="Password" value={form.password} onChange={update("password")} type="password" required />

          {clientError && <p className="text-red-400 text-sm">{clientError}</p>}
          {signup.isError && !clientError && (
            <p className="text-red-400 text-sm">
              {signup.error?.response?.data?.error || "Signup failed."}
            </p>
          )}
          {serverFieldErrors &&
            Object.entries(serverFieldErrors).map(([field, msgs]) => (
              <p key={field} className="text-red-400 text-xs">
                {field}: {msgs.join(", ")}
              </p>
            ))}

          <button
            type="submit"
            disabled={signup.isPending}
            className="mt-2 px-4 py-2.5 bg-green-500 text-black rounded-full font-semibold hover:bg-green-400 disabled:opacity-50"
          >
            {signup.isPending ? "Creating account…" : "Sign up"}
          </button>
        </form>

        <p className="text-[#a7a7a7] text-sm text-center mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-white underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

const Field = ({ label, ...props }) => (
  <div>
    <label className="text-[#a7a7a7] text-xs">{label}</label>
    <input
      {...props}
      className="w-full mt-1 px-3 py-2 rounded-md bg-[#2a2a2a] text-white outline-none focus:ring-1 focus:ring-green-500"
    />
  </div>
);

export default SignupPage;
