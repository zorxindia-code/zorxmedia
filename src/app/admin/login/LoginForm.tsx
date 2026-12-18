"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/admin/_actions/auth";
import { Button, Field } from "@/components/studio/ui";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null, email: "" });
  return (
    <form action={action} className="zs-grid" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <input className="zs-input" name="email" type="email" autoComplete="username" required defaultValue={state.email} autoFocus aria-invalid={Boolean(state.error) || undefined} />
      </Field>
      <Field label="Password">
        <input className="zs-input" name="password" type="password" autoComplete="current-password" required aria-invalid={Boolean(state.error) || undefined} />
      </Field>
      {state.error && (
        <p className="zs-note is-error" role="alert">
          {state.error}
        </p>
      )}
      <Button type="submit" tone="primary" busy={pending}>
        Sign in
      </Button>
    </form>
  );
}
