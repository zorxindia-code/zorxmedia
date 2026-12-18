"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { logout } from "@/app/admin/_actions/auth";
import { Icon, type IconName } from "./ui";

const NAV: { href: string; label: string; icon: IconName; admin?: boolean }[] = [
  { href: "/admin", label: "Overview", icon: "home" },
  { href: "/admin/projects", label: "Projects", icon: "grid" },
  { href: "/admin/featured", label: "Featured Projects", icon: "star" },
  { href: "/admin/bts", label: "Behind the Scenes", icon: "camera" },
  { href: "/admin/services", label: "Services", icon: "layers" },
  { href: "/admin/showreel", label: "Showreel", icon: "film" },
  { href: "/admin/media", label: "Media Library", icon: "image" },
  { href: "/admin/team", label: "Team", icon: "users" },
  { href: "/admin/settings", label: "Settings", icon: "cog" },
];

export function Shell({ user, children }: { user: { name: string; email: string; role: "admin" | "editor"; canPublish: boolean }; children: ReactNode }) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (v: boolean) => setOpenOn(v ? path : null);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));
  const brand = (
    <img src="/LOGO/ZORX-media-logo.png" alt="ZORX Media" />
  );
  return (
    <div className="zs-shell" data-open={open || undefined}>
      <header className="zs-top">
        {brand}
        <button type="button" className="zs-btn is-small" aria-expanded={open} aria-controls="zs-side" onClick={() => setOpen(!open)}>
          <Icon name="menu" /> Menu
        </button>
      </header>
      <nav id="zs-side" className="zs-side" aria-label="Content Studio">
        <div className="zs-brand">
          {brand}
          <span>CONTENT STUDIO</span>
        </div>
        <div className="zs-nav">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}>
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
          <hr />
          <a href="/" target="_blank" rel="noopener">
            <Icon name="external" />
            View Website
          </a>
          <form action={logout}>
            <button type="submit">
              <Icon name="logout" />
              Logout
            </button>
          </form>
        </div>
        <div className="zs-who">
          <strong>{user.name}</strong>
          <span className="zs-muted">
            {user.role === "admin" ? "Administrator" : user.canPublish ? "Editor, can publish" : "Content editor"}
          </span>
        </div>
      </nav>
      <main id="page" className="zs-main">
        {children}
      </main>
    </div>
  );
}
