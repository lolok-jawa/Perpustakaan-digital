"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { loginAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const INITIAL: ActionState = { ok: false, message: "" };

export default function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL);

  return (
    <form action={formAction} className="space-y-3.5">
      <input type="hidden" name="next" value={next} />

      <input
        name="username"
        type="text"
        required
        autoComplete="username"
        autoCapitalize="none"
        placeholder="Username"
        aria-label="Username"
        className="h-[54px] w-full rounded-2xl bg-[#f8efe3] px-4 text-[15px] text-ink outline-none transition-shadow placeholder:text-[#8a8078] focus:ring-2 focus:ring-maroon/25"
      />

      <input
        name="password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="Password"
        aria-label="Password"
        className="h-[54px] w-full rounded-2xl bg-[#f8efe3] px-4 text-[15px] text-ink outline-none transition-shadow placeholder:text-[#8a8078] focus:ring-2 focus:ring-maroon/25"
      />

      {state.message && (
        <p
          role="alert"
          className="rounded-xl bg-maroon-soft px-4 py-2.5 text-[13px] font-medium text-maroon-dark"
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-maroon text-[16px] font-semibold text-white transition-colors hover:bg-maroon-dark active:scale-[0.99] disabled:opacity-70"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? "Memproses..." : "Masuk"}
      </button>
    </form>
  );
}
