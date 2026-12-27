import { Check } from "lucide-react";
import type { Locale } from "@/lib/core";
import { cinema, type CinemaLabel } from "@/lib/cinema-copy";
import { petSizes, petBuilds, petTails, curls, type PetLook, type PetSpecies } from "@/lib/pet-look";

type Shape = PetSpecies;
type T = PetLook["tail"];

// Original line studies in matching side, front and rear views.
function Profile({ pet }: { pet: Shape }) {
  return pet === "cat" ? <>
    <path d="M24 38C7 38 20 10 10 11C2 11 5 26 8 28C11 27 9 22 10 19C11 30 9 44 23 46"/>
    <path d="M20 45Q18 31 35 29L55 30Q65 29 68 22L68 9L78 16Q81 15 85 16L92 10L91 23Q95 34 81 38L76 46L77 62Q83 63 82 67H72L68 46Q56 52 39 47L33 54L29 63Q35 63 34 67H22L24 53Z"/>
    <path d="M31 59L39 62Q43 64 41 66H34M61 49L64 66H71M71 26l4 1M86 27h2M80 30l2 1 1-1M75 32l-12-1m12 3-11 3m23-6 9-1m-9 4 8 2M28 48Q25 37 36 37"/>
  </> : <>
    <path d="M23 36C11 35 6 26 4 16Q12 25 27 28M25 32L13 32M71 41L65 61Q70 63 69 66H58L57 47M35 43L44 58L50 63L50 66H40L29 55"/>
    <path d="M24 29Q31 25 46 28Q57 29 64 17Q68 6 79 8Q86 8 88 16L98 18Q99 27 86 27L78 27L76 35L73 33L74 42L71 40L76 61Q82 62 81 66H69L63 45Q51 49 37 41L29 51L25 61Q34 63 31 66H18L18 52L15 54Q21 45 19 37Q19 32 24 29Z"/>
    <path d="M75 12Q67 8 65 20Q64 31 72 26Q77 22 75 12M82 16h1M95 19l1 2M86 23q5 2 9-1M30 50Q23 40 34 35M52 35l4 2 1-3M79 28q-6 3-12 1"/>
  </>;
}

function Portrait({ pet, build }: { pet: Shape; build: NonNullable<PetLook["build"]> }) {
  const cat = pet === "cat";
  const w = { slim:15, average:22, stocky:29 }[build];
  return <>
    {cat && <path d="M59 87Q85 96 91 74C86 76 77 84 68 81"/>}
    {[-1,1].map(f => <g key={f} transform={f===-1?"translate(100 0) scale(-1 1)":undefined}>
      <path d={`M62 31C${58+w} 40 ${51+w} 49 ${50+w} 60Q${56+w} 76 ${50+w} 83Q${57+w} 89 ${50+w} 90H59M${48+w} 65L${46+w} 72M61 55L62 68L61 83Q66 88 61 91H53Q50 90 53 82L52 61M56 91V88M59 90V88`}/>
      <path d="M62 44l-4 4 1-5M55 51l-3 3M50 65h2"/>
    </g>)}
    {cat ? <path d="M33 22L31 5L43 13Q50 11 57 13L69 5L67 22L70 29L67 28Q61 39 50 39Q39 39 33 28L30 29ZM35 13l3 3M65 13l-3 3M44 30L24 28M43 32L26 35M56 30L76 28M57 32L74 35"/> :
      <path d="M34 18Q33 5 50 5T66 18L65 26Q60 42 50 41Q40 42 35 26ZM36 10Q24 12 23 32Q26 42 33 32L36 15M64 10Q76 12 77 32Q74 42 67 32L64 15M42 31Q43 25 50 25Q57 25 58 31M46 35Q50 40 54 35"/>}
    <g fill="currentColor"><circle cx="42.5" cy="22" r="1.55"/><circle cx="57.5" cy="22" r="1.55"/><path d="M47 28Q50 27 53 28L50 31Z"/></g>
    <path d="M50 31Q46 35 44 32M50 31Q54 35 56 32M38 18l5-1M62 18l-5-1"/>
  </>;
}

function Tail({ pet, tail }: { pet: Shape; tail: T }) {
  return <>
    <path d={pet === "dog" ? "M93 31Q78 32 68 29Q46 25 41 45L38 43L40 55L36 54L41 64M54 49Q52 58 59 65M94 52Q75 51 68 64" :
      "M94 33Q74 24 59 28Q37 31 41 57L42 65M58 48Q54 56 59 66M94 49Q76 52 69 64"}/>
    <path d="M72 39l3 2 2-3M47 52l2 3M79 46l4 1"/>
    {tail === "long" && <path d={pet==="dog" ? "M53 33C28 39 22 16 6 16Q11 18 14 26L10 24Q26 45 49 40" :
      "M46 38C20 34 38 10 19 6C6 2 5 19 10 20C15 21 12 11 19 13C30 16 14 44 43 45"}/>}
    {tail === "short" && <path d="M49 35Q29 17 28 28Q29 36 43 41"/>}
    {tail === "curled" && <path d="M42 40C7 38 15 4 35 5Q51 4 51 18Q51 31 35 28Q24 26 33 15C20 19 27 32 53 33M35 28Q45 22 39 18M22 15L16 15M22 29L14 25"/>}
    {tail === "fluffy" && <path d="M44 46Q22 47 12 35L16 36Q5 26 13 8L14 14Q20 4 29 5L26 9Q42 6 37 24L35 20Q29 29 52 33M19 22l2 4M26 35l5 2"/>}
  </>;
}

function weights(species: Shape, locale: Locale) {
  if (locale === "en") return species === "dog" ?
    ["< 10 lb","10–25 lb","25–55 lb","55+ lb"] : ["< 5 lb","5–8 lb","8–12 lb","12+ lb"];
  return species === "dog" ? ["< 4,5 kg","4,5–11 kg","11–25 kg","25+ kg"] : ["< 2 kg","2–3,5 kg","3,5–5,5 kg","5,5+ kg"];
}

export function LookPicker({ species, locale, name, value, change }: {
  species: PetSpecies; locale: Locale; name: string; value: PetLook; change: (v: PetLook) => void;
}) {
  const c = (key: CinemaLabel) => cinema(locale,key,name);
  const sizes = weights(species,locale);
  const groups = [
    { id:"size", label:"petSize", options:petSizes },
    { id:"build", label:"petBuild", options:petBuilds },
    { id:"tail", label:"petTail", options:petTails[species] },
    { id:"curl", label:"curl", options:curls },
  ] as const;
  return <div className="pet-look" data-pet={species}>
    <p className="story-help">{c("lookHint")}</p>
    {groups.map(({ id, label, options }) => (id !== "curl" || value.tail === "curled") && <fieldset key={id}>
      <legend>{c(label)}</legend>
      <div className={"look-row look-"+id}>
        {options.map((option,i) => {
          const chosen = value[id] === option;
          return <button key={option} data-look={option} aria-pressed={chosen} type="button" onClick={() => {
            const next = { ...value, [id]: chosen ? undefined : option };
            if (id === "tail") delete next.curl;
            change(next);
          }}>
            {chosen && <Check size={13}/>}
            {id !== "curl" && <svg className="look-art" viewBox={id === "build" ? "0 0 100 96" : "0 0 100 72"}
              stroke="currentColor" fill="none" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {id === "size" && <g transform={`translate(50 68) scale(${[.49,.65,.82,1][i]}) translate(-50 -68)`}><Profile pet={species}/></g>}
              {id === "build" && <Portrait pet={species} build={petBuilds[i]}/>}
              {id === "tail" && <Tail pet={species} tail={petTails[species][i]}/>}
            </svg>}
            <span>{c(option === "none" ? "noTail" : option === "tiny" && species === "cat" ? "petite" : option)}</span>
            {id === "size" && <small>{sizes[i]}</small>}
          </button>;
        })}
      </div>
    </fieldset>)}
  </div>;
}
