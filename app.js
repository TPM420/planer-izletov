// =====================================================================
// Planer izletov – app.js
// ---------------------------------------------------------------------
// Vsa logika aplikacije teče v brskalniku. Datoteka je razdeljena na dele:
//   1. Stanje aplikacije      – kje so podatki med delovanjem
//   2. Elementi strani (DOM)  – povezava med JavaScriptom in HTML-jem
//   3. Shramba                – branje in pisanje v localStorage
//   4. Pomožne funkcije       – datumi, sporočila
//   5. Preverjanje vnosa      – kaj se zgodi ob praznem/napačnem vnosu
//   6. Vreme (javni API)      – klic Open-Meteo in tri stanja prikaza
//   7. Izris seznama          – kako se izleti prikažejo na strani
//   8. Dejanja uporabnika     – oddaja obrazca, brisanje
//   9. Zagon                  – kaj se zgodi ob odprtju strani
// =====================================================================


// ---------- 1. Stanje aplikacije ----------

// Ključ (ime), pod katerim je seznam shranjen v localStorage.
const KLJUC = "izleti";

// Seznam vseh izletov. To je "stanje" aplikacije: vse, kar vidiš na strani,
// se izriše iz te spremenljivke. Vsak izlet je objekt, npr.:
// { id: 1735123456789, naziv: "Pohod na Pohorje", kraj: "Maribor",
//   datum: "2027-01-15", opomba: "vzemi palice" }
let izleti = [];

// Open-Meteo napoveduje največ 16 dni vnaprej (danes + 15 dni).
// Za bolj oddaljene izlete API sploh ne kličemo.
const MAKS_DNI_NAPOVEDI = 15;


// ---------- 2. Elementi strani (DOM) ----------

// document.getElementById poišče element v HTML-ju po njegovem id-ju.
// Elemente poiščemo enkrat na začetku in si jih shranimo v konstante.
const obrazec = document.getElementById("obrazec");
const poljeNaziv = document.getElementById("naziv");
const poljeKraj = document.getElementById("kraj");
const poljeDatum = document.getElementById("datum");
const poljeOpomba = document.getElementById("opomba");
const sporocilo = document.getElementById("sporocilo");
const seznam = document.getElementById("seznam");
const prazno = document.getElementById("prazno");


// ---------- 3. Shramba (localStorage) ----------

// localStorage je majhna shramba v brskalniku, ki ostane tudi po osvežitvi
// strani ali zaprtju brskalnika. Hrani lahko samo besedilo, zato seznam
// pretvorimo v besedilo z JSON.stringify in nazaj z JSON.parse.

// Ob odprtju strani prebere izlete iz localStorage v spremenljivko izleti.
function nalozi() {
  const shranjeno = localStorage.getItem(KLJUC); // besedilo ali null

  // Če še nič ni shranjeno (prvi obisk), začnemo s praznim seznamom.
  if (shranjeno === null) {
    izleti = [];
    return;
  }

  // JSON.parse lahko javi napako, če je zapis pokvarjen. try/catch to ujame,
  // da se aplikacija ne ustavi.
  try {
    const podatki = JSON.parse(shranjeno);
    if (Array.isArray(podatki)) {
      izleti = podatki;
    } else {
      izleti = [];
    }
  } catch (napaka) {
    izleti = [];
  }
}

// Ob vsaki spremembi (dodajanje, brisanje) zapiše celoten seznam v localStorage.
function shrani() {
  localStorage.setItem(KLJUC, JSON.stringify(izleti));
}


// ---------- 4. Pomožne funkcije ----------

// Vrne današnji datum v obliki "LLLL-MM-DD" (npr. "2026-12-25").
// Enako obliko vrne polje <input type="date">, zato ju lahko primerjamo.
function danes() {
  const d = new Date();
  const mesec = String(d.getMonth() + 1).padStart(2, "0"); // meseci štejejo od 0
  const dan = String(d.getDate()).padStart(2, "0");        // "5" -> "05"
  return d.getFullYear() + "-" + mesec + "-" + dan;
}

// Koliko dni je od danes do danega datuma. Za jutri vrne 1, za včeraj -1.
function steviloDniDo(datum) {
  const enDanVMs = 1000 * 60 * 60 * 24; // milisekunde v enem dnevu
  const razlika = new Date(datum) - new Date(danes()); // razlika v milisekundah
  return Math.round(razlika / enDanVMs);
}

// Pretvori "2027-01-15" v slovensko obliko "15. 1. 2027".
function oblikujDatum(datum) {
  const deli = datum.split("-"); // ["2027", "01", "15"]
  const leto = deli[0];
  const mesec = Number(deli[1]); // Number("01") -> 1
  const dan = Number(deli[2]);
  return dan + ". " + mesec + ". " + leto;
}

// Izpiše sporočilo pod obrazcem. jeNapaka določi barvo (rdeča ali zelena).
function prikaziSporocilo(besedilo, jeNapaka) {
  sporocilo.textContent = besedilo;
  if (jeNapaka) {
    sporocilo.className = "sporocilo napaka";
  } else {
    sporocilo.className = "sporocilo uspeh";
  }
}


// ---------- 5. Preverjanje vnosa ----------

// Preveri vneseno. Vrne besedilo napake ali prazen niz "", če je vse v redu.
// Funkcija se ustavi pri prvi napaki, ki jo najde.
function preveriVnos(naziv, kraj, datum) {
  if (naziv === "") {
    return "Vpiši naziv izleta.";
  }
  if (kraj === "") {
    return "Vpiši kraj izleta.";
  }
  if (datum === "") {
    return "Izberi datum izleta.";
  }
  // Datuma v obliki LLLL-MM-DD lahko primerjamo kot niza:
  // "2026-12-24" < "2026-12-25" je res.
  if (datum < danes()) {
    return "Datum izleta ne sme biti v preteklosti.";
  }
  return "";
}


// ---------- 6. Vreme (javni API Open-Meteo) ----------

// Nastavi besedilo in videz okvirčka z vremenom.
// vrsta je ena od: "nalaganje", "napaka", "podatki", "info" (določa barvo v CSS).
function nastaviVreme(element, besedilo, vrsta) {
  element.textContent = besedilo;
  element.className = "vreme " + vrsta;
}

// Pretvori številsko vremensko kodo (WMO), ki jo vrne Open-Meteo, v slovenski opis.
function opisVremena(koda) {
  if (koda === 0) return "jasno";
  if (koda === 1) return "pretežno jasno";
  if (koda === 2) return "delno oblačno";
  if (koda === 3) return "oblačno";
  if (koda === 45 || koda === 48) return "megla";
  if (koda >= 51 && koda <= 57) return "rosenje";
  if (koda >= 61 && koda <= 67) return "dež";
  if (koda >= 71 && koda <= 77) return "sneg";
  if (koda >= 80 && koda <= 82) return "plohe";
  if (koda === 85 || koda === 86) return "snežne plohe";
  if (koda >= 95) return "nevihta";
  return "neznano";
}

// Naloži vremensko napoved za en izlet in jo izpiše v podani element.
// Uporabnik vidi tri stanja: "Nalagam vreme …" -> podatki ALI sporočilo o napaki.
//
// "async" pomeni, da funkcija vsebuje "await": počaka na odgovor strežnika,
// ne da bi zamrznila stran. Medtem lahko uporabnik normalno uporablja aplikacijo.
async function naloziVreme(izlet, element) {
  // --- Pred klicem: ali ima klic API sploh smisel? ---
  const dni = steviloDniDo(izlet.datum);

  if (dni < 0) {
    nastaviVreme(element, "Izlet je že mimo.", "info");
    return;
  }
  if (dni > MAKS_DNI_NAPOVEDI) {
    nastaviVreme(element, "Napoved še ni na voljo – izlet je več kot 15 dni stran.", "info");
    return;
  }

  // --- Stanje 1: nalaganje ---
  nastaviVreme(element, "Nalagam vreme …", "nalaganje");

  // Vse, kar lahko gre narobe (ni povezave, strežnik ne odgovori),
  // ujame blok catch spodaj.
  try {
    // --- Klic 1: geokodiranje (ime kraja -> koordinate) ---
    // encodeURIComponent pretvori posebne znake (presledke, č, š, ž) v obliko,
    // ki je dovoljena v spletnem naslovu.
    const naslovKraj =
      "https://geocoding-api.open-meteo.com/v1/search" +
      "?name=" + encodeURIComponent(izlet.kraj) +
      "&count=1" +        // želimo samo najboljši zadetek
      "&language=sl";     // imena krajev in držav v slovenščini

    const odgovorKraj = await fetch(naslovKraj); // pošlje zahtevo in počaka na odgovor
    if (!odgovorKraj.ok) {
      // ok je false, če strežnik vrne napako (npr. 429 ali 500).
      throw new Error("Geokodiranje: strežnik je vrnil " + odgovorKraj.status);
    }
    const podatkiKraj = await odgovorKraj.json(); // besedilo JSON -> JavaScript objekt

    // Če kraja ni našel, odgovor nima polja "results".
    if (!podatkiKraj.results || podatkiKraj.results.length === 0) {
      nastaviVreme(element, "Kraja »" + izlet.kraj + "« ni bilo mogoče najti.", "napaka");
      return;
    }
    const lokacija = podatkiKraj.results[0]; // prvi (najboljši) zadetek

    // --- Klic 2: vremenska napoved za koordinate in datum izleta ---
    const naslovVreme =
      "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + lokacija.latitude +
      "&longitude=" + lokacija.longitude +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
      "&timezone=Europe%2FLjubljana" + // "Europe/Ljubljana"; %2F je zakodirana poševnica
      "&start_date=" + izlet.datum +
      "&end_date=" + izlet.datum;      // samo en dan: dan izleta

    const odgovorVreme = await fetch(naslovVreme);
    if (!odgovorVreme.ok) {
      throw new Error("Napoved: strežnik je vrnil " + odgovorVreme.status);
    }
    const podatkiVreme = await odgovorVreme.json();

    // Odgovor ima obliko { daily: { weather_code: [3], temperature_2m_max: [4.2], ... } }.
    // Vsaka vrednost je seznam (en element za vsak dan); mi imamo en dan, zato [0].
    const dan = podatkiVreme.daily;
    const opis = opisVremena(dan.weather_code[0]);
    const maks = Math.round(dan.temperature_2m_max[0]);
    const min = Math.round(dan.temperature_2m_min[0]);
    const padavine = dan.precipitation_probability_max[0]; // lahko je null

    let besedilo = opis + ", " + min + " do " + maks + " °C";
    if (padavine !== null) {
      besedilo = besedilo + ", verjetnost padavin " + padavine + " %";
    }
    // Pripišemo še, kateri kraj je API našel, da uporabnik vidi, ali je pravi.
    besedilo = besedilo + " (" + lokacija.name + ", " + lokacija.country + ")";

    // --- Stanje 2: podatki ---
    nastaviVreme(element, besedilo, "podatki");

  } catch (napaka) {
    // --- Stanje 3: napaka ---
    // Izlet ostane shranjen; samo vremena ne moremo prikazati.
    console.error("Napaka pri nalaganju vremena:", napaka);
    nastaviVreme(element, "Vremena ni mogoče naložiti. Izlet je shranjen, poskusi znova pozneje.", "napaka");
  }
}


// ---------- 7. Izris seznama ----------

// Ustvari element <li> za en izlet.
// Vse besedilo, ki ga vpiše uporabnik, gre v textContent. Tako se vstavi kot
// navadno besedilo: če kdo vpiše <b>test</b>, se izpiše točno to, ne krepko.
function ustvariElement(izlet) {
  const li = document.createElement("li");
  li.className = "izlet";

  // Naslov: naziv izleta
  const naslov = document.createElement("h3");
  naslov.textContent = izlet.naziv;
  li.append(naslov);

  // Kraj in datum
  const podatki = document.createElement("p");
  podatki.className = "podatki";
  podatki.textContent = izlet.kraj + " · " + oblikujDatum(izlet.datum);
  li.append(podatki);

  // Opomba (samo, če obstaja)
  if (izlet.opomba !== "") {
    const opomba = document.createElement("p");
    opomba.className = "opomba";
    opomba.textContent = izlet.opomba;
    li.append(opomba);
  }

  // Okvirček za vreme. Napolni ga funkcija naloziVreme.
  const vreme = document.createElement("p");
  vreme.className = "vreme";
  li.append(vreme);
  naloziVreme(izlet, vreme);

  // Gumb za brisanje. Ob kliku pokliče izbrisi z id-jem tega izleta.
  const gumbIzbrisi = document.createElement("button");
  gumbIzbrisi.className = "izbrisi";
  gumbIzbrisi.textContent = "Izbriši";
  gumbIzbrisi.addEventListener("click", function () {
    izbrisi(izlet.id);
  });
  li.append(gumbIzbrisi);

  return li;
}

// Na novo izriše celoten seznam, razvrščen po datumu (najbližji izlet prvi).
// Kliče se ob odprtju strani in po vsaki spremembi seznama.
function izrisi() {
  seznam.replaceChildren(); // odstrani vse stare elemente iz <ul>

  // [...izleti] naredi kopijo seznama, da razvrščanje ne spremeni originala.
  // localeCompare primerja dva niza: "2027-01-10" pride pred "2027-02-01".
  const urejeni = [...izleti].sort(function (a, b) {
    return a.datum.localeCompare(b.datum);
  });

  // Besedilo "Ni še načrtovanih izletov." skrijemo, če seznam ni prazen.
  prazno.hidden = urejeni.length > 0;

  for (const izlet of urejeni) {
    seznam.append(ustvariElement(izlet));
  }
}


// ---------- 8. Dejanja uporabnika ----------

// Ko uporabnik klikne "Dodaj izlet", brskalnik sproži dogodek "submit".
obrazec.addEventListener("submit", function (dogodek) {
  // Brez tega bi brskalnik obrazec poslal in na novo naložil stran.
  dogodek.preventDefault();

  // Preberemo vrednosti polj. trim() odstrani presledke na začetku in koncu,
  // zato se vnos samih presledkov šteje kot prazen.
  const naziv = poljeNaziv.value.trim();
  const kraj = poljeKraj.value.trim();
  const datum = poljeDatum.value;
  const opomba = poljeOpomba.value.trim();

  const napaka = preveriVnos(naziv, kraj, datum);
  if (napaka !== "") {
    prikaziSporocilo(napaka, true);
    return; // izlet se ne doda, seznam ostane nespremenjen
  }

  const izlet = {
    id: Date.now(), // število milisekund od 1. 1. 1970 – vsakič drugačno
    naziv: naziv,
    kraj: kraj,
    datum: datum,
    opomba: opomba
  };

  izleti.push(izlet); // 1. spremeni stanje
  shrani();           // 2. shrani v localStorage
  izrisi();           // 3. posodobi prikaz (tu se naloži tudi vreme)

  obrazec.reset(); // izprazni polja obrazca
  prikaziSporocilo("Izlet je dodan.", false);
});

// Izbriše izlet z danim id-jem.
function izbrisi(id) {
  // confirm odpre okno z gumboma OK/Prekliči in vrne true ali false.
  if (!confirm("Res želiš izbrisati ta izlet?")) {
    return;
  }
  // filter vrne nov seznam samo z izleti, ki NISO ta izlet.
  izleti = izleti.filter(function (izlet) {
    return izlet.id !== id;
  });
  shrani();
  izrisi();
}


// ---------- 9. Zagon ----------

// Ta del se izvede enkrat, ko se stran odpre.
poljeDatum.min = danes(); // koledar ne ponuja preteklih datumov
nalozi();                 // preberi izlete iz localStorage
izrisi();                 // prikaži jih (in za vsakega naloži vreme)
