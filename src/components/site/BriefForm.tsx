"use client";

import { useState, type FormEvent } from "react";
import { contact, services } from "@/lib/content/site";

/** Opens the visitor's mail app once an address is set. Until then it copies the brief. */
export function BriefForm() {
  const [status, setStatus] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const brief = [`Name: ${data.get("name")}`, `Interested in: ${data.getAll("service").join(", ") || "Not sure yet"}`, "", String(data.get("idea"))].join("\n");
    if (contact.email) {
      location.href = `mailto:${contact.email}?subject=${encodeURIComponent("New project")}&body=${encodeURIComponent(brief)}`;
      return;
    }
    try {
      await navigator.clipboard.writeText(brief);
      setStatus("Copied. Nothing has been sent: our contact address is coming soon.");
    } catch {
      setStatus("Your browser blocked copying. Select the text and copy it by hand.");
    }
  };
  return (
    <form onSubmit={submit} className="zx-form">
      <label>
        Your name
        <input name="name" autoComplete="name" required />
      </label>
      <fieldset>
        <legend>What do you need?</legend>
        {services.map((s) => (
          <label key={s.slug} className="zx-chip">
            <input type="checkbox" name="service" value={s.name} />
            <span>{s.name}</span>
          </label>
        ))}
      </fieldset>
      <label>
        The idea so far
        <textarea name="idea" rows={3} required />
      </label>
      <button type="submit" className="zx-button">
        {contact.email ? "Email this brief" : "Copy this brief"}
      </button>
      <p role="status" className="min-h-6 text-muted">
        {status}
      </p>
    </form>
  );
}
