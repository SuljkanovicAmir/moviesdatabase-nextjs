import { NextRequest, NextResponse } from "next/server";

export interface MoodResult {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
}

export interface MoodApiResponse {
  mediaType: 'movie' | 'tv';
  results: MoodResult[];
}

const SYSTEM_PROMPT = `You are a movie expert. Suggest 15 titles for a mood. Return JSON: { "mediaType": "movie" or "tv", "titles": ["Title 1", ...] }`;

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json() as { prompt?: string };

    const geminiKey = process.env.GEMINI_API_KEY;
    const tmdbKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;

    if (!geminiKey || !tmdbKey) {
      return NextResponse.json({ error: 'not configured' }, { status: 503 });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${geminiKey}`;

    const geminiRes = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errorData = await geminiRes.text();
      console.error("Gemini API Error:", geminiRes.status, errorData);
      return NextResponse.json({ mediaType: 'movie', results: [] } satisfies MoodApiResponse);
    }

    const data = await geminiRes.json() as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    const geminiOutput = JSON.parse(text) as { mediaType: 'movie' | 'tv'; titles: string[] };

    if (!geminiOutput.titles?.length) {
      return NextResponse.json({ mediaType: 'movie', results: [] } satisfies MoodApiResponse);
    }

    const searches = await Promise.all(
      geminiOutput.titles.map(async (title) => {
        const res = await fetch(
          `https://api.themoviedb.org/3/search/${geminiOutput.mediaType}?query=${encodeURIComponent(title)}&language=en-US&api_key=${tmdbKey}`,
        );
        const searchData = await res.json() as { results?: MoodResult[] };
        return searchData.results?.[0] ?? null;
      }),
    );

    return NextResponse.json({
      mediaType: geminiOutput.mediaType,
      results: searches.filter((r): r is MoodResult => r !== null),
    } satisfies MoodApiResponse);
  } catch (err) {
    console.error("Mood API error:", err);
    return NextResponse.json({ mediaType: 'movie', results: [] } satisfies MoodApiResponse);
  }
}
