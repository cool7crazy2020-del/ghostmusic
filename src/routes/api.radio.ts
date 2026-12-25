import { createFileRoute } from "@tanstack/react-router";

type DeezerArtist = { id: number; name: string };
type DeezerTrack = { artist?: DeezerArtist };
type YoutubeItem = { id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string; thumbnails?: { high?: { url?: string }; medium?: { url?: string } } } };

async function deezer<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch { return null; }
}

export const Route = createFileRoute("/api/radio")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const params = new URL(request.url).searchParams;
        const query = params.get("q")?.trim();
        const excluded = new Set((params.get("exclude") ?? "").split(",").filter(Boolean));
        if (!query || query.length > 160) return Response.json({ error: "Enter a song or artist." }, { status: 400 });

        // Resolve the seed to an artist, then ask Deezer for genuinely related artists.
        const [artistData, trackData] = await Promise.all([
          deezer<{ data?: DeezerArtist[] }>(`https://api.deezer.com/search/artist?q=${encodeURIComponent(query)}&limit=5`),
          deezer<{ data?: DeezerTrack[] }>(`https://api.deezer.com/search/track?q=${encodeURIComponent(query)}&limit=5`),
        ]);
        const normalized = query.toLowerCase();
        const direct = artistData?.data?.find((a) => a.name.toLowerCase() === normalized) ?? artistData?.data?.[0];
        const seedArtist = direct ?? trackData?.data?.[0]?.artist;
        if (!seedArtist) return Response.json({ error: "Couldn't identify that artist. Try a more specific artist or song." }, { status: 404 });

        const relatedData = await deezer<{ data?: DeezerArtist[] }>(`https://api.deezer.com/artist/${seedArtist.id}/related`);
        const related = (relatedData?.data?.length ? relatedData.data : (artistData?.data ?? [])).filter((a) => a.id !== seedArtist.id).slice(0, 12);
        const artistNames = [seedArtist.name, ...related.map((a) => a.name)];
        const key = process.env.YOUTUBE_API_KEY;
        if (!key) return Response.json({ error: "YouTube API key is not configured." }, { status: 500 });

        // One YouTube search per refill keeps API quota use bounded; rotate through related names.
        const offset = Number(params.get("page") ?? 0) || 0;
        const rotated = [...artistNames.slice(1 + (offset * 4) % Math.max(1, related.length)), ...artistNames.slice(1, 1 + (offset * 4) % Math.max(1, related.length))];
        const selected = rotated.slice(0, 5);
        const q = selected.length ? selected.map((name) => `"${name}"`).join(" | ") + " official audio" : `${seedArtist.name} similar artists music`;
        const youtubeUrl = new URL("https://www.googleapis.com/youtube/v3/search");
        youtubeUrl.search = new URLSearchParams({ part: "snippet", type: "video", videoCategoryId: "10", maxResults: "25", q, key }).toString();
        try {
          const response = await fetch(youtubeUrl);
          const data = await response.json() as { items?: YoutubeItem[] };
          if (!response.ok) return Response.json({ error: "YouTube discovery is temporarily unavailable." }, { status: 502 });
          const results = (data.items ?? []).filter((item) => item.id?.videoId && !excluded.has(item.id.videoId)).map((item) => ({
            videoId: item.id!.videoId!,
            title: item.snippet?.title ?? "Unknown track",
            artist: item.snippet?.channelTitle ?? "Unknown artist",
            thumbnail: item.snippet?.thumbnails?.high?.url ?? item.snippet?.thumbnails?.medium?.url ?? null,
          }));
          return Response.json({ seedArtist: seedArtist.name, relatedArtists: related.map((a) => a.name), results });
        } catch {
          return Response.json({ error: "Could not connect to music discovery." }, { status: 502 });
        }
      },
    },
  },
});
