import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import FormError from "../components/FormError";
import TextField from "../components/TextField";
import { useAuth } from "../hooks/useAuth";
import { validateRegister } from "../utils/validators";
import { ApiError } from "../api/client";

export default function Register() {
  const { signUp } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setErrors([]);
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problems = validateRegister(form);
    if (problems.length > 0) {
      setErrors(problems);
      return;
    }

    setErrors([]);
    setSubmitting(true);
    try {
      await signUp({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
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
        <div className="flex items-center p-6 sm:p-10">
          <form onSubmit={handleSubmit} noValidate className="w-full">
            <div className="mb-7">
              <p className="text-lg font-semibold text-[#2f5139] md:hidden">
                Notes App
              </p>
              <h1 className="mt-2 text-xl font-semibold text-[#20251f]">
                Create account
              </h1>
              <p className="mt-1 text-sm text-[#6b726b]">
                Fill in your details to get started.
              </p>
            </div>

            <FormError errors={errors} />

            <div className="grid">
              <TextField
                id="name"
                name="name"
                type="text"
                label="Name"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
              />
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
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
              />
              <TextField
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                label="Confirm password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
              />
            </div>

            <Button type="submit" disabled={submitting} className="mt-6 w-full">
              {submitting ? "Creating account..." : "Create account"}
            </Button>

            <p className="mt-5 text-center text-sm text-[#6b726b]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-medium text-[#2f5139] hover:underline"
              >
                Log in
              </Link>
            </p>
          </form>
        </div>

        <div className="relative hidden min-h-[560px] md:block">
          <img
            src="https://images.unsplash.com/photo-1503551723145-6c040742065b-v2?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="A notebook and pen on a desk"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#24382c]/35" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white">
            <p className="text-lg font-semibold">Make space for your ideas</p>
            <p className="mt-1 text-sm text-white/85">
              Keep your notes, reminders, and plans in one place.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
