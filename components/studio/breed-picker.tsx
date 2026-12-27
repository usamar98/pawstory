"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import type { Locale } from "@/lib/core";
import type { PetSpecies } from "@/lib/pet-look";
import { matchingBreeds } from "@/lib/breeds";
import { cinema } from "@/lib/cinema-copy";

export function BreedPicker({ locale, species, value, change }: {
  locale: Locale; species: PetSpecies; value: string; change: (breed: string) => void;
}) {
  const id = useId();
  const picker = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, focus] = useState(-1);
  const label = cinema(locale, species === "dog" ? "dogSearch" : "catSearch");
  const options = matchingBreeds(locale, species, value);
  function close() {
    focus(-1);
    setOpen(false);
  }
  // Closing on blur would move the Continue button between pointer-down and click.
  useEffect(() => {
    if (!open) return;
    function dismiss(event: MouseEvent) {
      if (event.target instanceof Node && !picker.current?.contains(event.target)) close();
    }
    document.addEventListener("click", dismiss);
    return () => document.removeEventListener("click", dismiss);
  }, [open]);
  function choose(breed: string) {
    change(breed);
    close();
  }
  return <div className="breed-picker" ref={picker}>
    <label htmlFor={id}><Search size={17} aria-hidden="true"/>{label}</label>
    <input id={id} type="search" name="breed" autoComplete="off" spellCheck={false}
      role="combobox" aria-autocomplete="list" aria-expanded={open} maxLength={60}
      aria-controls={open ? id+"-options" : undefined}
      aria-activedescendant={open && active >= 0 ? id+"-"+active : undefined}
      value={value} onChange={e => {
        change(e.target.value.replace(/[<>\r\n]/g, " "));
        focus(-1);
        setOpen(true);
      }}
      onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
      onKeyDown={e => {
        if (e.key === "Tab") { close(); return; }
        if (e.key === "Escape" && open) { e.preventDefault(); close(); return; }
        if (e.key === "Enter" && open) {
          e.preventDefault();
          if (options[active]) choose(options[active]);
          else if (options.length === 1) choose(options[0]);
          else close();
          return;
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        if (!options.length) return;
        const next = e.key === "ArrowDown" ? (active + 1) % options.length : active < 1 ? options.length - 1 : active - 1;
        setOpen(true);
        focus(next);
        requestAnimationFrame(() => document.getElementById(id+"-"+next)?.scrollIntoView({ block:"nearest", behavior:"instant" }));
      }}/>
    {open && <div role="listbox" id={id+"-options"} aria-label={label}>
      {options.map((breed,i) => <div key={breed} id={id+"-"+i} role="option" aria-selected={active === i}
        onMouseDown={e => e.preventDefault()} onClick={() => choose(breed)}>{breed}</div>)}
    </div>}
    {open && !options.length && <p role="status">{cinema(locale,"customBreed")}</p>}
    <div className="breed-shortcuts">
      {(["mixed","none"] as const).map(key => {
        const text = cinema(locale,key);
        const selected = value === text;
        return <button type="button" data-breed={key} key={key} aria-pressed={selected}
          onMouseDown={e => e.preventDefault()} onClick={() => choose(selected ? "" : text)}>
          {/* Translators can replace the label's text node. Keep both siblings mounted. */}
          <Check size={16} aria-hidden="true"/><span>{text}</span>
        </button>;
      })}
    </div>
  </div>;
}
