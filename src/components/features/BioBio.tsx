'use client';

import { useState } from 'react';

const LIMIT = 400;

export default function BioBio({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const short = text.length > LIMIT;
  const displayed = expanded || !short ? text : text.slice(0, LIMIT) + '…';

  return (
    <div>
      <p className="cast-biography">{displayed}</p>
      {short && (
        <button className="cast-bio-toggle" onClick={() => setExpanded((p) => !p)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
