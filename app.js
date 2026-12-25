// Planer izletov – app.js
// Korak 1: dodajanje in brisanje izletov, shranjevanje v localStorage, preverjanje vnosa.

// ---------- Stanje aplikacije ----------

const KLJUC = "izleti"; // ključ, pod katerim je seznam shranjen v localStorage
let izleti = [];        // seznam vseh izletov; vsak izlet je objekt {id, naziv, kraj, datum, opomba}

// ---------- Elementi strani (DOM) ----------

const obrazec = document.getElementById("obrazec");
const poljeNaziv = document.getElementById("naziv");
const poljeKraj = document.getElementById("kraj");
const poljeDatum = document.getElementById("datum");
const poljeOpomba = document.getElementById("opomba");
const sporocilo = document.getElementById("sporocilo");
const seznam = document.getElementById("seznam");
const prazno = document.getElementById("prazno");

// ---------- Shramba ----------

// Ob odprtju strani prebere izlete iz localStorage v spremenljivko izleti.
function nalozi() {
  const shranjeno = localStorage.getItem(KLJUC);
  if (shranjeno === null) {
    izleti = [];
    return;
  }
  try {
    const podatki = JSON.parse(shranjeno);
    izleti = Array.isArray(podatki) ? podatki : [];
  } catch (napaka) {
    // Če je v shrambi pokvarjen zapis, začnemo s praznim seznamom.
    izleti = [];
  }
}

// Ob vsaki spremembi zapiše celoten seznam izletov v localStorage.
function shrani() {
  localStorage.setItem(KLJUC, JSON.stringify(izleti));
}

// ---------- Pomožne funkcije ----------

// Vrne današnji datum v obliki "LLLL-MM-DD" (enako obliko vrne polje type="date").
function danes() {
  const d = new Date();
  const mesec = String(d.getMonth() + 1).padStart(2, "0");
  const dan = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mesec}-${dan}`;
}

// "2027-01-15" -> "15. 1. 2027"
function oblikujDatum(datum) {
  const [leto, mesec, dan] = datum.split("-");
  return `${Number(dan)}. ${Number(mesec)}. ${leto}`;
}

// Izpiše sporočilo pod obrazcem. jeNapaka določi barvo (rdeča/zelena).
function prikaziSporocilo(besedilo, jeNapaka) {
  sporocilo.textContent = besedilo;
  sporocilo.className = jeNapaka ? "sporocilo napaka" : "sporocilo uspeh";
}

// ---------- Preverjanje vnosa ----------

// Vrne besedilo napake ali prazen niz, če je vnos v redu.
function preveriVnos(naziv, kraj, datum) {
  if (naziv === "") return "Vpiši naziv izleta.";
  if (kraj === "") return "Vpiši kraj izleta.";
  if (datum === "") return "Izberi datum izleta.";
  // Datuma v obliki LLLL-MM-DD lahko primerjamo kot niza.
  if (datum < danes()) return "Datum izleta ne sme biti v preteklosti.";
  return "";
}

// ---------- Izris seznama ----------

// Ustvari element <li> za en izlet. Vse besedilo uporabnika gre v textContent,
// zato se vstavi kot besedilo in ne kot HTML koda.
function ustvariElement(izlet) {
  const li = document.createElement("li");
  li.className = "izlet";

  const naslov = document.createElement("h3");
  naslov.textContent = izlet.naziv;

  const podatki = document.createElement("p");
  podatki.className = "podatki";
  podatki.textContent = `${izlet.kraj} · ${oblikujDatum(izlet.datum)}`;

  li.append(naslov, podatki);

  if (izlet.opomba !== "") {
    const opomba = document.createElement("p");
    opomba.className = "opomba";
    opomba.textContent = izlet.opomba;
    li.append(opomba);
  }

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
function izrisi() {
  seznam.replaceChildren(); // pobriše stare elemente

  const urejeni = [...izleti].sort(function (a, b) {
    return a.datum.localeCompare(b.datum);
  });

  prazno.hidden = urejeni.length > 0;

  for (const izlet of urejeni) {
    seznam.append(ustvariElement(izlet));
  }
}

// ---------- Dejanja uporabnika ----------

// Oddaja obrazca: preveri vnos, doda izlet, shrani in ponovno izriše seznam.
obrazec.addEventListener("submit", function (dogodek) {
  dogodek.preventDefault(); // prepreči ponovno nalaganje strani

  const naziv = poljeNaziv.value.trim();
  const kraj = poljeKraj.value.trim();
  const datum = poljeDatum.value;
  const opomba = poljeOpomba.value.trim();

  const napaka = preveriVnos(naziv, kraj, datum);
  if (napaka !== "") {
    prikaziSporocilo(napaka, true);
    return; // izlet se ne doda
  }

  const izlet = {
    id: Date.now(), // enolična številka iz trenutnega časa
    naziv: naziv,
    kraj: kraj,
    datum: datum,
    opomba: opomba
  };

  izleti.push(izlet);
  shrani();
  izrisi();

  obrazec.reset();
  prikaziSporocilo("Izlet je dodan.", false);
});

// Izbriše izlet z danim id-jem.
function izbrisi(id) {
  if (!confirm("Res želiš izbrisati ta izlet?")) return;
  izleti = izleti.filter(function (izlet) {
    return izlet.id !== id;
  });
  shrani();
  izrisi();
}

// ---------- Zagon ----------

poljeDatum.min = danes(); // koledar ne ponuja preteklih datumov
nalozi();
izrisi();
