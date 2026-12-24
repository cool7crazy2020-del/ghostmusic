import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { LogIn, LogOut, UserRound, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth-context";

export function AccountButton() {
  const { session, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setOpen(false);
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: displayName.trim() } } });
        if (error) throw error;
        setMessage(data.session ? "Account created. Welcome to GHOST." : "Account created. Check your inbox to confirm your email, then sign in.");
        if (data.session) setOpen(false);
        else { setMode("signin"); setPassword(""); }
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  return <>
    {session ? <div className="flex items-center gap-1">
      <span className="hidden max-w-32 items-center gap-2 px-2 text-sm text-muted-foreground sm:flex"><UserRound className="size-4 shrink-0" /><span className="truncate">{profile?.display_name ?? "Player"}</span></span>
      <Button variant="outline" size="sm" aria-label="Sign out" onClick={() => void supabase.auth.signOut()}><LogOut className="size-4" /><span className="hidden sm:inline">Sign out</span></Button>
    </div> : <Button variant="glow" size="sm" onClick={() => { setOpen(true); setMessage(""); }}><LogIn className="size-4" /> Sign in</Button>}
    {open && typeof document !== "undefined" && createPortal(<div className="fixed inset-0 z-[99999] flex items-center justify-center overflow-y-auto overflow-x-hidden bg-background/80 p-4 backdrop-blur-[10px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }} role="dialog" aria-modal="true" aria-labelledby="ghost-account-title">
      <div className="relative m-auto max-h-[calc(100dvh-32px)] w-[min(100%,440px)] shrink-0 overflow-y-auto overflow-x-hidden rounded-2xl border border-border bg-background p-5 shadow-2xl sm:p-6" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3"><div><div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary"><UserRound /></div><h2 id="ghost-account-title" className="text-2xl font-bold">{mode === "signin" ? "Welcome back" : "Join the battle"}</h2><p className="mt-1 text-sm text-muted-foreground">One account for battles, XP and your local music library.</p></div><Button variant="ghost" size="icon" aria-label="Close" onClick={() => setOpen(false)}><X /></Button></div>
        <form className="mt-6 space-y-3" onSubmit={submit}>
          {mode === "signup" && <label className="block text-sm font-medium">Display name<input required minLength={2} maxLength={30} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring" placeholder="Your stage name" /></label>}
          <label className="block text-sm font-medium">Email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring" placeholder="you@example.com" /></label>
          <label className="block text-sm font-medium">Password<input required minLength={6} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:ring-2 focus:ring-ring" placeholder="At least 6 characters" /></label>
          {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
          <Button className="w-full" variant="glow" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create free account"}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">{mode === "signin" ? "New to GHOST? " : "Already have an account? "}<button type="button" className="font-semibold text-primary hover:underline" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>{mode === "signin" ? "Create account" : "Sign in"}</button></p>
      </div>
    </div>, document.body)}
  </>;
}
