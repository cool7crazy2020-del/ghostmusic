import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Copy, Crown, LockKeyhole, Plus, RotateCcw, Swords, Trophy, Vote, Music2, Clock3, Users } from "lucide-react";

type Mode = "rap" | "songs";
type Entry = { player: string; title: string; detail: string };
type Game = { mode: Mode; players: [string, string]; round: number; phase: "ready" | "submit" | "vote" | "result"; entries: Entry[]; votes: number[]; winner: string | null; seconds: number };
type Room = { code: string; name: string; mode: Mode; createdAt: number };
const ROOMS_KEY = "ghost-arena-rooms-v2";
const TOURNAMENTS_KEY = "ghost-arena-tournaments-v2";
const PROMPTS = ["Make a verse about a late-night drive.", "Tell a story in four bars.", "Make a track that sounds like the end of summer.", "Bring your strongest opening line."];
const code = () => Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 4).toUpperCase();
function read<T,>(key: string, fallback: T): T { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; } }

export const Route = createFileRoute("/battles")({
  head: () => ({ meta: [{ title: "Ghost Arena — GHOST Music" }, { name: "description", content: "Play music battles, invite friends and run tournaments." }] }),
  component: BattlesPage,
});

function BattlesPage() {
  const [tab, setTab] = useState<"play" | "rooms" | "tournaments">("play");
  const [mode, setMode] = useState<Mode>("rap");
  const [game, setGame] = useState<Game | null>(null);
  const [draft, setDraft] = useState("");
  const [trackLink, setTrackLink] = useState("");
  const [playerNames, setPlayerNames] = useState<[string, string]>(["You", "Friend"]);
  const [rooms, setRooms] = useState<Room[]>(() => typeof window === "undefined" ? [] : read(ROOMS_KEY, []));
  const [roomName, setRoomName] = useState("Friends only");
  const [joinCode, setJoinCode] = useState("");
  const [roomMessage, setRoomMessage] = useState("");
  const [tournamentName, setTournamentName] = useState("Friday night bracket");
  const [entrantText, setEntrantText] = useState("You, Friend 1, Friend 2, Friend 3");
  const [bracket, setBracket] = useState<string[][]>([]);
  const [roundWinners, setRoundWinners] = useState<string[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [tournamentMessage, setTournamentMessage] = useState("");

  useEffect(() => {
    if (!game || game.phase !== "submit" || game.seconds <= 0) return;
    const timer = window.setTimeout(() => setGame(g => g && g.phase === "submit" ? { ...g, seconds: g.seconds - 1 } : g), 1000);
    return () => window.clearTimeout(timer);
  }, [game]);

  const saveRooms = (next: Room[]) => { setRooms(next); try { localStorage.setItem(ROOMS_KEY, JSON.stringify(next)); } catch {} };
  const startGame = (selectedMode: Mode = mode) => {
    setMode(selectedMode);
    setDraft(""); setTrackLink("");
    setGame({ mode: selectedMode, players: [playerNames[0].trim() || "Player 1", playerNames[1].trim() || "Player 2"], round: 1, phase: "ready", entries: [], votes: [], winner: null, seconds: 60 });
  };
  const beginRound = () => setGame(g => g ? { ...g, phase: "submit", seconds: 60, entries: [], votes: [], winner: null } : g);
  const submitEntry = () => {
    if (!game || !draft.trim() || game.entries.length >= 2) return;
    const entry: Entry = { player: game.players[game.entries.length], title: game.mode === "rap" ? "Verse" : draft.trim(), detail: game.mode === "rap" ? draft.trim() : (trackLink.trim() || "No link added") };
    const entries = [...game.entries, entry];
    setGame({ ...game, entries, phase: entries.length === 2 || game.seconds <= 0 ? "vote" : "submit" });
    setDraft(""); setTrackLink("");
  };
  const finishSubmissions = () => setGame(g => g ? { ...g, phase: "vote" } : g);
  const castVote = (index: number) => setGame(g => g ? { ...g, votes: [...g.votes, index] } : g);
  const revealWinner = () => {
    if (!game || game.votes.length === 0) return;
    const counts = [0, 0];
    game.votes.forEach(v => counts[v]++);
    const winner = counts[0] === counts[1] ? "Tie" : game.entries[counts[0] > counts[1] ? 0 : 1]?.player || "Tie";
    setGame({ ...game, phase: "result", winner });
  };
  const nextRound = () => setGame(g => g ? { ...g, round: g.round + 1, phase: "ready", entries: [], votes: [], winner: null, seconds: 60 } : g);
  const createRoom = () => {
    const room = { code: code(), name: roomName.trim() || "Friends only", mode, createdAt: Date.now() };
    saveRooms([room, ...rooms]); setJoinCode(room.code); setRoomMessage("Room created in this browser. Share the code for this same-device preview.");
  };
  const joinRoom = () => {
    const found = rooms.find(r => r.code.toLowerCase() === joinCode.trim().toLowerCase());
    setRoomMessage(found ? `Found “${found.name}”. Start a local practice battle with its format below.` : "Room not found here. Room codes are currently saved only in this browser.");
    if (found) { setMode(found.mode); setTab("play"); }
  };
  const createTournament = () => {
    const entrants = entrantText.split(",").map(s => s.trim()).filter(Boolean).slice(0, 16);
    if (entrants.length < 2) { setTournamentMessage("Add at least two players."); return; }
    const pairs: string[][] = [];
    for (let i = 0; i < entrants.length; i += 2) pairs.push([entrants[i], entrants[i + 1] || "BYE"]);
    setBracket(pairs); setRoundWinners([]); setRoundIndex(1); setTournamentMessage(`${tournamentName || "Tournament"} · Round 1`);
  };
  const advanceTournament = () => {
    const winners = roundWinners;
    if (winners.length !== bracket.length) { setTournamentMessage("Choose a winner for every matchup first."); return; }
    if (winners.length === 1) { setTournamentMessage(`🏆 ${winners[0]} wins the tournament!`); return; }
    const next: string[][] = [];
    for (let i = 0; i < winners.length; i += 2) next.push([winners[i], winners[i + 1] || "BYE"]);
    setBracket(next); setRoundWinners([]); setRoundIndex(n => n + 1); setTournamentMessage(`Round ${roundIndex + 1}`);
  };

  return <main className="mx-auto min-h-full max-w-[1200px] px-4 pb-28 pt-8 sm:px-8 lg:px-12">
    <header className="flex flex-wrap items-end justify-between gap-5">
      <div><div className="flex items-center gap-2 text-xs font-bold tracking-[.24em] text-primary"><Swords size={15}/> GHOST ARENA</div><h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Play for the aux.</h1><p className="mt-2 max-w-xl text-sm text-muted-foreground">Run a head-to-head, invite your friends or crown a tournament winner.</p></div>
      <span className="rounded-full border border-amber-300/20 bg-amber-300/[.07] px-3 py-2 text-[10px] font-bold tracking-widest text-amber-200">LOCAL PLAY MODE</span>
    </header>
    <nav className="mt-8 flex flex-wrap gap-2 border-b border-white/10 pb-3">
      {([{id:"play",label:"Play battle",icon:Swords},{id:"rooms",label:"Private rooms",icon:LockKeyhole},{id:"tournaments",label:"Tournaments",icon:Trophy}] as const).map(item=><button key={item.id} onClick={()=>setTab(item.id)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${tab===item.id?"bg-primary text-primary-foreground":"bg-white/[.04] text-muted-foreground hover:bg-white/[.08] hover:text-white"}`}><item.icon size={16}/>{item.label}</button>)}
    </nav>

    {tab==="play" && <section className="mt-7 grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
      <div className="rounded-3xl border border-white/10 bg-[#111019] p-6 sm:p-8">
        <p className="text-[10px] font-bold tracking-[.2em] text-primary">SET UP A MATCH</p><h2 className="mt-2 text-2xl font-bold">Who's going head-to-head?</h2>
        <label className="mt-5 block text-xs font-semibold text-muted-foreground">PLAYER 1<input value={playerNames[0]} onChange={e=>setPlayerNames([e.target.value,playerNames[1]])} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white"/></label>
        <label className="mt-4 block text-xs font-semibold text-muted-foreground">PLAYER 2<input value={playerNames[1]} onChange={e=>setPlayerNames([playerNames[0],e.target.value])} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white"/></label>
        <p className="mt-5 text-xs font-semibold text-muted-foreground">CHOOSE YOUR BATTLE</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button onClick={()=>setMode("rap")} className={`rounded-xl border p-4 text-left ${mode==="rap"?"border-primary bg-primary/10":"border-white/10 bg-white/[.025]"}`}><Swords className="mb-3 text-primary"/><b className="block text-sm">Rap battle</b><span className="mt-1 block text-xs text-muted-foreground">Trade verses on a prompt.</span></button>
          <button onClick={()=>setMode("songs")} className={`rounded-xl border p-4 text-left ${mode==="songs"?"border-primary bg-primary/10":"border-white/10 bg-white/[.025]"}`}><Music2 className="mb-3 text-primary"/><b className="block text-sm">Song battle</b><span className="mt-1 block text-xs text-muted-foreground">Submit tracks and vote.</span></button>
        </div>
        <button onClick={()=>startGame()} className="mt-6 w-full rounded-xl bg-white py-3.5 text-sm font-extrabold text-black hover:bg-primary">Start battle <ArrowRight className="ml-2 inline" size={16}/></button>
        <p className="mt-3 text-[11px] leading-5 text-muted-foreground">Pass-and-play on one device. Hand it to each player for their turn. Online matchmaking is not connected yet.</p>
      </div>
      <div className="rounded-3xl border border-white/10 bg-white/[.025] p-6 sm:p-8">
        {!game ? <div className="flex min-h-[340px] flex-col justify-center"><div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Trophy/></div><h2 className="mt-5 text-2xl font-bold">How to play</h2><ol className="mt-5 space-y-4 text-sm text-muted-foreground"><li><b className="text-white">01 · Set players.</b> Enter two names and choose a format.</li><li><b className="text-white">02 · Submit.</b> Each player takes a turn. Rap mode is text verses; song mode accepts a track title and link.</li><li><b className="text-white">03 · Vote.</b> Both players vote for their favorite entry.</li><li><b className="text-white">04 · Winner.</b> Reveal the result and run another round.</li></ol></div> : <div>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.2em] text-primary">MATCH IN PROGRESS</p><h2 className="mt-1 text-2xl font-bold">{game.players[0]} <span className="text-primary">vs</span> {game.players[1]}</h2></div><span className="rounded-full bg-white/[.06] px-3 py-2 text-xs font-semibold">Round {game.round}</span></div>
          {game.phase==="ready" && <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5"><p className="text-xs font-bold tracking-widest text-muted-foreground">ROUND PROMPT</p><p className="mt-3 text-lg font-semibold">{PROMPTS[(game.round-1)%PROMPTS.length]}</p><p className="mt-2 text-xs text-muted-foreground">Each player gets up to 60 seconds to submit.</p><button onClick={beginRound} className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Begin round</button></div>}
          {game.phase==="submit" && <div className="mt-6"><div className="flex items-center justify-between"><span className="text-xs font-bold tracking-widest text-muted-foreground">SUBMISSION {game.entries.length+1} OF 2</span><span className="inline-flex items-center gap-2 text-sm font-bold"><Clock3 size={15}/>{game.seconds}s</span></div><div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-5"><p className="text-sm font-semibold">{game.players[game.entries.length]}'s turn</p><p className="mt-1 text-xs text-muted-foreground">{game.mode==="rap"?"Write your verse below.":"Enter a song title and an optional link."}</p><textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={4} placeholder={game.mode==="rap"?"Type your verse...":"Track title..."} className="mt-4 w-full rounded-xl border border-white/10 bg-white/[.04] p-3 text-sm text-white outline-none focus:border-primary"/>{game.mode==="songs"&&<input value={trackLink} onChange={e=>setTrackLink(e.target.value)} placeholder="Optional YouTube / Spotify link" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[.04] px-3 text-sm text-white"/>}<div className="mt-3 flex flex-wrap gap-2"><button onClick={submitEntry} disabled={!draft.trim()} className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-black disabled:opacity-40">Submit entry</button><button onClick={finishSubmissions} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold">End submissions</button></div></div></div>}
          {game.phase==="vote" && <div className="mt-6"><h3 className="text-lg font-bold">Vote for the winner</h3><p className="mt-1 text-xs text-muted-foreground">Read both entries, then each player votes. Votes are local and visible on this device.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{game.entries.map((entry,i)=><article key={i} className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs font-bold text-primary">{entry.player}</p><p className="mt-2 text-sm font-semibold">{entry.title}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{entry.detail}</p><button onClick={()=>castVote(i)} className="mt-4 w-full rounded-lg bg-white/[.08] py-2 text-xs font-bold hover:bg-primary hover:text-black"><Vote size={13} className="mr-1 inline"/> Vote for {entry.player}</button></article>)}</div><p className="mt-3 text-xs text-muted-foreground">{game.votes.length} vote(s) cast</p><button onClick={revealWinner} disabled={game.votes.length===0} className="mt-4 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-40">Reveal winner</button></div>}
          {game.phase==="result" && <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/[.07] p-6 text-center"><Crown className="mx-auto text-primary" size={34}/><p className="mt-3 text-xs font-bold tracking-widest text-primary">ROUND {game.round} RESULT</p><h3 className="mt-2 text-3xl font-black">{game.winner==="Tie"?"It's a tie!":`${game.winner} wins!`}</h3><p className="mt-2 text-sm text-muted-foreground">Votes: {game.entries.map((e,i)=>`${e.player} ${game.votes.filter(v=>v===i).length}`).join(" · ")}</p><button onClick={nextRound} className="mt-5 rounded-xl bg-white px-5 py-3 text-sm font-bold text-black"><RotateCcw className="mr-2 inline" size={15}/> Play next round</button><button onClick={()=>setGame(null)} className="ml-2 mt-5 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold">Exit match</button></div>}
        </div>}
      </div>
    </section>}

    {tab==="rooms" && <section className="mt-7 grid gap-5 lg:grid-cols-2">
      <div className="rounded-3xl border border-white/10 bg-[#111019] p-6 sm:p-8"><LockKeyhole className="text-primary" size={25}/><h2 className="mt-4 text-2xl font-bold">Create a private room</h2><p className="mt-2 text-sm text-muted-foreground">Set a name, choose a format and create a code.</p><input value={roomName} onChange={e=>setRoomName(e.target.value)} className="mt-5 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white" placeholder="Room name"/><div className="mt-3 grid grid-cols-2 gap-2"><button onClick={()=>setMode("rap")} className={`rounded-xl border p-3 text-sm ${mode==="rap"?"border-primary bg-primary/10":"border-white/10"}`}>Rap battle</button><button onClick={()=>setMode("songs")} className={`rounded-xl border p-3 text-sm ${mode==="songs"?"border-primary bg-primary/10":"border-white/10"}`}>Song battle</button></div><button onClick={createRoom} className="mt-4 w-full rounded-xl bg-white py-3 text-sm font-bold text-black"><Plus className="mr-2 inline" size={15}/> Create room</button>{roomMessage&&<p className="mt-3 text-xs text-amber-200">{roomMessage}</p>}</div>
      <div className="rounded-3xl border border-white/10 bg-white/[.025] p-6 sm:p-8"><h2 className="text-2xl font-bold">Join with a code</h2><p className="mt-2 text-sm text-muted-foreground">Codes currently resolve only in the same browser.</p><input value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())} placeholder="XXXX-XX" className="mt-5 h-12 w-full rounded-xl border border-white/10 bg-black/20 px-3 font-mono text-lg tracking-widest"/><button onClick={joinRoom} className="mt-3 w-full rounded-xl border border-white/10 py-3 text-sm font-bold hover:bg-white/10">Find room</button>{roomMessage&&<p className="mt-3 text-xs text-amber-200">{roomMessage}</p>}<div className="mt-6 border-t border-white/10 pt-4"><p className="text-xs font-bold tracking-widest text-muted-foreground">ROOMS ON THIS DEVICE</p>{rooms.length===0?<p className="mt-3 text-xs text-muted-foreground">No rooms created yet.</p>:rooms.map(r=><div key={r.code} className="mt-2 flex items-center justify-between rounded-xl bg-white/[.04] p-3"><div><p className="text-sm font-semibold">{r.name}</p><p className="text-xs text-muted-foreground">{r.mode==="rap"?"Rap battle":"Song battle"} · {r.code}</p></div><button onClick={()=>{setMode(r.mode);setTab("play");startGame(r.mode);}} className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-black">Play</button></div>)}</div></div>
      <div className="lg:col-span-2 flex gap-3 rounded-2xl border border-amber-300/15 bg-amber-300/[.04] p-4 text-xs leading-5 text-amber-100/80"><LockKeyhole size={16} className="mt-0.5 shrink-0"/><p>Private room codes are a local prototype right now. They do not invite people across devices yet. Real invite-only rooms need a shared Cloudflare service.</p></div>
    </section>}

    {tab==="tournaments" && <section className="mt-7 grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
      <div className="rounded-3xl border border-white/10 bg-[#111019] p-6 sm:p-8"><Trophy className="text-primary" size={26}/><h2 className="mt-4 text-2xl font-bold">Build a bracket</h2><p className="mt-2 text-sm text-muted-foreground">Create a knockout tournament for 2–16 players.</p><input value={tournamentName} onChange={e=>setTournamentName(e.target.value)} className="mt-5 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white" placeholder="Tournament name"/><textarea value={entrantText} onChange={e=>setEntrantText(e.target.value)} rows={4} className="mt-3 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white" placeholder="Names separated by commas"/><button onClick={createTournament} className="mt-3 w-full rounded-xl bg-white py-3 text-sm font-bold text-black">Generate bracket</button>{tournamentMessage&&<p className="mt-3 text-xs text-primary">{tournamentMessage}</p>}</div>
      <div className="rounded-3xl border border-white/10 bg-white/[.025] p-6 sm:p-8"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-widest text-primary">KNOCKOUT BRACKET</p><h2 className="mt-2 text-2xl font-bold">{tournamentName}</h2></div><Crown className="text-primary"/></div>{bracket.length===0?<p className="mt-8 rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-muted-foreground">Your matchups will appear here after you generate a bracket.</p>:<><p className="mt-3 text-xs text-muted-foreground">Round {roundIndex} · choose one winner per matchup to advance.</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{bracket.map((pair,i)=><div key={i} className="rounded-xl border border-white/10 bg-black/20 p-4"><p className="mb-3 text-[10px] font-bold tracking-widest text-muted-foreground">MATCH {i+1}</p>{pair.map((player,j)=><button key={j} disabled={player==="BYE"} onClick={()=>setRoundWinners(old=>{const next=[...old];next[i]=player;return next;})} className={`mb-2 w-full rounded-lg px-3 py-3 text-left text-sm ${roundWinners[i]===player?"bg-primary text-black font-bold":"bg-white/[.06] hover:bg-white/[.12]"}`}>{player}{player==="BYE"?" · automatic":""}</button>)}{pair[1]==="BYE"&&roundWinners[i]!==pair[0]&&<button onClick={()=>setRoundWinners(old=>{const n=[...old];n[i]=pair[0];return n;})} className="text-xs text-primary">Advance {pair[0]}</button>}</div>)}</div><button onClick={advanceTournament} className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Advance winners <ArrowRight className="ml-2 inline" size={15}/></button></>}</div>
    </section>}
    <footer className="mt-8 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[.025] p-4 text-xs leading-5 text-muted-foreground"><Users size={16} className="mt-0.5 shrink-0"/><p><b className="text-white">Prototype status:</b> You can play a complete pass-and-play match and advance a local tournament on one device. Public matchmaking, cross-device rooms, live synchronized voting and real invites are not connected yet.</p></footer>
  </main>;
}
