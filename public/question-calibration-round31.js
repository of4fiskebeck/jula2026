// Round 31, 2026-12-16: manually selected difficulty and distractor revisions.
// The correct answer and its original array index never change.
export const round31Levels = {
 "2262": 2,
 "2350": 2,
 "2407": 2,
 "2467": 2,
 "2643": 2,
 "2660": 2,
 "2694": 2,
 "2719": 2,
 "2732": 2,
 "2750": 2,
 "2789": 2,
 "2794": 2
};
export const round31Options = {
 "311": [
  "Gabriel García Márquez",
  "Octavio Paz",
  "Mario Vargas Llosa",
  "Pablo Neruda"
 ],
 "391": [
  "Titanic",
  "Good Will Hunting",
  "L.A. Confidential",
  "The Full Monty"
 ],
 "413": [
  "Out of Africa",
  "The Color Purple",
  "Witness",
  "Prizzi's Honor"
 ],
 "577": [
  "Mn",
  "Mg",
  "Mo",
  "Md"
 ],
 "580": [
  "Ni",
  "Ne",
  "Nb",
  "Na"
 ],
 "686": [
  "Goro",
  "Krumkake",
  "Sandkake",
  "Fattigmann"
 ],
 "689": [
  "Rug",
  "Havre",
  "Bygg",
  "Spelt"
 ],
 "954": [
  "Pieter Brueghel den eldre",
  "Hieronymus Bosch",
  "Albrecht Dürer",
  "Lucas Cranach den eldre"
 ],
 "1057": [
  "Bass",
  "Gitar",
  "Piano",
  "Trommer"
 ],
 "1111": [
  "Rundt 1900",
  "Rundt 1850",
  "Rundt 1950",
  "Rundt 1975"
 ],
 "1128": [
  "Amazonas",
  "Orinoco",
  "Paraná",
  "São Francisco"
 ],
 "1165": [
  "Shirley Bassey",
  "Dusty Springfield",
  "Petula Clark",
  "Cilla Black"
 ],
 "1212": [
  "45,93 gram",
  "42,93 gram",
  "43,93 gram",
  "47,93 gram"
 ],
 "1226": [
  "Bacon",
  "Spekeskinke",
  "Medisterkaker",
  "Julepølse"
 ],
 "1259": [
  "Melanesia",
  "Polynesia",
  "Mikronesia",
  "Australasia"
 ],
 "1291": [
  "A Night at the Opera",
  "Queen II",
  "Sheer Heart Attack",
  "A Day at the Races"
 ],
 "1329": [
  "2000 meter",
  "1000 meter",
  "1500 meter",
  "3000 meter"
 ],
 "1588": [
  "Jurist",
  "Journalist",
  "Lærer",
  "Økonom"
 ],
 "1627": [
  "Arizona",
  "Utah",
  "Nevada",
  "Colorado"
 ],
 "1700": [
  "10 km",
  "5 km",
  "15 km",
  "20 km"
 ],
 "1877": [
  "Bajkalsjøen",
  "Tajmyrsjøen",
  "Ladoga",
  "Onega"
 ],
 "1892": [
  "Skottland og Island",
  "Island og Grønland",
  "Skottland og Norge",
  "Norge og Island"
 ],
 "1943": [
  "Middelhavsklima",
  "Steppeklima",
  "Subtropisk ørkenklima",
  "Fuktig subtropisk klima"
 ],
 "1947": [
  "Johannes Kepler",
  "Nicolaus Copernicus",
  "Galileo Galilei",
  "Isaac Newton"
 ],
 "2209": [
  "Smolt",
  "Yngel",
  "Parr",
  "Kjønnsmoden laks"
 ],
 "2228": [
  "1985",
  "1983",
  "1984",
  "1986"
 ],
 "2242": [
  "54 kilometer",
  "48 kilometer",
  "50 kilometer",
  "60 kilometer"
 ],
 "2252": [
  "Nissene over skog og hei",
  "Jul i Blodfjell",
  "Nissene i bingen",
  "Jul i Tøyengata"
 ],
 "2326": [
  "Kvinners rettigheter",
  "Arbeidervern",
  "Religionsfrihet",
  "Allmenn skolegang"
 ],
 "2789": [
  "Strokkur",
  "Store Geysir",
  "Litli Geysir",
  "Blesi"
 ]
};
export function applyRound31(q){
 const difficulty=round31Levels[q.id], options=round31Options[q.id];
 if(difficulty===undefined&&options===undefined)return q;
 return {...q,difficulty:difficulty??q.difficulty,options:options??q.options};
}
