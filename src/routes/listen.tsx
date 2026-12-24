import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownToLine, Disc3, Headphones, ListMusic, LoaderCircle, Music2, Play, Radio, Shuffle } from "lucide-react";
import { usePlayer } from "@/components/ghost/player-context";
import type { Track } from "@/lib/music/types";

type YTTrack = { videoId: string; title: string; artist: string; thumbnail: string | null; duration?: string | null; album?: string | null };
type PlaylistData = { title?: string; author?: string; thumbnail?: string | null; tracks: YTTrack[]; error?: string };
type SpotifyTrack = { title: string; artist: string };
type Source = "youtube" | "spotify";
type SavedPlaylist = { key: string; source: Source; url: string; data: PlaylistData; savedAt: number };
const SAVED_KEY = "ghost-saved-playlists-v1";
const API = "https://ghostmusic-s8vd.onrender.com";
function seconds(value?: string | null) { return value ? value.split(":").reduce((n,p)=>n*60+Number(p),0) : 0; }
function asTrack(song: YTTrack): Track {
  return { id:"yt-"+song.videoId, title:song.title, artist:song.artist||"Unknown artist", albumId:song.videoId, albumTitle:song.album||"YouTube Music playlist", durationSec:seconds(song.duration), art:0, genre:"unknown", playable:true, sourceId:"youtube-iframe", youtubeId:song.videoId, sourceUrl:"https://www.youtube.com/watch?v="+song.videoId, thumbnail:song.thumbnail||undefined };
}
export const Route = createFileRoute("/listen")({ head:()=>({meta:[{title:"GHOST — Listen differently"},{name:"description",content:"An interactive listening space for your YouTube Music playlists."}]}), component:ListeningRoom });

function ListeningRoom() {
  const player=usePlayer();
  const [url,setUrl]=useState("");
  const [source,setSource]=useState<Source>("youtube");
  const [playlist,setPlaylist]=useState<PlaylistData|null>(null);
  const [saved,setSaved]=useState<SavedPlaylist[]>([]);
  const [savedReady,setSavedReady]=useState(false);
  useEffect(()=>{ try { const raw=localStorage.getItem(SAVED_KEY); if(raw) { const parsed=JSON.parse(raw); if(Array.isArray(parsed)) setSaved(parsed); } } catch { /* ignore invalid local saved data */ } setSavedReady(true); },[]);
  useEffect(()=>{ if(savedReady) { try { localStorage.setItem(SAVED_KEY,JSON.stringify(saved)); } catch { setError("Your browser storage is full; this playlist may not be saved."); } } },[saved,savedReady]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [visual,setVisual]=useState(false);
  const [shuffle,setShuffle]=useState(false);
  const tracks=playlist?.tracks??[];
  const queue=tracks.map(asTrack);
  async function importPlaylist(event:FormEvent) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      let data: PlaylistData;
      if(source==="youtube") {
        let id="";
        try {
          const parsed=new URL(url.trim());
          if(!["music.youtube.com","www.youtube.com","youtube.com","youtu.be"].includes(parsed.hostname)) throw new Error();
          id=parsed.searchParams.get("list")||"";
          if(!id&&parsed.hostname==="youtu.be") id=parsed.pathname.slice(1);
        } catch { throw new Error("Paste a valid YouTube Music playlist link."); }
        if(!id) throw new Error("I could not find a playlist ID in that link.");
        const response=await fetch(API+"/api/playlists/"+encodeURIComponent(id));
        const result=await response.json() as PlaylistData;
        if(!response.ok||!result.tracks?.length) throw new Error(result.error||"Could not load that playlist. Make sure it is public.");
        data=result;
      } else {
        const response=await fetch(API+"/api/spotify-playlist?url="+encodeURIComponent(url.trim()));
        const result=await response.json() as {tracks?:SpotifyTrack[];error?:string};
        if(!response.ok||!result.tracks?.length) throw new Error(result.error||"Could not import that Spotify playlist.");
        const resolved: YTTrack[]=[];
        for(const item of result.tracks) {
          const search=await fetch(API+"/api/search?q="+encodeURIComponent(item.title+" "+item.artist)+"&limit=5");
          if(!search.ok) continue;
          const matches=await search.json() as {results?:YTTrack[]};
          const best=matches.results?.[0];
          if(best?.videoId) resolved.push({...best,title:item.title,artist:item.artist});
        }
        if(!resolved.length) throw new Error("Spotify tracks were found, but GHOST could not match them to YouTube playback.");
        data={title:"Spotify playlist",author:"Imported from Spotify",tracks:resolved};
      }
      setPlaylist(data); setVisual(false);
      const key=source+":"+url.trim().replace(/\/$/,"");
      setSaved(previous=>[{key,source,url:url.trim(),data,savedAt:Date.now()},...previous.filter(item=>item.key!==key)]);
    } catch(e) {
      if(e instanceof TypeError && /fetch/i.test(e.message)) {
        setError("GHOST could not connect to its music server. The server may be waking up or unavailable — wait a moment and try again.");
      } else {
        setError(e instanceof Error?e.message:"Playlist import failed.");
      }
    }
    finally {setLoading(false);}
  }
  function openSaved(item:SavedPlaylist) { setSource(item.source); setUrl(item.url); setPlaylist(item.data); setVisual(false); setError(""); }
  function play(index=0) {
    if(!queue.length)return;
    const order=shuffle?[...queue].sort(()=>Math.random()-.5):queue;
    player.playTracks(order,Math.min(index,order.length-1));
  }
  return <div className="min-h-full px-4 pb-24 pt-5 sm:px-8 lg:px-12">
    <header className="mx-auto flex max-w-[1480px] items-center justify-between">
      <div className="flex items-center gap-3 text-sm font-black tracking-[.32em]"><span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Radio size={19}/></span>GHOST <span className="font-medium tracking-[.2em] text-muted-foreground">MUSIC</span></div>
      <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[.035] px-4 py-2 text-[10px] font-bold tracking-[.2em] text-muted-foreground sm:flex"><span className="size-1.5 animate-pulse rounded-full bg-primary"/> LISTENING ROOM</span>
      <a href="https://music.youtube.com" target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-foreground">YouTube Music ↗</a>
    </header>
    <section className="mx-auto mt-10 grid max-w-[1480px] gap-7 xl:grid-cols-[1.15fr_.85fr]">
      <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-[#111019] p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-28 size-[430px] rounded-full bg-violet-600/20 blur-[110px]"/>
        <div className="relative">
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.24em] text-primary"><Headphones size={14}/> YOUR PLAYLIST, REIMAGINED</div>
          <h1 className="mt-10 text-5xl font-black leading-[.98] tracking-[-.065em] text-white sm:text-7xl">Your sound.<br/><span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-white bg-clip-text text-transparent">Your space.</span></h1>
          <p className="mt-5 max-w-lg text-sm leading-6 text-white/45">Import a Spotify or YouTube Music playlist and step into a listening experience built around it.</p>
          <div className="mt-8 inline-flex rounded-xl border border-white/10 bg-black/30 p-1">
            <button type="button" onClick={()=>{setSource("youtube");setError("");}} className={`rounded-lg px-4 py-2 text-xs font-bold transition ${source==="youtube"?"bg-white text-black":"text-white/50 hover:text-white"}`}>YouTube Music</button>
            <button type="button" onClick={()=>{setSource("spotify");setError("");}} className={`rounded-lg px-4 py-2 text-xs font-bold transition ${source==="spotify"?"bg-[#1ed760] text-black":"text-white/50 hover:text-white"}`}>Spotify</button>
          </div>
          <form onSubmit={importPlaylist} className="mt-3 flex flex-col gap-2 rounded-2xl border border-white/10 bg-black/30 p-2 sm:flex-row">
            <input value={url} onChange={e=>setUrl(e.target.value)} placeholder={source==="spotify"?"Paste your Spotify playlist link…":"Paste your YouTube Music playlist link…"} aria-label={source==="spotify"?"Spotify playlist URL":"YouTube Music playlist URL"} className="h-12 min-w-0 flex-1 bg-transparent px-4 text-sm text-white outline-none placeholder:text-white/30"/>
            <button disabled={loading||!url.trim()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-black transition hover:bg-violet-100 disabled:opacity-50">{loading?<LoaderCircle size={17} className="animate-spin"/>:<ArrowDownToLine size={17}/>} {loading?"Importing…":"Import playlist"}</button>
          </form>
          {error&&<p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
          {saved.length>0&&<div className="mt-5"><p className="mb-2 text-[10px] font-bold tracking-[.2em] text-white/35">SAVED IN THIS BROWSER</p><div className="flex flex-wrap gap-2">{saved.map(item=><button type="button" key={item.key} onClick={()=>openSaved(item)} className="max-w-full truncate rounded-full border border-white/10 bg-white/[.06] px-3 py-2 text-xs text-white/75 transition hover:bg-white/10">{item.data.title||"Saved playlist"} · {item.data.tracks.length}</button>)}</div></div>}
          <div className="mt-5 flex flex-wrap gap-4 text-[11px] text-white/35"><span>↳ Spotify + YouTube Music</span><span>↳ YouTube playback matching</span><span>↳ Interactive queue</span><span>↳ Saved playlists</span></div>
        </div>
      </div>
      <div className="relative flex min-h-[350px] flex-col items-center justify-center overflow-hidden rounded-[30px] border border-white/10 bg-[#0d0c13] p-7 text-center">
        <div className="pointer-events-none absolute inset-0" style={{background:"radial-gradient(ellipse at 50% 45%, rgba(139,92,246,.2), transparent 60%)"}}/>
        {playlist?<div className="relative w-full">
          {playlist.thumbnail?<img src={playlist.thumbnail} alt="" className="mx-auto aspect-square w-44 rounded-2xl object-cover shadow-2xl"/>:<div className="mx-auto flex size-44 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-900"><Disc3 size={64}/></div>}
          <p className="mt-6 text-[10px] font-bold tracking-[.25em] text-primary">NOW IN YOUR ROOM</p>
          <h2 className="mt-2 text-2xl font-extrabold text-white">{playlist.title||"Your playlist"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{playlist.author||"YouTube Music"} · {tracks.length} tracks</p>
          <div className="mt-7 flex justify-center gap-3">
            <button onClick={()=>play(0)} className="flex size-14 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"><Play size={22} fill="currentColor"/></button>
            <button onClick={()=>setShuffle(v=>!v)} aria-pressed={shuffle} className={`flex size-14 items-center justify-center rounded-full border ${shuffle?"border-primary bg-primary/20 text-primary":"border-white/15 text-white/70"}`}><Shuffle size={19}/></button>
          </div>
        </div>:<div className="relative">
          <div className="mx-auto flex size-28 items-center justify-center rounded-[28px] border border-white/10 bg-white/[.035] shadow-[0_0_80px_rgba(139,92,246,.12)]"><Disc3 size={54} strokeWidth={1} className="text-violet-300"/></div>
          <div className="mt-7 flex h-10 items-end justify-center gap-1.5">{Array.from({length:25},(_,i)=><span key={i} className="w-1 rounded-full bg-gradient-to-t from-violet-600 to-fuchsia-200" style={{height:`${10+(i*17)%29}px`,opacity:.35+((i*7)%6)/10}}/>)}</div>
          <h2 className="mt-7 text-xl font-bold text-white">A room for your music</h2><p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">Import a playlist to bring its artwork, tracks, and controls to life.</p>
        </div>}
      </div>
    </section>
    {playlist&&<section className="mx-auto mt-10 max-w-[1480px]">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[.24em] text-primary">THE COLLECTION</p><h2 className="mt-2 text-3xl font-extrabold text-white">{playlist.title||"Playlist"} <span className="text-base font-medium text-muted-foreground">({tracks.length})</span></h2></div>
        <div className="flex gap-2"><button onClick={()=>setVisual(false)} className={`rounded-full px-4 py-2 text-xs font-semibold ${!visual?"bg-white text-black":"bg-white/5 text-white/55"}`}><ListMusic size={14} className="mr-2 inline"/>Tracks</button><button onClick={()=>setVisual(true)} className={`rounded-full px-4 py-2 text-xs font-semibold ${visual?"bg-white text-black":"bg-white/5 text-white/55"}`}><Disc3 size={14} className="mr-2 inline"/>Visual</button></div>
      </div>
      {!visual?<div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-white/[.025]">{tracks.map((song,index)=>{const selected=player.current?.id==="yt-"+song.videoId;return <button key={song.videoId} onClick={()=>player.playTracks(queue,index)} className="group grid w-full grid-cols-[28px_44px_minmax(0,1fr)_auto] items-center gap-3 border-b border-white/[.055] px-4 py-3 text-left transition last:border-0 hover:bg-white/[.055] sm:grid-cols-[34px_48px_minmax(0,1fr)_80px]">
        <span className="text-center text-xs tabular-nums text-white/30">{selected&&player.isPlaying?"♫":String(index+1).padStart(2,"0")}</span>
        {song.thumbnail?<img src={song.thumbnail} alt="" loading="lazy" className="size-11 rounded-lg object-cover"/>:<div className="flex size-11 items-center justify-center rounded-lg bg-white/10"><Music2 size={16}/></div>}
        <span className="min-w-0"><span className={`block truncate text-sm font-semibold ${selected?"text-violet-200":"text-white/90"}`}>{song.title}</span><span className="mt-1 block truncate text-xs text-white/40">{song.artist}</span></span><span className="text-xs tabular-nums text-white/35">{song.duration||"—:—"}</span>
      </button>})}</div>:<div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{tracks.slice(0,30).map((song,index)=><button key={song.videoId} onClick={()=>player.playTracks(queue,index)} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[.035] text-left"><div className="aspect-square overflow-hidden">{song.thumbnail?<img src={song.thumbnail} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-110"/>:<div className="flex size-full items-center justify-center bg-gradient-to-br from-violet-500/40 to-fuchsia-900/50"><Disc3 size={34}/></div>}</div><div className="p-3"><p className="truncate text-xs font-bold text-white">{song.title}</p><p className="mt-1 truncate text-[11px] text-white/40">{song.artist}</p></div></button>)}</div>}
    </section>}
    <footer className="mx-auto mt-14 flex max-w-[1480px] justify-between border-t border-white/10 pt-5 text-[10px] tracking-[.16em] text-white/25"><span>GHOST MUSIC</span><span>BUILT FOR THE LISTENING EXPERIENCE</span></footer>
  </div>;
}
