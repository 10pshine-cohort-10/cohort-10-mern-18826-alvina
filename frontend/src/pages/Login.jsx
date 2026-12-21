import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import FormError from "../components/FormError";
import TextField from "../components/TextField";
import { useAuth } from "../hooks/useAuth";
import { validateLogin } from "../utils/validators";
import { ApiError } from "../api/client";

export default function Login() {
  const { signIn } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setErrors([]);
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problems = validateLogin(form);
    if (problems.length > 0) {
      setErrors(problems);
      return;
    }

    setErrors([]);
    setSubmitting(true);
    try {
      await signIn({ email: form.email.trim(), password: form.password });
      // Login ke baad GuestRoute khud dashboard par bhej deta hai
    } catch (err) {
      setErrors(
        err instanceof ApiError && err.errors?.length
          ? err.errors
          : [err.message],
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-lg border border-[#d9ddd9] bg-white shadow-sm md:grid-cols-2">
        <div className="relative hidden min-h-[560px] md:block">
          <img
            src="https://images.unsplash.com/photo-1503551723145-6c040742065b-v2?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="A notebook and pen on a desk"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#24382c]/35" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white">
            <p className="text-lg font-semibold">Notes App</p>
            <p className="mt-1 text-sm text-white/85">
              A simple place for your thoughts and plans.
            </p>
          </div>
        </div>

        <div className="flex items-center p-6 sm:p-10">
          <form onSubmit={handleSubmit} noValidate className="w-full">
            <div className="mb-7">
              <p className="text-lg font-semibold text-[#2f5139] md:hidden">
                Notes App
              </p>
              <h1 className="mt-2 text-xl font-semibold text-[#20251f]">
                Log in
              </h1>
              <p className="mt-1 text-sm text-[#6b726b]">
                Enter your account details to continue.
              </p>
            </div>

            <FormError errors={errors} />

            <TextField
              id="email"
              name="email"
              type="email"
              label="Email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
            />
            <TextField
              id="password"
              name="password"
              type="password"
              label="Password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
            />

            <Button type="submit" disabled={submitting} className="mt-6 w-full">
              {submitting ? "Logging in..." : "Log in"}
            </Button>

            <p className="mt-5 text-center text-sm text-[#6b726b]">
              New here?{" "}
              <Link
                to="/register"
                className="font-medium text-[#2f5139] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
