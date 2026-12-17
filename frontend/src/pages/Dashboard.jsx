import { useState } from "react";
import Button from "../components/Button";
import { useAuth } from "../hooks/useAuth";

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
};

const cardClass = "rounded-lg border border-[#d9ddd9] bg-white p-6";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
    } catch (error) {
      console.warn("Logout failed:", error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-[#d9ddd9] bg-white px-5 py-3 sm:px-8">
        <div>
          <strong className="text-base font-semibold text-[#2f5139]">
            Notes App
          </strong>
          <p className="text-xs text-[#7a807a]">Personal notebook</p>
        </div>
        <Button
          variant="secondary"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Logging out..." : "Log out"}
        </Button>
      </header>

      <main className="mx-auto grid max-w-3xl gap-5 px-4 py-8 sm:px-6">
        <div>
          <p className="text-sm text-[#6b726b]">Dashboard</p>
          <h1 className="mt-1 text-2xl font-semibold">Welcome, {user.name}</h1>
        </div>

        <section className={cardClass} aria-label="Profile">
          <h2 className="text-lg font-semibold">Profile</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[#6b726b]">Name</dt>
              <dd className="mt-0.5 font-medium">{user.name}</dd>
            </div>
            <div>
              <dt className="text-[#6b726b]">Email</dt>
              <dd className="mt-0.5 font-medium">{user.email}</dd>
            </div>
            {user.createdAt && (
              <div>
                <dt className="text-[#6b726b]">Started on</dt>
                <dd className="mt-0.5 font-medium">
                  {formatDate(user.createdAt)}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className={cardClass} aria-label="Notes">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">Notes</h2>
            <span className="text-xs text-[#7a807a]">Coming soon</span>
          </div>
          <p className="mt-3 text-sm text-[#6b726b]">
            Your notes will appear here.
          </p>
        </section>
      </main>
    </div>
  );
}
