import Image from 'next/image';
import Link from 'next/link';
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { MediaType } from '@/types/tmdb';

interface Props {
  id: number;
  title: string;
  posterPath: string | null;
  mediaType: MediaType;
}

export default function MediaCard({ id, title, posterPath, mediaType }: Props) {
  return (
    <Link href={`/${mediaType}/${id}`}>
      <div className="relative flex-shrink-0 cursor-pointer hover:scale-105 transition-transform duration-200">
        <Image
          src={posterPath ? IMG_SMALL + posterPath : '/blank.png'}
          alt={title}
          width={185}
          height={278}
          className="poster rounded"
        />
      </div>
    </Link>
  );
}
