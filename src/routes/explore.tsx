import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Headphones, LoaderCircle, Play, Radio, RefreshCw, Search, Sparkles, Waves } from "lucide-react";
import { Page } from "@/components/ghost/page-parts";
import { usePlayer } from "@/components/ghost/player-context";
import type { Track } from "@/lib/music/types";

type SongResult = { videoId: string; title: string; artist: string; thumbnail: string | null; duration?: string | null; album?: string | null };
type SearchResponse = { results?: SongResult[]; error?: string };
const API = "https://ghostmusic-s8vd.onrender.com/api/search";
function toTrack(song: SongResult): Track {
  const durationSec = song.duration?.split(":").reduce((total, part) => total * 60 + Number(part), 0) ?? 0;
  return { id: `yt-${song.videoId}`, title: song.title, artist: song.artist || "Unknown artist", albumId: song.videoId, albumTitle: "Ghost Radio", durationSec: Number.isFinite(durationSec) ? durationSec : 0, art: 0, genre: "radio", playable: true, sourceId: "youtube-iframe", youtubeId: song.videoId, sourceUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(song.videoId)}`, thumbnail: song.thumbnail || undefined };
}
async function searchSongs(term: string): Promise<SongResult[]> {
  const response = await fetch(`${API}?q=${encodeURIComponent(term)}&limit=15`);
  const data = (await response.json()) as SearchResponse;
  if (!response.ok) throw new Error(data.error || "YouTube search failed.");
  return data.results ?? [];
}
export const Route = createFileRoute("/explore")({ head: () => ({ meta: [{ title: "Ghost Radio — GHOST Music" }, { name: "description", content: "An endless radio station that discovers music as you listen." }] }), component: GhostRadio });

function GhostRadio() {
  const { playTracks, playTrack, addTracksToQueue, queue, index, current, isPlaying } = usePlayer();
  const [query, setQuery] = useState("");
  const [seed, setSeed] = useState("");
  const [songs, setSongs] = useState<SongResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [filling, setFilling] = useState(false);
  const [radioOn, setRadioOn] = useState(false);
  const [error, setError] = useState("");
  const seenRef = useRef(new Set<string>());
  const fillLock = useRef(false);
  const artistRef = useRef("");

  async function findStation(event?: FormEvent, searchTerm = query) {
    event?.preventDefault();
    const term = searchTerm.trim();
    if (!term || loading) return;
    setLoading(true); setError(""); setRadioOn(false); fillLock.current = false;
    try {
      const results = await searchSongs(term);
      const unique = results.filter((song, i, all) => song.videoId && all.findIndex((x) => x.videoId === song.videoId) === i);
      if (!unique.length) throw new Error("No playable matches found. Try another song or artist.");
      seenRef.current = new Set(unique.map((song) => song.videoId));
      artistRef.current = unique[0]?.artist ?? term;
      setSongs(unique); setSeed(term); setQuery(term);
      playTracks(unique.map(toTrack));
      setRadioOn(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ghost Radio couldn't connect. Try again.");
      setSongs([]);
    } finally { setLoading(false); }
  }

  // Keep at least six upcoming tracks ready. Discoveries are deliberately
  // searched from related-artist and similar-song phrases, not just the seed artist.
  useEffect(() => {
    if (!radioOn || !seed || fillLock.current || queue.length === 0 || index < 0) return;
    const remaining = queue.length - index - 1;
    if (remaining > 5) return;
    let cancelled = false;
    fillLock.current = true;
    setFilling(true);
    const artist = artistRef.current || seed;
    const terms = [`songs like ${seed}`, `artists similar to ${artist}`, `new music similar to ${artist}`];
    void Promise.all(terms.map((term) => searchSongs(term).catch(() => []))).then((batches) => {
      if (cancelled) return;
      const artistKey = artist.toLowerCase().replace(/official|vevo|topic/g, "").trim();
      const candidates = batches.flat().filter((song) => {
        if (!song.videoId || seenRef.current.has(song.videoId)) return false;
        const channel = (song.artist || "").toLowerCase().replace(/official|vevo|topic/g, "").trim();
        // Prevent the station from simply becoming an artist's discography.
        if (artistKey.length > 2 && channel.includes(artistKey)) return false;
        return true;
      });
      const unique: SongResult[] = [];
      for (const song of candidates) {
        if (seenRef.current.has(song.videoId)) continue;
        seenRef.current.add(song.videoId);
        unique.push(song);
        if (unique.length >= 12) break;
      }
      if (unique.length) {
        setSongs((old) => [...old, ...unique]);
        addTracksToQueue(unique.map(toTrack));
      }
      fillLock.current = false;
      setFilling(false);
    }).catch(() => {
      if (!cancelled) { fillLock.current = false; setFilling(false); }
    });
    return () => { cancelled = true; };
  }, [radioOn, seed, queue.length, index, addTracksToQueue]);

  const stationPlaying = radioOn && queue.length > 0;
  return <Page>
    <section className="relative mt-7 overflow-hidden rounded-[28px] border border-white/10 bg-[#100e18] px-6 py-8 text-white sm:px-10 sm:py-11">
      <div className="pointer-events-none absolute -right-24 -top-32 size-[420px] rounded-full bg-violet-600/25 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 size-[360px] rounded-full bg-fuchsia-500/15 blur-[100px]" />
      <div className="relative">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.28em] text-violet-300"><Radio size={15} /> GHOST ORIGINAL · INFINITE DISCOVERY</div>
        <h1 className="mt-7 text-5xl font-black tracking-[-.07em] sm:text-7xl">Ghost <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-white bg-clip-text text-transparent">Radio.</span></h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-white/55 sm:text-base">One starting point. A station that moves beyond it. Discover related artists, new sounds, and tracks you haven’t heard yet.</p>
        <form onSubmit={(event) => findStation(event)} className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/10 bg-black/35 p-2 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-3 px-3"><Search size={18} className="shrink-0 text-white/35" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a song or artist…" aria-label="Search a song or artist" className="h-12 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35" /></div>
          <button disabled={loading || !query.trim()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-black transition hover:bg-violet-100 disabled:opacity-50">{loading ? <LoaderCircle size={17} className="animate-spin" /> : <Sparkles size={17} />}{loading ? "Tuning in…" : "Start radio"}</button>
        </form>
        {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-white/45">{["Frank Ocean", "Playboi Carti", "SZA", "Tyler, The Creator"].map((suggestion) => <button key={suggestion} type="button" onClick={() => { setQuery(suggestion); void findStation(undefined, suggestion); }} className="rounded-full border border-white/10 px-3 py-1.5 transition hover:border-violet-300/50 hover:text-white">{suggestion}</button>)}</div>
      </div>
    </section>

    {songs.length > 0 && <section className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.24em] text-primary"><Waves size={14} /> LIVE STATION</p><h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{seed}</h2><p className="mt-1 text-sm text-muted-foreground">{songs.length} discovered tracks · {stationPlaying ? "queue grows as you listen" : "station ready"}</p></div>
        <div className="flex items-center gap-2"><span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-[11px] text-muted-foreground">{filling ? <LoaderCircle size={13} className="animate-spin" /> : <span className="size-1.5 rounded-full bg-emerald-500" />}{filling ? "Finding more music" : "Auto-discovery on"}</span><button type="button" onClick={() => void findStation(undefined, seed)} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold transition hover:bg-accent disabled:opacity-50"><RefreshCw size={14} /> Restart</button></div>
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">{songs.map((song, index) => { const track = toTrack(song); const isCurrent = current?.id === track.id; return <button key={song.videoId} type="button" onClick={() => playTrack(track, songs.map(toTrack))} className="group flex w-full items-center gap-3 border-b border-border/70 px-3 py-3 text-left last:border-0 transition hover:bg-accent/60 sm:gap-4 sm:px-4">
        <span className="w-5 text-center text-xs tabular-nums text-muted-foreground">{isCurrent && isPlaying ? <span className="text-primary">♫</span> : index + 1}</span>
        {song.thumbnail ? <img src={song.thumbnail} alt="" loading="lazy" className="size-12 rounded-lg object-cover" /> : <div className="flex size-12 items-center justify-center rounded-lg bg-muted"><Headphones size={18} /></div>}
        <span className="min-w-0 flex-1"><span className={`block truncate text-sm font-semibold ${isCurrent ? "text-primary" : "text-foreground"}`}>{song.title}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{song.artist}</span></span>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition group-hover:bg-primary group-hover:text-primary-foreground"><Play size={15} fill="currentColor" /></span>
      </button>; })}</div>
      <p className="mt-3 text-xs text-muted-foreground">Ghost Radio adds more related tracks before your queue runs out. Playback stays in the official YouTube player.</p>
    </section>}
  </Page>;
}
