import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthProvider from "../../src/context/authContext.jsx";
import { useAuth } from "../../src/hooks/useAuth";
import { json, user } from "../helpers";

function Probe() {
  const { user: current, signIn } = useAuth();
  return (
    <>
      <p data-testid="state">
        {current ? `user:${current.name}` : "anonymous"}
      </p>
      <button onClick={() => signIn({ email: "a@b.co", password: "x" })}>
        sign in
      </button>
    </>
  );
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

describe("AuthProvider token sync", () => {
  it("does not call /auth/me after sign in", async () => {
    global.fetch = jest.fn(() => json(200, { user, token: "t" }));
    renderProvider();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "sign in" }));

    expect(await screen.findByText("user:Alvina")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("logs out when another tab clears storage", async () => {
    localStorage.setItem("token", "saved");
    global.fetch = jest.fn(() => json(200, { user }));
    renderProvider();
    await screen.findByText("user:Alvina");

    act(() => {
      localStorage.clear();
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });

    expect(screen.getByTestId("state")).toHaveTextContent("anonymous");
  });
});
