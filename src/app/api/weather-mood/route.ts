import { NextResponse } from 'next/server';

import type { TMDBMovie } from '@/types/tmdb';

interface WeatherMoodResponse {
  city: string;
  weather: string;
  icon: string;
  temp: number;
  moodText: string;
  results: TMDBMovie[];
}

interface MoodMapping {
  text: string;
  genreIds: number[];
}

function getMoodMapping(weatherMain: string, temp: number, isNight: boolean): MoodMapping {
  if (temp > 30)
    return { text: 'Too hot outside — cool off with laughs', genreIds: [35, 16, 10751] };
  if (temp < 0)
    return { text: 'Freezing out — warm up with a good story', genreIds: [10749, 18, 14] };

  switch (weatherMain) {
    case 'Thunderstorm':
      return { text: 'Storm outside — perfect for suspense', genreIds: [53, 27, 9648] };
    case 'Drizzle':
    case 'Rain':
      return { text: 'Rainy night — time for something cozy', genreIds: [18, 10749, 16] };
    case 'Snow':
      return { text: 'Snowy evening — grab a blanket', genreIds: [10751, 14, 12] };
    case 'Clear':
      return isNight
        ? { text: 'Clear night — dive into something deep', genreIds: [80, 53, 878] }
        : { text: 'Beautiful day — something uplifting', genreIds: [35, 12, 10402] };
    case 'Clouds':
      return { text: 'Overcast mood — something atmospheric', genreIds: [18, 878, 9648] };
    case 'Mist':
    case 'Fog':
    case 'Haze':
      return { text: 'Misty vibes — something mysterious', genreIds: [9648, 53, 14] };
    default:
      return { text: 'Perfect weather for a movie', genreIds: [18, 35, 12] };
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (!lat || !lon) {
      return NextResponse.json({ error: 'lat and lon required' }, { status: 400 });
    }

    const weatherKey = process.env.OPENWEATHER_API_KEY;
    const tmdbKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;

    if (!weatherKey || !tmdbKey) {
      return NextResponse.json({ error: 'not configured' }, { status: 503 });
    }

    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${weatherKey}&units=metric`,
    );
    if (!weatherRes.ok) {
      return NextResponse.json({ error: 'weather fetch failed' }, { status: 502 });
    }
    const weather = (await weatherRes.json()) as {
      name: string;
      weather: { main: string; icon: string }[];
      main: { temp: number };
      sys: { sunrise: number; sunset: number };
      dt: number;
    };

    const weatherMain = weather.weather[0]?.main ?? 'Clear';
    const icon = weather.weather[0]?.icon ?? '01d';
    const temp = Math.round(weather.main.temp);
    const isNight = weather.dt < weather.sys.sunrise || weather.dt > weather.sys.sunset;

    const mood = getMoodMapping(weatherMain, temp, isNight);

    const tmdbRes = await fetch(
      `https://api.themoviedb.org/3/discover/movie?api_key=${tmdbKey}&with_genres=${mood.genreIds.join(',')}&vote_average.gte=6.5&sort_by=popularity.desc&page=1`,
    );
    const tmdbData = (await tmdbRes.json()) as { results: TMDBMovie[] };

    const results = tmdbData.results.filter((m) => m.poster_path).slice(0, 6);

    return NextResponse.json({
      city: weather.name,
      weather: weatherMain,
      icon,
      temp,
      moodText: mood.text,
      results,
    } satisfies WeatherMoodResponse);
  } catch (err) {
    console.error('Weather-mood error:', err);
    return NextResponse.json({ error: 'internal error' }, { status: 500 });
  }
}
