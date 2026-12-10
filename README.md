# prostor.

Aplikacija **prostor.** omogoča pregled fakultetnih učilnic in ustvarjanje rezervacij. Vmesnik je izdelan v Reactu (JavaScript in JSX). Vite zažene razvojni strežnik in pripravi produkcijski paket, Bootstrap 5 ponuja osnovne razrede za postavitve in obrazce, lastni CSS pa določa izgled in odzivnost. Ikone so iz Lucide React, tipografija pa uporablja sistemske pisave Helvetica Neue, Helvetica in Arial.

## Namestitev in zagon

Potreben je Node.js 20.19 ali novejši v veji 20 oziroma Node.js 22.12 ali novejši.

```bash
npm install
npm run dev
```

Odpri lokalni naslov, ki ga izpiše Vite. Za preskuse in produkcijsko različico uporabi naslednje ukaze.

```bash
npm test
npm run build
npm run preview
```

Produkcijski paket je v mapi `dist/`. Na Vercelu lahko uvoziš repozitorij in uporabiš prednastavitev **Vite**, ukaz `npm run build` ter izhodno mapo `dist`. Navigacija uporablja dele naslova za znakom `#`, zato vse povezave naložijo isti `index.html`. [Vodnik Vite za statično objavo](https://vite.dev/guide/static-deploy.html)

## Kako je sestavljena aplikacija

| Mesto | Namen |
| --- | --- |
| `src/main.jsx` | Vstopna točka, ki naloži React, Bootstrap in lastni CSS. |
| `src/App.jsx` | Navigacija, skupno stanje, ura, rezervacijski obrazec, potrditveno okno za izbris in obvestila. |
| `src/pages/` | Pregled, Učilnice, Urnik in Rezervacije. |
| `src/components/` | Stranski meni, glava, kartica učilnice, kombinirani filtri, koledarja, obrazec in skupni prikazni elementi. |
| `src/hooks/useReservations.js` | Nalaganje, dodajanje, urejanje, brisanje in usklajevanje rezervacij z lokalno shrambo. |
| `src/utils/` | Pretvorba datumov in časa, preverjanje razpoložljivosti ter branje in zapis v LocalStorage. |
| `src/data.js` | Uvoz obeh datotek JSON, povezovanje sob po ID-ju in prevod tehničnih oznak. |
| `src/styles/` | Skupne barve, tipografija, razmiki in odzivna mreža ter slogi aplikacije. |
| `tests/` | Avtomatizirani preskusi podatkov, konfliktov, prostih terminov in lokalnega shranjevanja. |

`useState` hrani trenutni pogled, filtre, obrazec in seznam rezervacij. `App` posreduje rezervacije pogledom prek lastnosti komponent. Ko shranjevanje uspe in hook posodobi stanje, React osveži vse prikaze z istim seznamom. `useEffect` poveže aplikacijo z uro, navigacijo, dogodkom `storage` in časovnikom za obvestila. `useMemo` ponovno izračuna trenutno zasedenost, rezultate filtrov in naslednje termine, ko se spremenijo njihovi vhodni podatki. [Reactovi hooki](https://react.dev/reference/react/hooks)

## Podatki in urnik

Izvorni datoteki `ucilnice.json` in `urnik.json` sta v korenu projekta. Vsak zapis urnika se poveže z učilnico prek `urnik.ucilnicaId = ucilnice.id`. Fakultetni urnik vsebuje 243 terminov za 22 učilnic. Izbranemu datumu določimo dan v tednu in nato preberemo termine tega dne. Sredin termin iz urnika je tako viden vsako sredo. Fakultetne termine je mogoče pregledovati.

Uporabniška rezervacija ima svoj ID, učilnico, konkreten datum `YYYY-MM-DD`, čas od in do v formatu `HH:mm`, namen, ime rezervanta in čas nastanka `createdAt`. Uporabniški termin se prikaže samo na shranjeni datum. Uporabnik ga lahko uredi ali izbriše.

Dnevni koledar prikaže učilnice v vrsticah, tedenski pa datume posamezne učilnice v stolpcih. Položaj in velikost bloka sta izračunana iz začetne minute in trajanja glede na prikazani delovni čas. Prekrivajoči se izvorni termini dobijo ločene pasove. Z miško na prostem bloku izbereš čas znotraj intervala. S tipkovnico odpreš isti obrazec z začetkom prikazanega intervala.

## Preverjanje konfliktov

`time.js` določa časovni pas fakultete **Europe/Ljubljana**, dovoljene dneve, delovni čas 08:00–20:00 in privzeto trajanje 60 minut. Trenutni čas se meri po časovnem pasu fakultete. Iz ure in minut dobimo primerljivo število, na primer `09:30 = 9 × 60 + 30 = 570`.

`checkAvailability` združi fakultetne termine za ustrezen dan v tednu in uporabniške termine za konkretni datum iste učilnice. Intervala se prekrivata, če velja:

```js
newStart < existingEnd && newEnd > existingStart
```

Zato se rezervacija ob 10:00 lahko začne takoj po rezervaciji, ki se ob 10:00 konča. Pravila veljajo za obrazec, filter razpoložljivosti in preverjanje ob zapisu. Pri urejanju se iz preverjanja izključi trenutni ID. Pred zapisom se preverijo najnovejši podatki iz shrambe in obvezna besedilna polja. Če termin ni veljaven, se prikaže razlog. Ob prekrivanju sporočilo vključuje ime in čas zasedenega termina.

## Naslednji prost termin

`getRoomEvents` zbere in razvrsti intervale po začetku. `getFreeIntervals` začne pri odprtju. Med pregledovanjem zasedb si zapomni najpoznejši doseženi konec. Če se naslednja zasedba začne pred tem koncem, se zasedbi obravnavata kot skupen interval. Če se začne pozneje, je vmes prost čas. Na koncu se upošteva še čas do zaprtja.

`findNextSlot` preveri, ali se v kateri prosti interval prilega vse zahtevano trajanje. Za današnji datum začne najprej pri naslednji še dosegljivi minuti. Če termin ne ustreza, nadaljuje do naslednjega dovoljenega dne. Preišče 30 koledarskih dni od začetnega datuma, vključno z začetnim dnem. V obrazcu in na seznamu učilnic so na voljo trajanja 30, 60, 90 in 120 minut. Ob konfliktu lahko predlagani prosti termin iste učilnice preneseš neposredno v obrazec.

## Trajno lokalno shranjevanje

React ob zagonu prebere rezervacije iz ključa `ucilnik.rezervacije.v1`. Prazna shramba pomeni prazen seznam. Pri napačnem JSON-u aplikacija prikaže obvestilo, pri delno poškodovanem seznamu pa ohrani veljavne zapise. Po uspešnem zapisu hook posodobi React state. Če brskalnik zapis zavrne, uporabnik dobi sporočilo o napaki in lahko znova poskusi.

Dogodek `storage` osveži druge zavihke iste aplikacije. Brskalniki s podporo za Web Locks opravijo branje, preverjanje in zapis zaporedno med zavihki. V brskalnikih brez te podpore se ob zelo tesno sočasnih zapisih lahko zgodi prepis spremembe. Podatki so vezani na isti izvor in profil brskalnika. Brisanje podatkov spletnega mesta odstrani rezervacije, drugi brskalniki in naprave pa imajo lastne sezname. Fakultetni urnik je vključen v aplikacijo iz izvornih datotek.
