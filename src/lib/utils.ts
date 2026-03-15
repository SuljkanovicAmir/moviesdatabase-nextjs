import { clsx, type ClassValue } from 'clsx';
import type { Timestamp } from 'firebase/firestore';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const chunkArray = <T>(arr: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
    arr.slice(i * size, i * size + size)
  );

export const formatTimestamp = (ts: Timestamp | undefined): string => {
  if (!ts) return '';
  return new Date(ts.seconds * 1000).toLocaleDateString();
};
