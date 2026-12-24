import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowLeft, ArrowRight, Copy, Crown, DoorOpen, Flame, LockKeyhole,
  Plus, Radio, Swords, Trophy, Users, Vote, X,
} from "lucide-react";

type Mode = "rap" | "songs";
type Room = { code: string; name: string; mode: Mode; maxPlayers: number; rounds: number; locked: boolean; createdAt: number; tracks: string[] };
type Tournament = { id: string; name: string; entrants: string[]; createdAt: number };
const ROOMS_KEY = "ghost-battle-rooms-v1";
const TOURNAMENTS_KEY = "ghost-tournaments-v1";
const DEMO_BATTLES = [
  { name: "Midnight Frequency", host: "echo.wav", players: "1 / 2", mode: "Rap battle", tag: "FILLING" },
  { name: "No Skip League", host: "juniper", players: "5 / 8", mode: "Song battle", tag: "VOTING" },
  { name: "After Hours", host: "lowkey.mp3", players: "2 / 4", mode: "Song battle", tag: "FILLING" },
];
function read<T,>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function write<T,>(key: string, value: T) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage can be disabled */ }
}
function makeCode() { return Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 4).toUpperCase(); }

export const Route = createFileRoute("/battles")({
  head: () => ({ meta: [{ title: "Battles — GHOST Music" }, { name: "description", content: "Create battles, private rooms and music tournaments on GHOST." }] }),
  component: BattlesPage,
});

function BattlesPage() {
  const [tab, setTab] = useState<"battles" | "rooms" | "tournaments">("battles");
  const [rooms, setRooms] = useState<Room[]>(() => typeof window === "undefined" ? [] : read(ROOMS_KEY, []));
  const [tournaments, setTournaments] = useState<Tournament[]>(() => typeof window === "undefined" ? [] : read(TOURNAMENTS_KEY, []));
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [roomName, setRoomName] = useState("Friends only");
  const [mode, setMode] = useState<Mode>("songs");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [rounds, setRounds] = useState(2);
  const [joinCode, setJoinCode] = useState("");
  const [roomError, setRoomError] = useState("");
  const [tournamentName, setTournamentName] = useState("Friday night bracket");
  const [entrants, setEntrants] = useState("You, Friend 1, Friend 2, Friend 3");
  const [createdTournament, setCreatedTournament] = useState<Tournament | null>(null);
  const [trackTitle, setTrackTitle] = useState("");
  const [trackUrl, setTrackUrl] = useState("");
  const [vote, setVote] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const saveRooms = (next: Room[]) => { setRooms(next); write(ROOMS_KEY, next); };
  const saveTournaments = (next: Tournament[]) => { setTournaments(next); write(TOURNAMENTS_KEY, next); };
  const createRoom = () => {
    const room: Room = { code: makeCode(), name: roomName.trim() || "Private room", mode, maxPlayers, rounds, locked: false, createdAt: Date.now(), tracks: [] };
    saveRooms([room, ...rooms]); setActiveRoom(room); setRoomError("");
  };
  const joinRoom = () => {
    const found = rooms.find((room) => room.code.toLowerCase() === joinCode.trim().toLowerCase());
    if (!found) { setRoomError("That code wasn't found in this browser's local preview."); return; }
    if (found.locked) { setRoomError("This room is locked by its host."); return; }
    setActiveRoom(found); setRoomError("");
  };
  const updateRoom = (next: Room) => {
    setActiveRoom(next); saveRooms(rooms.map((room) => room.code === next.code ? next : room));
  };
  const addTrack = () => {
    if (!activeRoom || !trackTitle.trim()) return;
    updateRoom({ ...activeRoom, tracks: [...activeRoom.tracks, trackTitle.trim() + (trackUrl.trim() ? " · " + trackUrl.trim() : "")] });
    setTrackTitle(""); setTrackUrl("");
  };
  const createTournament = () => {
    const list = entrants.split(",").map((entry) => entry.trim()).filter(Boolean).slice(0, 16);
    if (list.length < 2) return;
    const tournament = { id: makeCode(), name: tournamentName.trim() || "New tournament", entrants: list, createdAt: Date.now() };
    saveTournaments([tournament, ...tournaments]); setCreatedTournament(tournament);
  };
  const bracket = useMemo(() => {
    if (!createdTournament) return [];
    const pairs: string[][] = [];
    for (let i = 0; i < createdTournament.entrants.length; i += 2) pairs.push([createdTournament.entrants[i], createdTournament.entrants[i + 1] || "BYE"]);
    return pairs;
  }, [createdTournament]);

  return <div className="mx-auto min-h-full max-w-[1400px] px-4 pb-28 pt-7 sm:px-8 lg:px-12">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><div className="flex items-center gap-2 text-xs font-bold tracking-[.22em] text-primary"><Swords size={15}/> GHOST ARENA</div><h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">Make some noise.</h1><p className="mt-2 max-w-xl text-sm text-muted-foreground">Go head-to-head, invite your circle, or build a bracket.</p></div>
      <div className="flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/[.07] px-3 py-2 text-[10px] font-bold tracking-[.12em] text-amber-200"><span className="size-1.5 animate-pulse rounded-full bg-amber-300"/> LOCAL PREVIEW MODE</div>
    </div>
    <div className="mt-8 flex flex-wrap gap-2 border-b border-white/10 pb-3">
      {([{id:"battles",label:"Public battles",icon:Flame},{id:"rooms",label:"Private rooms",icon:LockKeyhole},{id:"tournaments",label:"Tournaments",icon:Trophy}] as const).map(item => <button key={item.id} onClick={()=>{setTab(item.id);setActiveRoom(null);setCreatedTournament(null);}} className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${tab===item.id?"bg-primary text-primary-foreground":"bg-white/[.04] text-muted-foreground hover:bg-white/[.08] hover:text-white"}`}><item.icon size={16}/>{item.label}</button>)}
    </div>

    {tab === "battles" && <section className="mt-7">
      <div className="mb-5 flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.2em] text-primary">OPEN MATCHMAKING</p><h2 className="mt-2 text-2xl font-bold">Find your matchup</h2></div><button onClick={()=>setTab("rooms")} className="text-xs font-semibold text-primary hover:text-white">Create private room <ArrowRight size={14} className="ml-1 inline"/></button></div>
      <div className="grid gap-4 md:grid-cols-3">{DEMO_BATTLES.map((battle,index)=><article key={battle.name} className="rounded-2xl border border-white/10 bg-white/[.035] p-5"><div className="flex items-center justify-between"><span className="rounded-full bg-primary/10 px-2.5 py-1 text-[9px] font-bold tracking-widest text-primary">{battle.tag}</span><span className="text-xs text-muted-foreground">{battle.players} players</span></div><h3 className="mt-5 text-lg font-bold">{battle.name}</h3><p className="mt-1 text-xs text-muted-foreground">Hosted by {battle.host}</p><div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4"><span className="text-xs text-muted-foreground">{battle.mode}</span><button onClick={()=>setRoomError("Public matchmaking is a preview card until the live room service is connected.")} className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-black hover:bg-primary">Join <ArrowRight size={13} className="ml-1 inline"/></button></div>{index===0&&<p className="mt-3 text-[10px] text-white/30">Demo listing · not a live room</p>}</article>)}</div>
      {roomError&&<p role="status" className="mt-4 text-sm text-amber-200">{roomError}</p>}
      <div className="mt-8 rounded-2xl border border-white/10 bg-[#111019] p-6"><div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary"><Radio/></div><div><h3 className="font-bold">Live 1v1 rap battles</h3><p className="mt-1 text-xs text-muted-foreground">Timed rounds, track submissions and community votes.</p></div></div><p className="mt-4 text-xs leading-6 text-muted-foreground">The live queue and cross-device battle rooms need the real-time room service. These sample listings are clearly marked as previews until that service is deployed.</p></div>
    </section>}

    {tab === "rooms" && <section className="mt-7">
      {activeRoom ? <div className="rounded-3xl border border-white/10 bg-[#111019] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><button onClick={()=>setActiveRoom(null)} className="text-xs text-muted-foreground hover:text-white"><ArrowLeft size={14} className="mr-1 inline"/> All rooms</button><span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold tracking-widest text-emerald-300">PRIVATE ROOM</span></div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]"><div><h2 className="text-3xl font-extrabold">{activeRoom.name}</h2><p className="mt-2 text-sm text-muted-foreground">{activeRoom.mode==="rap"?"1v1 rap battle":"Song battle"} · {activeRoom.rounds} rounds · up to {activeRoom.maxPlayers} players</p>
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5"><p className="text-[10px] font-bold tracking-[.2em] text-muted-foreground">INVITE CODE</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><span className="font-mono text-3xl font-black tracking-[.2em]">{activeRoom.code}</span><button onClick={()=>{void navigator.clipboard?.writeText(activeRoom.code);setCopied(true);window.setTimeout(()=>setCopied(false),1600);}} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/10"><Copy size={13} className="mr-1 inline"/>{copied?"Copied":"Copy code"}</button></div><p className="mt-3 text-[11px] text-amber-200/80">This code is stored only in this browser preview. It is not yet a shareable live room.</p></div>
          <div className="mt-6"><div className="flex items-center justify-between"><h3 className="font-bold">Submissions</h3><span className="text-xs text-muted-foreground">{activeRoom.tracks.length} tracks</span></div><div className="mt-3 space-y-2">{activeRoom.tracks.length===0?<p className="rounded-xl border border-dashed border-white/10 p-5 text-sm text-muted-foreground">No tracks submitted yet. Add the first one below.</p>:activeRoom.tracks.map((track,index)=><div key={index} className="flex items-center justify-between rounded-xl bg-white/[.04] px-4 py-3 text-sm"><span>{index+1}. {track}</span><button onClick={()=>setVote(index)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${vote===index?"bg-primary text-black":"bg-white/10 hover:bg-white/15"}`}><Vote size={13} className="mr-1 inline"/>{vote===index?"Voted":"Vote"}</button></div>)}</div>
            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><input value={trackTitle} onChange={e=>setTrackTitle(e.target.value)} placeholder="Track / verse title" className="h-11 rounded-xl border border-white/10 bg-black/20 px-3 text-sm outline-none focus:border-primary"/><input value={trackUrl} onChange={e=>setTrackUrl(e.target.value)} placeholder="Optional source link" className="h-11 rounded-xl border border-white/10 bg-black/20 px-3 text-sm outline-none focus:border-primary"/><button onClick={addTrack} disabled={!trackTitle.trim()} className="rounded-xl bg-white px-4 text-xs font-bold text-black disabled:opacity-40"><Plus size={14} className="mr-1 inline"/> Add</button></div>
          </div></div>
          <aside className="rounded-2xl border border-white/10 bg-black/20 p-5"><h3 className="font-bold">Room controls</h3><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between text-muted-foreground"><span>Visibility</span><span className="text-white">Invite only</span></div><div className="flex justify-between text-muted-foreground"><span>Room status</span><span className="text-emerald-300">{activeRoom.locked?"Locked":"Open"}</span></div><div className="flex justify-between text-muted-foreground"><span>Players</span><span className="text-white">1 / {activeRoom.maxPlayers}</span></div></div><button onClick={()=>updateRoom({...activeRoom,locked:!activeRoom.locked})} className="mt-6 w-full rounded-xl border border-white/10 px-3 py-3 text-xs font-bold hover:bg-white/10">{activeRoom.locked?"Unlock room":"Lock room"}</button><button onClick={()=>{saveRooms(rooms.filter(room=>room.code!==activeRoom.code));setActiveRoom(null);}} className="mt-2 w-full rounded-xl border border-rose-400/20 px-3 py-3 text-xs font-bold text-rose-300 hover:bg-rose-400/10">Close room</button></aside>
        </div>
      </div> : <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-3xl border border-white/10 bg-[#111019] p-6 sm:p-8"><div className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary"><LockKeyhole/></div><h2 className="mt-5 text-2xl font-bold">Create a private room</h2><p className="mt-2 text-sm text-muted-foreground">Set up a room for your friends. Choose the format and invite size.</p>
          <label className="mt-6 block text-xs font-semibold text-muted-foreground">ROOM NAME<input value={roomName} onChange={e=>setRoomName(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-primary"/></label>
          <div className="mt-4"><p className="text-xs font-semibold text-muted-foreground">BATTLE FORMAT</p><div className="mt-2 grid grid-cols-2 gap-2"><button onClick={()=>setMode("rap")} className={`rounded-xl border p-3 text-left text-sm font-semibold ${mode==="rap"?"border-primary bg-primary/10 text-white":"border-white/10 text-muted-foreground"}`}><Swords size={17} className="mb-2"/>Rap battle</button><button onClick={()=>setMode("songs")} className={`rounded-xl border p-3 text-left text-sm font-semibold ${mode==="songs"?"border-primary bg-primary/10 text-white":"border-white/10 text-muted-foreground"}`}><Radio size={17} className="mb-2"/>Song battle</button></div></div>
          <div className="mt-4 grid grid-cols-2 gap-3"><label className="text-xs font-semibold text-muted-foreground">MAX PLAYERS<select value={maxPlayers} onChange={e=>setMaxPlayers(Number(e.target.value))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#17151f] px-3 text-sm text-white"><option value={2}>2 players</option><option value={4}>4 players</option><option value={8}>8 players</option></select></label><label className="text-xs font-semibold text-muted-foreground">ROUNDS<select value={rounds} onChange={e=>setRounds(Number(e.target.value))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#17151f] px-3 text-sm text-white"><option value={1}>1 round</option><option value={2}>2 rounds</option><option value={3}>3 rounds</option></select></label></div>
          <button onClick={createRoom} className="mt-6 w-full rounded-xl bg-white py-3.5 text-sm font-bold text-black hover:bg-primary"><Plus size={16} className="mr-2 inline"/> Create room</button>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/[.025] p-6 sm:p-8"><div className="flex size-12 items-center justify-center rounded-2xl bg-white/[.07] text-white"><DoorOpen/></div><h2 className="mt-5 text-2xl font-bold">Join with a code</h2><p className="mt-2 text-sm text-muted-foreground">Enter a room code shared by the host.</p><input value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())} placeholder="e.g. A7K2-QP" className="mt-7 h-14 w-full rounded-xl border border-white/10 bg-black/20 px-4 font-mono text-lg tracking-[.18em] outline-none focus:border-primary"/><button onClick={joinRoom} disabled={!joinCode.trim()} className="mt-3 w-full rounded-xl border border-white/15 py-3.5 text-sm font-bold hover:bg-white/10 disabled:opacity-40">Join room <ArrowRight size={15} className="ml-2 inline"/></button>{roomError&&<p role="alert" className="mt-3 text-xs text-rose-300">{roomError}</p>}
          <div className="mt-8 border-t border-white/10 pt-5"><div className="flex items-center justify-between"><h3 className="text-sm font-bold">Your rooms</h3><span className="text-xs text-muted-foreground">{rooms.length}</span></div>{rooms.length===0?<p className="mt-3 text-xs text-muted-foreground">Rooms you create in this browser will show here.</p>:rooms.map(room=><button key={room.code} onClick={()=>setActiveRoom(room)} className="mt-2 flex w-full items-center justify-between rounded-xl bg-white/[.045] p-3 text-left hover:bg-white/[.08]"><span><span className="block text-sm font-semibold">{room.name}</span><span className="mt-1 block text-[10px] text-muted-foreground">{room.mode==="rap"?"Rap battle":"Song battle"} · {room.code}</span></span><ArrowRight size={15}/></button>)}</div>
        </div>
      </div>}
    </section>}

    {tab === "tournaments" && <section className="mt-7 grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
      <div className="rounded-3xl border border-white/10 bg-[#111019] p-6 sm:p-8"><div className="flex size-12 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-200"><Trophy/></div><h2 className="mt-5 text-2xl font-bold">Build your bracket</h2><p className="mt-2 text-sm text-muted-foreground">Make a private knockout tournament with 2–16 entrants.</p><label className="mt-6 block text-xs font-semibold text-muted-foreground">TOURNAMENT NAME<input value={tournamentName} onChange={e=>setTournamentName(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-primary"/></label><label className="mt-4 block text-xs font-semibold text-muted-foreground">ENTRANTS · SEPARATE WITH COMMAS<textarea value={entrants} onChange={e=>setEntrants(e.target.value)} rows={4} className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none focus:border-primary"/></label><button onClick={createTournament} className="mt-4 w-full rounded-xl bg-white py-3.5 text-sm font-bold text-black hover:bg-primary"><Plus size={15} className="mr-2 inline"/> Generate bracket</button><div className="mt-6 border-t border-white/10 pt-5"><h3 className="text-sm font-bold">Saved tournaments</h3>{tournaments.length===0?<p className="mt-2 text-xs text-muted-foreground">Your brackets will be saved in this browser.</p>:tournaments.map(t=><button key={t.id} onClick={()=>setCreatedTournament(t)} className="mt-2 flex w-full justify-between rounded-xl bg-white/[.045] p-3 text-left text-sm hover:bg-white/[.08]"><span>{t.name}</span><span className="text-xs text-muted-foreground">{t.entrants.length} players</span></button>)}</div></div>
      <div className="rounded-3xl border border-white/10 bg-white/[.025] p-6 sm:p-8"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-[.2em] text-primary">KNOCKOUT FORMAT</p><h2 className="mt-2 text-2xl font-bold">{createdTournament?.name||"Tournament bracket"}</h2></div><Crown className="text-amber-200"/></div>
        {createdTournament?<><p className="mt-2 text-xs text-muted-foreground">{createdTournament.entrants.length} entrants · first round pairings</p><div className="mt-6 grid gap-3 sm:grid-cols-2">{bracket.map((pair,index)=><div key={index} className="rounded-xl border border-white/10 bg-black/20 p-4"><p className="mb-3 text-[10px] font-bold tracking-widest text-muted-foreground">MATCH {index+1}</p><div className="space-y-2"><div className="rounded-lg bg-white/[.06] px-3 py-2 text-sm">{pair[0]}</div><div className="text-center text-[10px] font-bold text-muted-foreground">VS</div><div className="rounded-lg bg-white/[.06] px-3 py-2 text-sm">{pair[1]}</div></div><button onClick={()=>setVote(index)} className={`mt-3 w-full rounded-lg py-2 text-xs font-bold ${vote===index?"bg-primary text-black":"bg-white/10 hover:bg-white/15"}`}>{vote===index?"Vote recorded locally":"Open matchup"}</button></div>)}</div><p className="mt-5 text-xs text-amber-200/80">This is a locally generated bracket preview. Live invites, synchronized votes and advancing winners require the multiplayer service.</p></>:<div className="mt-8 flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 text-center"><Trophy size={35} className="text-white/20"/><p className="mt-4 text-sm font-semibold text-white/70">Your bracket will appear here</p><p className="mt-1 text-xs text-muted-foreground">Add entrants and generate a tournament.</p></div>}
      </div>
    </section>}

    <div className="mt-9 flex items-start gap-3 rounded-2xl border border-amber-300/15 bg-amber-300/[.045] p-4 text-xs leading-5 text-amber-100/75"><span className="mt-0.5"><LockKeyhole size={15}/></span><p><strong className="text-amber-100">Preview limitation:</strong> room codes, submissions, votes and brackets currently save only in this browser. They are not private or synchronized across devices yet. A Cloudflare real-time backend with authenticated membership is required before real private rooms and public matchmaking can go live.</p></div>
  </div>;
}
