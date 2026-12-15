import type { Metadata } from "next";
import { Media } from "@/components/media/Media";
import { BriefForm } from "@/components/site/BriefForm";
import { CycleWord } from "@/components/site/Cycle";
import { contact } from "@/lib/content/site";

export const metadata: Metadata = { title: "Contact", description: "Tell ZORX Media what you want to make." };

const rows = [
  { name: "Email", value: contact.email, href: contact.email && `mailto:${contact.email}` },
  { name: "Instagram", value: contact.instagram, href: contact.instagram },
  { name: "LinkedIn", value: contact.linkedin, href: contact.linkedin },
  { name: "Studio", value: contact.location, href: null },
];

export default function Page() {
  return (
    <main className="zx-wrap zx-contact">
      <div>
        <h1 className="zx-display text-[length:var(--text-d2)]">
          <span className="sr-only">Let&apos;s make it move</span>
          <span aria-hidden>Let&apos;s make it</span>
          <CycleWord words={["move", "loud", "count", "last"]} />
        </h1>
        <dl className="zx-rows2">
          {rows.map((r) => (
            <div key={r.name}>
              <dt>{r.name}</dt>
              <dd>{r.value ? r.href ? <a href={r.href}>{r.value}</a> : r.value : <span className="text-muted">Coming soon</span>}</dd>
            </div>
          ))}
        </dl>
        <BriefForm />
      </div>
      <div className="zx-contact__frame">
        <Media folder="site/contact" tall motion="visible" eager sizes="(min-width: 900px) 40vw, 100vw" className="size-full" />
      </div>
    </main>
  );
}
