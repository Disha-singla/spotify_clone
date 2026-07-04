import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "../../src/lib/apiClient";
import LoginPage from "../../src/pages/LoginPage";
import { renderWithProviders } from "../utils/renderWithProviders";

describe("LoginPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the login form with email/username, password fields and a submit button", () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByRole("heading", { name: /log in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email or username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
  });

  it("renders links to forgot-password and signup", () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByRole("link", { name: /forgot password/i })).toHaveAttribute(
      "href",
      "/forgot-password"
    );
    expect(screen.getByRole("link", { name: /sign up/i })).toHaveAttribute("href", "/signup");
  });

  it("lets the user type into both fields", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    const emailInput = screen.getByLabelText(/email or username/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    await user.type(emailInput, "someone@example.com");
    await user.type(passwordInput, "supersecret");

    expect(emailInput).toHaveValue("someone@example.com");
    expect(passwordInput).toHaveValue("supersecret");
  });

  it("submits credentials to POST /auth/login and shows a loading state while pending", async () => {
    const postSpy = vi.spyOn(apiClient, "post").mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                data: {
                  accessToken: "tok",
                  user: { id: "u1", email: "someone@example.com", username: "someone", role: "USER" },
                },
              }),
            20
          );
        })
    );

    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/email or username/i), "someone@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "supersecret");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(screen.getByRole("button", { name: /logging in/i })).toBeDisabled();
    expect(postSpy).toHaveBeenCalledWith("/auth/login", {
      emailOrUsername: "someone@example.com",
      password: "supersecret",
    });

    await waitFor(() => expect(screen.queryByText(/logging in/i)).not.toBeInTheDocument());
  });

  it("shows an error message from the API when login fails", async () => {
    vi.spyOn(apiClient, "post").mockRejectedValue({
      response: { data: { error: "Invalid credentials" } },
    });

    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/email or username/i), "someone@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "wrongpassword");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
  });

  it("falls back to a generic error message when the API error has no message", async () => {
    vi.spyOn(apiClient, "post").mockRejectedValue(new Error("network down"));

    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/email or username/i), "someone@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "pw");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(await screen.findByText(/login failed/i)).toBeInTheDocument();
  });
});
