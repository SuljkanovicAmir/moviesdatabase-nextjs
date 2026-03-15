import { NextRequest, NextResponse } from 'next/server';

export interface MoodParams {
  genres: number[];
  decade: string | null;
  minRating: number;
  mediaType: 'movie' | 'tv';
  sortBy: string;
}

const SYSTEM_PROMPT = `You are a movie/TV recommendation assistant. Given a user's mood description, return ONLY a JSON object with these exact fields:
- genres: array of TMDB genre IDs. Movie genres: 28=Action, 12=Adventure, 16=Animation, 35=Comedy, 80=Crime, 99=Documentary, 18=Drama, 10751=Family, 14=Fantasy, 36=History, 27=Horror, 10402=Music, 9648=Mystery, 10749=Romance, 878=Science Fiction, 53=Thriller, 10752=War, 37=Western. TV genres: 10759=Action & Adventure, 35=Comedy, 80=Crime, 99=Documentary, 18=Drama, 10751=Family, 10762=Kids, 9648=Mystery, 10763=News, 10764=Reality, 10765=Sci-Fi & Fantasy, 10766=Soap, 10767=Talk, 10768=War & Politics, 37=Western
- decade: one of "1950s","1960s","1970s","1980s","1990s","2000s","2010s","2020s" or null
- minRating: number 0-8 (0 = any, 7 = quality filter)
- mediaType: "movie" or "tv"
- sortBy: one of "popularity.desc", "vote_average.desc", "primary_release_date.desc"
Return only valid JSON, no markdown, no explanation.`;

const FALLBACK: MoodParams = {
  genres: [],
  decade: null,
  minRating: 0,
  mediaType: 'movie',
  sortBy: 'popularity.desc',
};

export async function POST(req: NextRequest) {
  const { prompt } = await req.json() as { prompt?: string };

  if (!prompt?.trim()) {
    return NextResponse.json({ error: 'prompt required' }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'AI not configured' }, { status: 503 });
  }

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
        }),
      }
    );

    if (!geminiRes.ok) {
      console.error('Gemini error:', geminiRes.status);
      return NextResponse.json(FALLBACK);
    }

    const data = await geminiRes.json() as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    // Strip markdown code fences if present
    const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim();

    const parsed = JSON.parse(cleaned) as MoodParams;
    return NextResponse.json(parsed);
  } catch (err) {
    console.error('Mood parse error:', err);
    return NextResponse.json(FALLBACK);
  }
}
