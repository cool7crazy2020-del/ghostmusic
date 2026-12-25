import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Headphones, LoaderCircle, Play, Radio, RefreshCw, Search, Sparkles } from "lucide-react";
import { Page } from "@/components/ghost/page-parts";
import { usePlayer } from "@/components/ghost/player-context";
import type { Track } from "@/lib/music/types";

type SongResult = { videoId: string; title: string; artist: string; thumbnail: string | null; duration?: string | null; album?: string | null };
type SearchResponse = { results?: SongResult[]; error?: string };
const API = "https://ghostmusic-s8vd.onrender.com/api/search";
function toTrack(song: SongResult): Track {
  const durationSec = song.duration?.split(":").reduce((total, part) => total * 60 + Number(part), 0) ?? 0;
  return { id: `yt-${song.videoId}`, title: song.title, artist: song.artist || "Unknown artist", albumId: song.videoId, albumTitle: song.album || "Ghost Radio", durationSec: Number.isFinite(durationSec) ? durationSec : 0, art: 0, genre: "radio", playable: true, sourceId: "youtube-iframe", youtubeId: song.videoId, sourceUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(song.videoId)}`, thumbnail: song.thumbnail || undefined };
}
export const Route = createFileRoute("/explore")({ head: () => ({ meta: [{ title: "Ghost Radio — GHOST Music" }, { name: "description", content: "Start a station from any song or artist and discover your next favorite." }] }), component: GhostRadio });

function GhostRadio() {
  const { playTracks, playTrack, current, isPlaying } = usePlayer();
  const [query, setQuery] = useState("");
  const [seed, setSeed] = useState("");
  const [songs, setSongs] = useState<SongResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function findStation(event?: FormEvent, searchTerm = query) {
    event?.preventDefault();
    const term = searchTerm.trim();
    if (!term) return;
    setLoading(true); setError("");
    try {
      const response = await fetch(`${API}?q=${encodeURIComponent(term)}&limit=20`);
      const data = (await response.json()) as SearchResponse;
      if (!response.ok) throw new Error(data.error || "Could not build this station.");
      const unique = (data.results ?? []).filter((song, index, all) => song.videoId && all.findIndex((item) => item.videoId === song.videoId) === index);
      if (!unique.length) throw new Error("No playable matches found. Try another song or artist.");
      setSongs(unique); setSeed(term);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ghost Radio couldn't connect. Try again.");
      setSongs([]);
    } finally { setLoading(false); }
  }
  const tracks = songs.map(toTrack);

  return <Page>
    <section className="relative mt-7 overflow-hidden rounded-[28px] border border-white/10 bg-[#100e18] px-6 py-8 text-white sm:px-10 sm:py-11">
      <div className="pointer-events-none absolute -right-24 -top-32 size-[420px] rounded-full bg-violet-600/25 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 size-[360px] rounded-full bg-fuchsia-500/15 blur-[100px]" />
      <div className="relative">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.28em] text-violet-300"><Radio size={15} /> GHOST ORIGINAL</div>
        <h1 className="mt-7 text-5xl font-black tracking-[-.07em] sm:text-7xl">Ghost <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-white bg-clip-text text-transparent">Radio.</span></h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-white/55 sm:text-base">Pick one song or artist. We’ll build a station around that sound, so you can keep discovering.</p>
        <form onSubmit={(event) => findStation(event)} className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/10 bg-black/35 p-2 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-3 px-3"><Search size={18} className="shrink-0 text-white/35" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a song or artist…" aria-label="Search a song or artist" className="h-12 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35" /></div>
          <button disabled={loading || !query.trim()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-black transition hover:bg-violet-100 disabled:opacity-50">{loading ? <LoaderCircle size={17} className="animate-spin" /> : <Sparkles size={17} />}{loading ? "Finding your sound…" : "Create station"}</button>
        </form>
        {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-white/45">{["Frank Ocean", "Playboi Carti", "SZA", "Tyler, The Creator"].map((suggestion) => <button key={suggestion} type="button" onClick={() => { setQuery(suggestion); void findStation(undefined, suggestion); }} className="rounded-full border border-white/10 px-3 py-1.5 transition hover:border-violet-300/50 hover:text-white">{suggestion}</button>)}</div>
      </div>
    </section>

    {songs.length > 0 ? <section className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-primary">YOUR STATION</p><h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{seed}</h2><p className="mt-1 text-sm text-muted-foreground">{songs.length} tracks picked from your search</p></div>
        <div className="flex gap-2"><button type="button" onClick={() => void findStation(undefined, seed)} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold transition hover:bg-accent disabled:opacity-50"><RefreshCw size={14} /> Refresh</button><button type="button" onClick={() => playTracks(tracks)} className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-bold text-primary-foreground transition hover:opacity-90"><Play size={15} fill="currentColor" /> Play station</button></div>
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">{songs.map((song, index) => { const track = tracks[index]; const isCurrent = current?.id === track.id; return <button key={song.videoId} type="button" onClick={() => playTrack(track, tracks)} className="group flex w-full items-center gap-3 border-b border-border/70 px-3 py-3 text-left last:border-0 transition hover:bg-accent/60 sm:gap-4 sm:px-4">
        <span className="w-5 text-center text-xs tabular-nums text-muted-foreground">{isCurrent && isPlaying ? <span className="text-primary">♫</span> : index + 1}</span>
        {song.thumbnail ? <img src={song.thumbnail} alt="" loading="lazy" className="size-12 rounded-lg object-cover" /> : <div className="flex size-12 items-center justify-center rounded-lg bg-muted"><Headphones size={18} /></div>}
        <span className="min-w-0 flex-1"><span className={`block truncate text-sm font-semibold ${isCurrent ? "text-primary" : "text-foreground"}`}>{song.title}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{song.artist}</span></span>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition group-hover:bg-primary group-hover:text-primary-foreground"><Play size={15} fill="currentColor" /></span>
      </button>; })}</div>
      <p className="mt-3 text-xs text-muted-foreground">Playback uses the official YouTube player. Some videos may be unavailable outside YouTube.</p>
    </section> : <section className="mt-8 grid gap-4 sm:grid-cols-3">{[{ n: "01", title: "Start anywhere", body: "A song, an artist, or just a sound you’re into." }, { n: "02", title: "Find your next", body: "Get a station of music related to what you searched." }, { n: "03", title: "Keep it playing", body: "Play the station in your existing GHOST player." }].map((item) => <div key={item.n} className="rounded-2xl border border-border bg-card p-5"><span className="text-xs font-bold tracking-[.2em] text-primary">{item.n}</span><h2 className="mt-4 font-bold">{item.title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p></div>)}</section>}
  </Page>;
}
