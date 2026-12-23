import type { ReactNode } from "react";
import { PlayerBar } from "./PlayerBar";
import { QueuePanel } from "./QueuePanel";

export function AppShell({ children }: { children: ReactNode }) {
  return <div className="ghost-canvas flex h-dvh flex-col overflow-hidden bg-background"><div className="relative min-h-0 flex-1"><main id="main" className="ghost-scroll h-full overflow-y-auto">{children}</main><QueuePanel /></div><PlayerBar /></div>;
}
