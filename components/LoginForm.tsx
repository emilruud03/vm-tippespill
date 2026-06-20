"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/actions/app-actions";
import { publicLoginOptions } from "@/lib/login-options";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, { error: null });

  return (
    <form action={formAction} className="card grid gap-4">
      <div>
        <label className="label" htmlFor="login_name">
          Navn
        </label>
        <select
          id="login_name"
          name="login_name"
          defaultValue="emil"
          className="input mt-1"
          required
        >
          {publicLoginOptions.map((option) => (
            <option key={option.loginName} value={option.loginName}>
              {option.displayName}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="password">
          Passord
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="input mt-1"
          autoComplete="current-password"
          required
        />
      </div>

      {state.error ? (
        <p className="rounded-md bg-brick/10 px-3 py-2 text-sm text-brick">{state.error}</p>
      ) : null}

      <button className="button w-full" disabled={isPending}>
        {isPending ? "Logger inn..." : "Logg inn"}
      </button>
    </form>
  );
}
