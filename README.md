# Planer izletov

Spletna aplikacija za pohodnike in izletnike: vanjo si zapišeš načrtovane izlete, za vsak izlet pa ti pokaže vremensko napoved za dan izleta.

**Objavljena aplikacija:** https://tpm420.github.io/planer-izletov/

Izpitna naloga pri predmetu Spletno programiranje (Alma Mater Europaea, 2026/27), pot B (lastna zamisel).

---

## Kaj aplikacija dela

- V obrazec vpišeš naziv izleta, kraj, datum in neobvezno opombo ter klikneš **Dodaj izlet**.
- Izleti se prikažejo v seznamu, razvrščeni po datumu (najbližji prvi).
- Pri vsakem izletu aplikacija naloži vremensko napoved za ta dan: opis vremena, najnižjo in najvišjo temperaturo ter verjetnost padavin.
- Izlete lahko brišeš.
- Izleti ostanejo shranjeni tudi po osvežitvi strani ali zaprtju brskalnika.

## Uporabljeni API

Aplikacija uporablja brezplačni javni API [Open-Meteo](https://open-meteo.com/), ki ne potrebuje ključa in dovoli klice iz spletne strani (CORS). Podatki so pod licenco CC BY 4.0, zato je vir naveden v nogi strani.

Za vsak izlet naredi dva klica:

1. **Geocoding API** (`geocoding-api.open-meteo.com/v1/search`) – iz imena kraja dobi koordinate (zemljepisno širino in dolžino).
2. **Forecast API** (`api.open-meteo.com/v1/forecast`) – s koordinatami in datumom izleta dobi dnevno napoved.

Open-Meteo napoveduje največ 16 dni vnaprej. Za bolj oddaljene izlete aplikacija API ne kliče in izpiše, da napoved še ni na voljo.

## Arhitektura

![Diagram arhitekture](slike/diagram.png)

- **Brskalnik:** vsa koda teče v brskalniku. Strežnika nimamo; GitHub Pages samo pošlje datoteke `index.html`, `style.css` in `app.js`.
- **Podatki o izletih:** med delovanjem so v spremenljivki `izleti` v `app.js`. Ob vsaki spremembi jih funkcija `shrani()` zapiše v `localStorage` pod ključem `izleti`, ob odprtju strani jih funkcija `nalozi()` prebere nazaj.
- **Vremenski podatki:** pridejo iz Open-Meteo. Funkcija `naloziVreme()` jih vsakič naloži na novo in jih ne shranjuje.
- **Prikaz:** funkcija `izrisi()` iz spremenljivke `izleti` ustvari seznam na strani. Vse besedilo uporabnika vstavi s `textContent`, zato se vstavi kot besedilo in ne kot HTML koda.

## Zgradba datotek

| Datoteka | Vsebina |
|---|---|
| `index.html` | zgradba strani: obrazec, seznam, noga |
| `style.css` | videz strani in barve za stanja vremena |
| `app.js` | vsa logika: shramba, preverjanje vnosa, klic API, izris seznama |
| `slike/` | diagram in posnetki zaslona za testne scenarije |

## Preverjanje vnosa in obravnava napak

| Primer | Kaj se zgodi |
|---|---|
| prazen naziv, kraj ali datum | opozorilo pod obrazcem, izlet se ne doda |
| datum v preteklosti | opozorilo »Datum izleta ne sme biti v preteklosti.« |
| vnos s HTML kodo (npr. `<b>test</b>`) | izpiše se kot navadno besedilo |
| kraja ni mogoče najti | pri izletu piše »Kraja … ni bilo mogoče najti.« |
| API ne odgovori ali ni povezave | pri izletu piše »Vremena ni mogoče naložiti«, izlet ostane shranjen |

Pri vremenu uporabnik vidi tri stanja: **nalaganje** (»Nalagam vreme …«), **podatki** ali **napaka**.

## Testni scenariji

| Št. | Kaj preverjam | Koraki | Pričakovano | Dejansko |
|---|---|---|---|---|
| 1 | dodajanje izleta | vpišem naziv, kraj in datum v naslednjih dneh, kliknem »Dodaj izlet«, osvežim stran | izlet je v seznamu z vremensko napovedjo in po osvežitvi ostane | _izpolni po preizkusu_ (Slika 1) |
| 2 | prazen naziv | pustim naziv prazen, vpišem kraj in datum, kliknem »Dodaj izlet« | opozorilo »Vpiši naziv izleta.«, izlet se ne doda | _izpolni po preizkusu_ (Slika 2) |
| 3 | API ne odgovori | v DevTools (F12 → Network) izberem »Offline«, dodam izlet | pri izletu piše »Vremena ni mogoče naložiti«, izlet je v seznamu, aplikacija deluje naprej | _izpolni po preizkusu_ (Slika 3) |
| 4 | vnos se vstavi kot besedilo | v naziv vpišem `<b>test</b>`, dodam izlet | naziv se izpiše dobesedno kot `<b>test</b>`, ne krepko | _izpolni po preizkusu_ (Slika 4) |

**Slika 1:** ![Test 1](slike/test1.png)
**Slika 2:** ![Test 2](slike/test2.png)
**Slika 3:** ![Test 3](slike/test3.png)
**Slika 4:** ![Test 4](slike/test4.png)

## Kaj deluje in česa še ni

**Deluje:**
- dodajanje, brisanje in razvrščanje izletov po datumu
- shranjevanje v localStorage
- preverjanje vnosa
- vremenska napoved za dan izleta (do 16 dni vnaprej) s tremi stanji

**Še ni / omejitve:**
- urejanja že dodanega izleta ni; izlet je treba izbrisati in dodati znova
- ob vsakem dodajanju ali brisanju se vreme na novo naloži za vse izlete
- če ima več krajev enako ime, API vzame prvi zadetek (aplikacija izpiše, kateri kraj je našla)
- podatki so shranjeni samo v tem brskalniku; na drugem računalniku jih ni

## Raba AI

Pri izdelavi sem uporabljal AI asistenta Claude (Anthropic) kot pomoč pri pisanju kode in razlagi. Podrobnosti so v dnevniku rabe AI v prilogi poročila.
