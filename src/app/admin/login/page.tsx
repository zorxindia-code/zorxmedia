import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/cms/auth";
import { dbConfigured } from "@/lib/cms/env";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentUser()) redirect("/admin");
  const { next = "" } = await searchParams;
  return (
    <main id="page" className="zs-login">
      <div className="zs-login__box">
        
        <img src="/LOGO/ZORX-media-logo.png" alt="ZORX Media" />
        <div>
          <p className="zs-login__mark">ZORX CONTENT STUDIO</p>
          <h1>Sign in</h1>
          <p className="zs-muted">For the ZORX Media team. Ask an administrator if you need access.</p>
        </div>
        {!dbConfigured() && <p className="zs-note is-warn">The studio is not connected to its database yet. See CONTENT_STUDIO_SETUP.md.</p>}
        <LoginForm next={next.slice(0, 200)} />
      </div>
    </main>
  );
}
