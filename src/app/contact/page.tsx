import type { Metadata } from "next";
import { Media } from "@/components/media/Media";
import { BriefForm } from "@/components/site/BriefForm";
import { InstagramLink, OfficeLink, ParentLink, PhoneLink } from "@/components/site/ContactLinks";
import { CycleWord } from "@/components/site/Cycle";
import { contact } from "@/lib/content/site";

export const metadata: Metadata = { title: "Contact", description: `Call ZORX Media on ${contact.phone.label}, or visit us at Emarat Atrium, Sheikh Zayed Road, Dubai.` };

const rows = [
  ...(contact.email ? [{ name: "Email", value: <a href={`mailto:${contact.email}`} className="zx-out">{contact.email}</a> }] : []),
  { name: "Phone", value: <PhoneLink /> },
  { name: contact.office.name, value: <OfficeLink /> },
  { name: "Instagram", value: <InstagramLink /> },
  { name: "Parent company", value: <ParentLink /> },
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
              <dd>{r.value}</dd>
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
