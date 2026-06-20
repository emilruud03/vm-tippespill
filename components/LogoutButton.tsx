"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function LogoutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      className="button-secondary"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await createBrowserSupabaseClient().auth.signOut();
          router.push("/login");
          router.refresh();
        });
      }}
    >
      Logg ut
    </button>
  );
}
