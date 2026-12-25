import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, AudioLines, Check, ChevronRight, CircleHelp, Copy, Crown, Headphones, LockKeyhole, Music2, Plus, Radio, Swords, Trophy, Users, X } from "lucide-react";

type Mode = "song-battle" | "draft" | "hill" | "freestyle";
type Room = { code: string; name: string; mode: Mode; topic: string; seats: number; createdAt: number };
const KEY = "ghost-arena-rooms-v3";
const MODES: { id: Mode; name: string; desc: string; detail: string; icon: typeof Music2; tag: string }[] = [
  { id: "song-battle", name: "Song Battle", desc: "Bring two songs. Let the room decide.", detail: "Pick a song for each artist, then vote on the matchup.", icon: Music2, tag: "Most played" },
  { id: "draft", name: "Draft", desc: "Take turns claiming artists.", detail: "Build your picks, choose their best track, and face off.", icon: AudioLines, tag: "Strategy" },
  { id: "hill", name: "King of the Hill", desc: "Challenge the current champion.", detail: "Win a matchup to keep your seat. First to three wins.", icon: Crown, tag: "Head to head" },
  { id: "freestyle", name: "Freestyle", desc: "Bring your own artist and topic.", detail: "Set a theme and let everyone bring their best song.", icon: Headphones, tag: "Your rules" },
];
const ARTISTS = ["Playboi Carti", "Kendrick Lamar", "Tyler, The Creator", "Frank Ocean", "Don Toliver", "Travis Scott", "SZA", "Lil Uzi Vert", "Yeat"];
const makeCode = () => Math.random().toString(36).slice(2, 6).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
function loadRooms(): Room[] { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }

export const Route = createFileRoute("/battles")({
  head: () => ({ meta: [{ title: "Ghost Battles — GHOST Music" }, { name: "description", content: "Live music battles with friends. Bring the better song." }] }),
  component: BattlesPage,
});

function BattlesPage() {
  const [mode, setMode] = useState<Mode>("song-battle");
  const [panel, setPanel] = useState<"none" | "create" | "join">("none");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomName, setRoomName] = useState("Friday night");
  const [topic, setTopic] = useState("Rap & hip-hop");
  const [seats, setSeats] = useState(4);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [created, setCreated] = useState<Room | null>(null);
  const [artistIndex, setArtistIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const createRoom = () => {
    const room: Room = { code: makeCode(), name: roomName.trim() || "Private room", mode, topic: topic.trim(), seats, createdAt: Date.now() };
    const next = [room, ...rooms];
    setRooms(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    setCreated(room);
    setNotice("Room created on this device. Shared online rooms are not connected yet.");
    setPanel("none");
  };
  const joinRoom = () => {
    const found = rooms.find(room => room.code.toLowerCase() === code.trim().toLowerCase());
    setNotice(found ? `Room found: ${found.name}. This local preview can only join rooms created in this browser.` : "We couldn't find that code on this device. Online room sync isn't connected yet.");
  };
  const copyCode = async (value: string) => {
    try { await navigator.clipboard.writeText(value); setNotice("Room code copied."); } catch { setNotice(`Share this code: ${value}`); }
  };

  return <main className="mx-auto min-h-full max-w-[1180px] px-4 pb-28 pt-7 sm:px-8 lg:px-12">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
      <div className="flex items-center gap-2 text-xs font-bold tracking-[.2em] text-primary"><span className="flex size-7 items-center justify-center rounded-lg bg-primary/15"><Radio size={15}/></span> GHOST / ARENA <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-[9px] tracking-widest text-emerald-300">BETA</span></div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-emerald-400"/> Free to play <span className="mx-1 text-white/20">·</span> No downloads</div>
    </div>

    <section className="relative overflow-hidden py-12 sm:py-16">
      <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/15 blur-[100px]"/>
      <div className="relative grid gap-9 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-primary">Live music battles</p>
          <h1 className="mt-4 max-w-xl text-5xl font-black leading-[.98] tracking-[-.055em] sm:text-7xl">Bring the<br/><span className="text-primary">better song.</span></h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">Pick a room, bring your best track, and let the people decide. Run a quick match or make a night of it with friends.</p>
          <div className="mt-7 flex flex-wrap gap-3"><button onClick={()=>{setPanel("create");setCreated(null);}} className="rounded-xl bg-primary px-5 py-3.5 text-sm font-extrabold text-primary-foreground shadow-[0_8px_32px_rgba(168,85,247,.22)] transition hover:brightness-110">Create a room <ArrowRight className="ml-2 inline" size={16}/></button><button onClick={()=>setPanel("join")} className="rounded-xl border border-white/15 bg-white/[.04] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/[.08]"><LockKeyhole className="mr-2 inline" size={15}/> Join with code</button></div>
          <div className="mt-7 flex flex-wrap gap-5 text-[11px] text-muted-foreground"><span className="flex items-center gap-2"><Users size={14}/> 3–8 friends</span><span className="flex items-center gap-2"><Music2 size={14}/> Your music</span><span className="flex items-center gap-2"><Trophy size={14}/> Friendly competition</span></div>
        </div>
        <div className="relative mx-auto w-full max-w-[470px]">
          <div className="absolute inset-8 rounded-full bg-primary/20 blur-3xl"/>
          <div className="relative rotate-[-2deg] rounded-[28px] border border-white/10 bg-[#111019] p-4 shadow-2xl sm:p-5">
            <div className="flex items-center justify-between px-1 pb-4"><div><p className="text-[9px] font-bold tracking-[.2em] text-primary">QUICK PICK</p><p className="mt-1 text-sm font-bold">Who brought the better track?</p></div><span className="rounded-full bg-white/[.06] px-3 py-1.5 text-[9px] font-bold text-muted-foreground">DEMO</span></div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#39204f] to-[#17131f] p-3 sm:p-4"><div className="flex aspect-square items-center justify-center rounded-xl bg-black/20"><Music2 size={38} className="text-white/80"/></div><p className="mt-3 truncate text-xs font-bold">{ARTISTS[artistIndex]}</p><p className="mt-1 text-[10px] text-white/45">Pick a song</p></div>
              <span className="text-[10px] font-black text-primary">VS</span>
              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#1d3548] to-[#131923] p-3 sm:p-4"><div className="flex aspect-square items-center justify-center rounded-xl bg-black/20"><AudioLines size={38} className="text-white/80"/></div><p className="mt-3 truncate text-xs font-bold">{ARTISTS[(artistIndex+3)%ARTISTS.length]}</p><p className="mt-1 text-[10px] text-white/45">Pick a song</p></div>
            </div>
            <div className="mt-4 flex gap-2"><button onClick={()=>setArtistIndex(i=>(i+1)%ARTISTS.length)} className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs font-bold text-muted-foreground hover:bg-white/[.06]">Shuffle artists</button><button onClick={()=>{setMode("song-battle");setPanel("create");}} className="flex-1 rounded-xl bg-white py-2.5 text-xs font-extrabold text-black hover:bg-primary">Play this mode</button></div>
          </div>
        </div>
      </div>
    </section>

    <section className="mt-2">
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.25em] text-primary">CHOOSE YOUR ROOM</p><h2 className="mt-2 text-2xl font-black tracking-tight">Four ways to play.</h2></div><button onClick={()=>setPanel("create")} className="hidden text-xs font-bold text-primary hover:text-white sm:block">Custom room <ChevronRight className="ml-1 inline" size={14}/></button></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {MODES.map((item,i)=><button key={item.id} onClick={()=>{setMode(item.id);setPanel("create");setCreated(null);}} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#111019] p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-primary/50 hover:bg-[#171421]">
          <div className={`absolute -right-8 -top-8 size-28 rounded-full blur-3xl ${i===0?"bg-fuchsia-500/15":i===1?"bg-sky-500/15":i===2?"bg-amber-400/10":"bg-violet-500/15"}`}/>
          <div className="relative flex items-center justify-between"><span className="flex size-11 items-center justify-center rounded-xl bg-white/[.06] text-primary"><item.icon size={21}/></span><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{item.tag}</span></div>
          <h3 className="relative mt-5 text-lg font-extrabold">{item.name}</h3><p className="relative mt-1 text-xs font-semibold text-white/75">{item.desc}</p><p className="relative mt-3 min-h-9 text-[11px] leading-5 text-muted-foreground">{item.detail}</p>
          <div className="relative mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-xs font-bold"><span className="text-primary">Enter room</span><ArrowRight size={15} className="text-white/40 transition group-hover:translate-x-1 group-hover:text-primary"/></div>
        </button>)}
      </div>
    </section>

    <section className="mt-12 grid gap-5 lg:grid-cols-[1fr_.85fr]">
      <div className="rounded-2xl border border-white/10 bg-[#111019] p-5 sm:p-6">
        <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-[.22em] text-primary">PLAY WITH YOUR PEOPLE</p><h2 className="mt-2 text-xl font-black">Private room.</h2></div><LockKeyhole className="text-primary" size={22}/></div>
        <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Make a room for your group. Set the topic, seats and round timer, then share the invite code.</p>
        <div className="mt-5 flex flex-wrap gap-2"><button onClick={()=>setPanel("create")} className="rounded-lg bg-white px-4 py-2.5 text-xs font-extrabold text-black hover:bg-primary">Open a room</button><button onClick={()=>setPanel("join")} className="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-bold hover:bg-white/[.06]">Join with a code</button></div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6"><div className="flex items-center gap-2 text-xs font-bold text-white"><CircleHelp size={16} className="text-primary"/> How it works</div><div className="mt-4 grid grid-cols-2 gap-4">{[["01","Pick a room"],["02","Choose your songs"],["03","Listen to the matchup"],["04","Vote for your favorite"]].map(([n,t])=><div key={n}><span className="text-[10px] font-black text-primary">{n}</span><p className="mt-1 text-xs font-bold">{t}</p></div>)}</div></div>
    </section>

    {created && <section className="mt-6 rounded-2xl border border-primary/30 bg-primary/[.07] p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold tracking-widest text-primary">ROOM CREATED</p><h3 className="mt-1 text-lg font-extrabold">{created.name}</h3><p className="mt-1 text-xs text-muted-foreground">{MODES.find(m=>m.id===created.mode)?.name} · {created.seats} seats · {created.topic || "Open topic"}</p></div><button onClick={()=>setCreated(null)} aria-label="Dismiss"><X size={17}/></button></div><div className="mt-4 flex flex-wrap items-center gap-3"><span className="rounded-lg border border-white/10 bg-black/30 px-4 py-3 font-mono text-xl font-black tracking-[.2em]">{created.code}</span><button onClick={()=>copyCode(created.code)} className="rounded-lg bg-white px-4 py-3 text-xs font-extrabold text-black"><Copy className="mr-2 inline" size={14}/> Copy code</button></div><p className="mt-3 text-[11px] text-amber-200/80">Local preview only: invite codes are not synchronized across devices yet.</p></section>}

    {panel!=="none" && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setPanel("none");}}><div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12101a] p-6 shadow-2xl">
      <div className="flex items-start justify-between"><div><p className="text-[10px] font-bold tracking-[.22em] text-primary">{panel==="create"?"SET UP YOUR GAME":"JOIN A GAME"}</p><h2 className="mt-2 text-2xl font-black">{panel==="create"?"Create a room":"Enter room code"}</h2></div><button onClick={()=>setPanel("none")} className="rounded-lg p-2 text-muted-foreground hover:bg-white/10"><X size={18}/></button></div>
      {panel==="create"?<><label className="mt-5 block text-xs font-bold text-muted-foreground">ROOM NAME<input value={roomName} onChange={e=>setRoomName(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-white outline-none focus:border-primary"/></label><label className="mt-4 block text-xs font-bold text-muted-foreground">TOPIC<input value={topic} onChange={e=>setTopic(e.target.value)} placeholder="e.g. 2010s rap, movie soundtracks" className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-white outline-none focus:border-primary"/></label><label className="mt-4 block text-xs font-bold text-muted-foreground">GAME MODE<select value={mode} onChange={e=>setMode(e.target.value as Mode)} className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-white">{MODES.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><div className="mt-4"><p className="text-xs font-bold text-muted-foreground">PLAYER SEATS</p><div className="mt-2 grid grid-cols-4 gap-2">{[3,4,6,8].map(n=><button key={n} onClick={()=>setSeats(n)} className={`rounded-lg border py-3 text-sm font-bold ${seats===n?"border-primary bg-primary/15 text-white":"border-white/10 bg-white/[.03] text-muted-foreground"}`}>{n}</button>)}</div></div><button onClick={createRoom} className="mt-6 w-full rounded-xl bg-primary py-3.5 text-sm font-extrabold text-primary-foreground">Create private room <ArrowRight className="ml-2 inline" size={15}/></button></>:<><p className="mt-3 text-sm text-muted-foreground">Paste the invite code your host shared with you.</p><input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="ABC123" className="mt-5 h-14 w-full rounded-lg border border-white/10 bg-black/30 px-4 text-center font-mono text-2xl font-black tracking-[.25em] text-white outline-none focus:border-primary"/><button onClick={()=>{const found=loadRooms().find(r=>r.code===code.trim());setNotice(found?"Room found in this browser. Cross-device joining is not enabled yet.":"That code wasn't found in this browser. Online room sync is not connected yet.");}} className="mt-4 w-full rounded-xl bg-primary py-3.5 text-sm font-extrabold text-primary-foreground">Join room</button></>}
      {notice&&<p className="mt-4 rounded-lg bg-white/[.05] p-3 text-xs leading-5 text-muted-foreground">{notice}</p>}
      <p className="mt-4 text-[10px] leading-5 text-muted-foreground">Ghost rooms are free to play. No entry stakes, cash prizes or paid boosts.</p>
    </div></div>}
  </main>;
}
