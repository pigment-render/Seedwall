"use client";

import { Children, useState } from "react";

/**
 * A name filter over server-rendered cards. The cards stay plain HTML: `names` lines up with `children`, and
 * ones that don't match are hidden.
 */
export function CollectionFinder({ names, children }: { names: string[]; children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = names.map((n) => words.every((w) => n.toLowerCase().includes(w)));
  const count = hit.filter(Boolean).length;
  return (
    <>
      <div className="finder">
        <label className="visually-hidden" htmlFor="finder-q">Find a collection</label>
        <input id="finder-q" className="input" type="search" placeholder="Find a collection: jets, ocean, grid" value={query} onChange={(e) => setQuery(e.target.value)} />
        <p aria-live="polite">{count === 1 ? "1 collection" : `${count} collections`}</p>
      </div>
      <ul className="collections">
        {Children.toArray(children).map((card, i) => <li key={names[i]} hidden={!hit[i]}>{card}</li>)}
      </ul>
      {!count && <p className="empty">No collection matches “{query}”. Try a colour, a place or a shape.</p>}
    </>
  );
}
