"use client";

import { useMemo, useState, useTransition } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function ChangePasswordForm() {
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      setMessage(null);
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setMessage("Passordet ble ikke endret. Prøv et sterkere passord.");
        return;
      }

      setPassword("");
      setMessage("Passordet er endret.");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="card grid gap-3">
      <div>
        <label className="label" htmlFor="newPassword">
          Nytt passord
        </label>
        <input
          id="newPassword"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="input mt-1"
          minLength={6}
          required
        />
      </div>
      {message ? <p className="rounded-md bg-ink/5 px-3 py-2 text-sm text-ink/70">{message}</p> : null}
      <button className="button w-full sm:w-auto sm:justify-self-start" disabled={isPending}>
        {isPending ? "Lagrer..." : "Endre passord"}
      </button>
    </form>
  );
}
