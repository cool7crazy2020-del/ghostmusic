import type { ReactNode } from "react";
import { PlayerBar } from "./PlayerBar";

export function AppShell({ children }: { children: ReactNode }) {
  return <div className="ghost-canvas flex h-dvh flex-col overflow-hidden bg-background"><main id="main" className="ghost-scroll min-h-0 flex-1 overflow-y-auto">{children}</main><PlayerBar /></div>;
}
