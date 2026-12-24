import type { ReactNode } from "react";
import { PlayerBar } from "./PlayerBar";
import { QueuePanel } from "./QueuePanel";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="ghost-canvas flex h-dvh overflow-hidden bg-background">
      <Sidebar className="hidden w-60 shrink-0 md:flex lg:w-64" />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <div className="relative min-h-0 flex-1">
          <main id="main" className="ghost-scroll h-full overflow-y-auto">{children}</main>
          <QueuePanel />
        </div>
        <PlayerBar />
      </div>
    </div>
  );
}
