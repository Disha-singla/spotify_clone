import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useVerifyEmail } from "../api/authApi";

const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const verifyEmail = useVerifyEmail();
  const token = searchParams.get("token") || "";
  const [state, setState] = useState(token ? "verifying" : "error");
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;

    verifyEmail
      .mutateAsync(token)
      .then(() => setState("success"))
      .catch(() => setState("error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="min-h-full flex items-center justify-center py-16">
      <div className="w-full max-w-sm bg-[#181818] rounded-xl p-8 text-center">
        {state === "verifying" && <p className="text-white">Verifying your email…</p>}

        {state === "success" && (
          <>
            <p className="text-green-400 text-lg font-semibold mb-2">Email verified 🎉</p>
            <Link to="/" className="text-white underline text-sm">
              Go to your library
            </Link>
          </>
        )}

        {state === "error" && (
          <>
            <p className="text-red-400 mb-2">This verification link is invalid or expired.</p>
            <p className="text-[#a7a7a7] text-sm">
              You can request a new one from your account settings.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailPage;
