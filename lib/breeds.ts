import { baseLocale, type Locale } from "./core";
import type { PetSpecies } from "./pet-look";

// Names shared across languages, plus local names for the breeds that change.
const common = {
  dog: "Akita|American Bully|Basenji|Beagle|Bichon Frisé|Border Collie|Boston Terrier|Boxer|Bull Terrier|Bullmastiff|Cane Corso|Cavalier King Charles Spaniel|Chihuahua|Chow Chow|Cockapoo|Cocker Spaniel|Collie|Corgi|Doberman|Goldendoodle|Golden Retriever|Husky|Jack Russell Terrier|Labrador Retriever|Lhasa Apso|Maltipoo|Papillon|Pit Bull|Rottweiler|Samoyed|Schnauzer|Shar Pei|Shiba Inu|Shih Tzu|Staffordshire Bull Terrier|Whippet|Yorkshire Terrier",
  cat: "American Curl|American Shorthair|Bengal|Bombay|British Shorthair|Burmese|Chartreux|Devon Rex|Maine Coon|Manx|Munchkin|Ocicat|Ragdoll|Savannah|Scottish Fold|Selkirk Rex|Singapura|Somali|Sphynx|Tonkinese",
};
const local = {
  en: {
    dog: "Afghan Hound|Alaskan Malamute|Australian Cattle Dog|Australian Shepherd|Basset Hound|Belgian Malinois|Bernese Mountain Dog|Bulldog|Dachshund|Dalmatian|English Bulldog|French Bulldog|German Shepherd|Great Dane|Greyhound|Havanese|Maltese|Pomeranian|Poodle|Pug|Saint Bernard|Siberian Husky",
    cat: "Abyssinian|American Bobtail|American Wirehair|Balinese|Birman|Domestic Longhair|Domestic Shorthair|Egyptian Mau|European Shorthair|Exotic Shorthair|Himalayan|Norwegian Forest Cat|Oriental Shorthair|Persian|Russian Blue|Siamese|Siberian|Turkish Angora",
  },
  de: {
    dog: "Afghanischer Windhund|Alaskan Malamute|Australian Shepherd|Basset Hound|Berner Sennenhund|Bernhardiner|Dackel|Dalmatiner|Deutsche Dogge|Deutscher Schäferhund|Englische Bulldogge|Französische Bulldogge|Havaneser|Malteser|Mops|Pudel|Samojede|Zwergspitz",
    cat: "Abessinier|Ägyptische Mau|Amerikanisch Kurzhaar|Balinese|Bengalkatze|Birma|Britisch Kurzhaar|Europäisch Kurzhaar|Hauskatze|Norwegische Waldkatze|Perserkatze|Russisch Blau|Siamkatze|Sibirische Katze|Türkisch Angora",
  },
  fr: {
    dog: "Akita américain|Berger allemand|Berger australien|Berger belge|Bichon maltais|Bouledogue français|Bouledogue anglais|Bouvier bernois|Caniche|Carlin|Dalmatien|Dogue allemand|Husky de Sibérie|Lévrier afghan|Malamute de l’Alaska|Saint-Bernard|Samoyède|Spitz nain|Teckel",
    cat: "Abyssin|Angora turc|Bleu russe|Européen|Mau égyptien|Norvégien|Persan|Sacré de Birmanie|Siamois|Sibérien",
  },
  "pt-br": {
    dog: "Afghan Hound|Akita americano|Boiadeiro de Berna|Buldogue francês|Buldogue inglês|Dachshund|Dálmata|Dogue alemão|Galgo|Lulu da Pomerânia|Maltês|Pastor alemão|Pastor australiano|Pastor belga|Poodle|Pug|Samoieda|São Bernardo|Vira-lata",
    cat: "Abissínio|Angorá turco|Azul russo|Bengala|Gato de pelo curto brasileiro|Mau egípcio|Norueguês da floresta|Persa|Sagrado da Birmânia|Siamês|Siberiano",
  },
  es: {
    dog: "Akita americano|Alaskan Malamute|Bichón maltés|Bichón frisé|Boyero de Berna|Bulldog francés|Bulldog inglés|Caniche|Carlino|Dachshund|Dálmata|Galgo español|Gran danés|Husky siberiano|Labrador|Pastor alemán|Pastor australiano|Pastor belga|Podenco|Pomerania|Pug|Salchicha|Samoyedo|San Bernardo|Teckel",
    cat: "Abisinio|Angora turco|Azul ruso|Bengalí|Bosque de Noruega|Británico de pelo corto|Común europeo|Mau egipcio|Persa|Sagrado de Birmania|Siamés|Siberiano",
  },
};
const prefix = (s: string) => s.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export function matchingBreeds(locale: Locale, species: PetSpecies, query: string) {
  const start = prefix(query);
  const names = (local[baseLocale(locale)][species] + "|" + common[species]).split("|");
  const options = new Map<string, string>();
  for (const name of names) {
    const key = prefix(name);
    if (key.startsWith(start) && !options.has(key)) options.set(key, name);
  }
  return [...options.values()].sort(new Intl.Collator(locale, { sensitivity: "base" }).compare);
}
