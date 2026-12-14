"use client";

import { useActionState } from "react";
import { AlertCircle, Lock } from "lucide-react";
import { findGroupByCode, type FormState } from "@/lib/actions";

export function JoinCodeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(findGroupByCode, null);
  return (
    <form action={action} className="card flex flex-col gap-3">
      <p className="flex items-center gap-2 font-extrabold">
        <Lock className="size-4 text-cerise" /> Tu as un code ?
      </p>
      <label className="flex flex-col">
        <span className="label">Code du groupe</span>
        <input
          key={state?.value ?? ""}
          defaultValue={state?.value}
          name="code"
          placeholder="NOEL-7K2"
          autoCapitalize="characters"
          autoComplete="off"
          className={`input font-mono uppercase tracking-wider ${state?.error ? "input-error" : ""}`}
        />
      </label>
      {state?.error && (
        <p className="error-text flex items-center gap-1.5" role="alert">
          <AlertCircle className="size-4" /> {state.error}
        </p>
      )}
      <button className="btn-outline" disabled={pending}>
        {pending ? "Recherche…" : "Rejoindre"}
      </button>
    </form>
  );
}
