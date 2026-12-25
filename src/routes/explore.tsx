import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Disc3, LoaderCircle, Play, Radio, RefreshCw, Search, SkipForward, Sparkles, Waves } from "lucide-react";
import { Page } from "@/components/ghost/page-parts";
import { usePlayer } from "@/components/ghost/player-context";
import type { Track } from "@/lib/music/types";

type SongResult = { videoId: string; title: string; artist: string; thumbnail: string | null };
type RadioResponse = { results?: SongResult[]; seedArtist?: string; relatedArtists?: string[]; error?: string };
function toTrack(song: SongResult): Track {
  return { id: `yt-${song.videoId}`, title: song.title, artist: song.artist || "Unknown artist", albumId: song.videoId, albumTitle: "Ghost Radio", durationSec: 0, art: 0, genre: "radio", playable: true, sourceId: "youtube-iframe", youtubeId: song.videoId, sourceUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(song.videoId)}`, thumbnail: song.thumbnail || undefined };
}
async function discover(term: string, exclude: Set<string>, page: number): Promise<RadioResponse> {
  const ids = [...exclude].slice(-180).join(",");
  const response = await fetch(`/api/radio?q=${encodeURIComponent(term)}&page=${page}&exclude=${encodeURIComponent(ids)}`);
  const data = await response.json() as RadioResponse;
  if (!response.ok) throw new Error(data.error || "Radio discovery failed.");
  return data;
}
export const Route = createFileRoute("/explore")({ head: () => ({ meta: [{ title: "Ghost Radio — GHOST Music" }, { name: "description", content: "A related-artist radio station that keeps discovering music." }] }), component: GhostRadio });

function GhostRadio() {
  const { playTracks, playTrack, addTracksToQueue, queue, index, current, isPlaying, next } = usePlayer();
  const [query, setQuery] = useState("");
  const [seed, setSeed] = useState("");
  const [songs, setSongs] = useState<SongResult[]>([]);
  const [related, setRelated] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [filling, setFilling] = useState(false);
  const [radioOn, setRadioOn] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const seenRef = useRef(new Set<string>());
  const lockRef = useRef(false);
  const pageRef = useRef(0);

  async function startStation(event?: FormEvent, term = query) {
    event?.preventDefault();
    const value = term.trim();
    if (!value || loading) return;
    setLoading(true); setError(""); setRadioOn(false); lockRef.current = false;
    seenRef.current = new Set(); pageRef.current = 0; setPage(0);
    try {
      const data = await discover(value, seenRef.current, 0);
      const initial = (data.results ?? []).filter((song, i, all) => song.videoId && all.findIndex((x) => x.videoId === song.videoId) === i);
      if (!initial.length) throw new Error("No related tracks came back. Try another artist or song.");
      initial.forEach((song) => seenRef.current.add(song.videoId));
      setSongs(initial);
      setSeed(data.seedArtist || value);
      setRelated(data.relatedArtists ?? []);
      setQuery(value);
      playTracks(initial.map(toTrack));
      setRadioOn(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ghost Radio couldn't connect.");
      setSongs([]);
    } finally { setLoading(false); }
  }

  useEffect(() => {
    if (!radioOn || !seed || lockRef.current || queue.length === 0 || index < 0) return;
    const remaining = queue.length - index - 1;
    if (remaining > 8) return;
    let cancelled = false;
    lockRef.current = true;
    setFilling(true);
    const nextPage = pageRef.current + 1;
    void discover(seed, seenRef.current, nextPage).then((data) => {
      if (cancelled) return;
      const fresh = (data.results ?? []).filter((song, i, all) => song.videoId && !seenRef.current.has(song.videoId) && all.findIndex((x) => x.videoId === song.videoId) === i);
      fresh.forEach((song) => seenRef.current.add(song.videoId));
      if (fresh.length) {
        pageRef.current = nextPage;
        setPage(nextPage);
        setSongs((old) => [...old, ...fresh]);
        addTracksToQueue(fresh.map(toTrack));
      }
      lockRef.current = false;
      setFilling(false);
    }).catch(() => {
      if (!cancelled) { lockRef.current = false; setFilling(false); }
    });
    return () => { cancelled = true; };
  }, [radioOn, seed, queue.length, index, addTracksToQueue]);

  const playing = radioOn && !!current && queue.length > 0;
  return <Page>
    <div className="mx-auto mt-6 max-w-6xl">
      <section className="relative isolate overflow-hidden rounded-[30px] border border-white/10 bg-[#09090d] px-5 py-7 text-white shadow-2xl sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -right-20 -top-32 size-[430px] rounded-full bg-violet-600/25 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-48 left-1/4 size-[430px] rounded-full bg-fuchsia-600/20 blur-[110px]" />
        <div className="relative grid gap-8 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.3em] text-violet-300"><Radio size={14}/> GHOST MUSIC / RADIO 001</div>
            <h1 className="mt-8 text-5xl font-black leading-[.9] tracking-[-.075em] sm:text-7xl">No repeats.<br/><span className="text-violet-300">No dead air.</span></h1>
            <p className="mt-5 max-w-md text-sm leading-6 text-white/55">Start with one artist or track. Ghost finds related artists and keeps adding new music before the queue runs dry.</p>
            <form onSubmit={(e) => startStation(e)} className="mt-7 flex max-w-xl items-center gap-2 rounded-2xl border border-white/10 bg-white/[.06] p-2">
              <Search size={17} className="ml-2 shrink-0 text-white/40"/>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Artist or track to start from" aria-label="Artist or track" className="h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"/>
              <button disabled={loading || !query.trim()} className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-black transition hover:bg-violet-200 disabled:opacity-50">{loading ? <LoaderCircle size={15} className="animate-spin"/> : <Sparkles size={15}/>} Tune in</button>
            </form>
            {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
            <div className="mt-4 flex flex-wrap gap-2">{["Frank Ocean","SZA","Tyler, The Creator","Playboi Carti"].map((name) => <button key={name} onClick={() => { setQuery(name); void startStation(undefined,name); }} className="rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-white/55 transition hover:border-violet-300/60 hover:text-white">{name}</button>)}</div>
          </div>
          <div className="relative mx-auto flex w-full max-w-sm flex-col items-center justify-center rounded-[26px] border border-white/10 bg-white/[.045] p-6 text-center lg:mb-1">
            <div className="absolute right-4 top-4 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-white/35"><span className={playing ? "size-1.5 animate-pulse rounded-full bg-emerald-400" : "size-1.5 rounded-full bg-white/20"}/>{playing ? "On air" : "Standby"}</div>
            <div className="relative mt-5 flex size-44 items-center justify-center rounded-full border border-violet-300/20 bg-[radial-gradient(circle_at_35%_30%,#51406e,#17121f_55%,#08080b)] shadow-[0_0_70px_rgba(139,92,246,.18)]">
              <div className="absolute inset-3 rounded-full border border-white/10"/>
              <div className="absolute inset-7 rounded-full border border-white/10"/>
              <div className="flex size-16 items-center justify-center rounded-full bg-[#09090d] text-violet-200"><Disc3 size={31} className={playing && isPlaying ? "animate-spin" : ""}/></div>
            </div>
            <p className="mt-5 text-[9px] font-bold uppercase tracking-[.28em] text-violet-300">Now in rotation</p>
            <p className="mt-2 max-w-full truncate text-base font-bold">{current?.title || "Your next discovery"}</p>
            <p className="mt-1 max-w-full truncate text-xs text-white/45">{current?.artist || "Start a station to begin"}</p>
            <div className="mt-5 flex items-center gap-2">
              <button onClick={() => playing ? next() : void startStation(undefined, query)} disabled={!playing && !query.trim()} className="flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-bold text-black disabled:opacity-40"><SkipForward size={15}/> {playing ? "Skip track" : "Start station"}</button>
            </div>
          </div>
        </div>
      </section>

      {songs.length > 0 && <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.25em] text-primary"><Waves size={13}/> Station feed</p><h2 className="mt-2 text-2xl font-black tracking-tight">{seed} <span className="text-muted-foreground">radio</span></h2><p className="mt-1 text-xs text-muted-foreground">{songs.length} tracks discovered · {queue.length - index - 1} queued ahead</p></div>
            <button onClick={() => void startStation(undefined, query)} disabled={loading} className="flex h-9 items-center gap-2 rounded-full border border-border px-3 text-[11px] font-semibold hover:bg-accent disabled:opacity-50"><RefreshCw size={13}/> Reset station</button>
          </div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">{songs.map((song, i) => { const track = toTrack(song); const active = current?.id === track.id; return <button key={song.videoId} onClick={() => playTrack(track, songs.map(toTrack))} className="group flex w-full items-center gap-3 border-b border-border/70 px-3 py-3 text-left last:border-0 hover:bg-accent/60 sm:px-4">
            <span className="w-5 text-center text-[10px] tabular-nums text-muted-foreground">{active && isPlaying ? "♫" : String(i+1).padStart(2,"0")}</span>
            {song.thumbnail ? <img src={song.thumbnail} alt="" loading="lazy" className="size-11 rounded-lg object-cover"/> : <div className="flex size-11 items-center justify-center rounded-lg bg-muted"><Disc3 size={17}/></div>}
            <span className="min-w-0 flex-1"><span className={`block truncate text-sm font-semibold ${active ? "text-primary" : "text-foreground"}`}>{song.title}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{song.artist}</span></span>
            <Play size={14} className="mr-2 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100"/>
          </button>; })}</div>
        </div>
        <aside className="h-fit rounded-2xl border border-border bg-card p-5">
          <p className="text-[9px] font-bold uppercase tracking-[.25em] text-muted-foreground">Discovery engine</p>
          <div className="mt-4 flex items-center gap-2 text-sm font-bold"><Sparkles size={16} className="text-primary"/> Related artists</div>
          <div className="mt-3 flex flex-wrap gap-2">{related.slice(0,10).map((name) => <span key={name} className="rounded-full bg-muted px-3 py-1.5 text-[11px]">{name}</span>)}</div>
          <div className="my-5 h-px bg-border"/>
          <div className="flex items-center gap-2 text-sm font-bold"><Waves size={16} className="text-primary"/> Live queue</div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{filling ? "Finding the next wave of related music…" : `${queue.length - index - 1} tracks waiting. New tracks are searched automatically as you listen.`}</p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{filling ? <LoaderCircle size={13} className="animate-spin"/> : <span className="size-1.5 rounded-full bg-emerald-500"/>}{filling ? "Searching" : "Auto-fill active"}</div>
          {page > 0 && <p className="mt-2 text-[10px] text-muted-foreground">Discovery rounds: {page}</p>}
        </aside>
      </section>}
    </div>
  </Page>;
}
