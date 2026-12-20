"use client";

import { ChevronsLeftRight } from "lucide-react";
import Image from "next/image";
import { useId, useState, type CSSProperties } from "react";

export function Compare({ before, after, label, example, priority = false }: {
  priority?: boolean;
  before: string;
  after: string;
  label: string;
  example: string;
}) {
  const id = useId();
  const [position, setPosition] = useState(50);
  const styles = { "--compare-position": `${position}%` } as CSSProperties;

  return (
    <div className="ps-compare" style={styles}>
      <Image src="/art/comic-pet.webp" alt={after} fill preload={priority} sizes="(max-width: 759px) 93vw, 48vw" className="ps-compare-image" />
      <div className="ps-compare-before">
        <Image src="/art/real-pet.webp" alt={before} fill preload={priority} sizes="(max-width: 759px) 93vw, 48vw" className="ps-compare-image" />
      </div>
      <span className="ps-compare-divider" aria-hidden="true" />
      <span className="ps-compare-handle" aria-hidden="true"><ChevronsLeftRight size={22} /></span>
      <span className="ps-example-label">{example}</span>
      <span className="ps-compare-caption ps-caption-before" aria-hidden="true">{before}</span>
      <span className="ps-compare-caption ps-caption-after" aria-hidden="true">{after}</span>
      <label htmlFor={id} className="ps-sr-only">{label}</label>
      <input id={id} type="range" min={0} max={100} value={position} onChange={(event) => setPosition(event.currentTarget.valueAsNumber)} />
    </div>
  );
}
