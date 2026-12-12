{
/* ===== Region: austauschbare Variablen (Flensburg 60 KlimaBoni, Leipzig 50 KlimaBoni analog) ===== */
const REGION = {
  region: 'Chiemgau', betrag: 100, waehrung: 'Chiemgauer', bonusWpVoll: 800,
  haendler: 'GR Solartechnik', haendler_ort: 'Riedering', haendler_url: 'https://gr-solar.de/',
  annahmestellen: 'rund 350'
};

/* ===== Annahmen des Rechners ===== */
// Platzhalter – vor Livegang mit Quelle belegen (z. B. HTW Berlin, Verbraucherzentrale)
const SETS = [ // Platzhalter – Sets, Preise und Links liefert GR Solartechnik
  { id: 's800', wp: 800, preis: 449, name: 'Balkon Duo 800', lieferzeit: 'ca. 1 bis 2 Wochen', umfang: '2 Module, Wechselrichter, Geländerhalterung, 5 m Kabel', img: 'assets/img/set-800-tauberbischofsheim.jpg' },
  { id: 's600', wp: 600, preis: 379, name: 'Balkon Duo 600', lieferzeit: 'ca. 1 bis 2 Wochen', umfang: '2 Module, Wechselrichter, Geländerhalterung, 5 m Kabel', img: 'assets/img/set-600-balkonkraftwerk2.jpg' },
  { id: 's400', wp: 400, preis: 299, name: 'Balkon Solo 400', lieferzeit: 'ca. 1 Woche', umfang: '1 Modul, Wechselrichter, Geländerhalterung, 5 m Kabel', img: 'assets/img/set-400-balkone-solar.jpg' }
];
// Platzhalter – vor Livegang mit Quelle belegen: spezifischer Ertrag in kWh/kWp und Jahr, Basis Süd + Geländer senkrecht
const Y_BASIS = 810;
// Platzhalter – vor Livegang mit Quelle belegen: Faktor je Ausrichtung
const AUSRICHTUNG = [ { id: 'sued', label: 'Süd', f: 1.0 }, { id: 'sosw', label: 'Südost/Südwest', f: 0.95 }, { id: 'ow', label: 'Ost/West', f: 0.8 }, { id: 'nord', label: 'Nord', f: 0.55 } ];
// Platzhalter – vor Livegang mit Quelle belegen: Faktor je Montage
const MONTAGE = [ { id: 'gel', label: 'Geländer senkrecht', f: 1.0 }, { id: 'auf', label: 'Aufgeständert', f: 1.2 } ];
// Platzhalter – vor Livegang mit Quelle belegen: Verschattungsabschlag
const VERSCHATTUNG = [ { label: 'keine', v: 0 }, { label: 'etwas', v: 0.15 }, { label: 'viel', v: 0.35 } ];
// Platzhalter – vor Livegang mit Quelle belegen: Eigenverbrauchsanteil je Haushaltsgröße
const HAUSHALT = [ { id: '1', label: '1 Person', ev: 0.55 }, { id: '2', label: '2 Personen', ev: 0.7 }, { id: '3', label: '3 Personen', ev: 0.75 }, { id: '4', label: '4+ Personen', ev: 0.8 } ];
// Platzhalter – vor Livegang aktuellen regionalen Wert mit Quelle einsetzen
const STROMPREIS_CT = 35;
const SPANNE = 0.15; // ±15 % Ertrag für die Spanne
const JAHRE = 20;

const $ = s => document.querySelector(s);
const nf = (n, d = 1) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const eur = n => Math.round(n).toLocaleString('de-DE') + ' €';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bonusFuer = wp => Math.round(REGION.betrag * Math.min(1, wp / REGION.bonusWpVoll));

/* Tracking-Hook: kein Tracking-Code, nur ein Ereignis, das ein späteres Consent-Tool abgreifen kann */
const track = (name, detail = {}) => document.dispatchEvent(new CustomEvent('hw:event', { detail: { event: name, ...detail } }));

/* Region in die Texte schreiben */
document.querySelectorAll('[data-v]').forEach(el => { el.textContent = REGION[el.dataset.v]; });
document.querySelectorAll('.scale__row').forEach(row => {
  const wp = +row.dataset.wp, b = bonusFuer(wp);
  row.querySelector('.scale__bar').style.width = (b / REGION.betrag * 100) + '%';
  row.querySelector('b').textContent = b + ' ' + REGION.waehrung;
});
document.querySelectorAll('[data-aria-badge]').forEach(el => el.setAttribute('aria-label', `Bis zu ${REGION.betrag} ${REGION.waehrung} Klimabonus`));

/* UTM der Seite an Händler-Links durchreichen */
const utm = new URLSearchParams();
try { new URLSearchParams(location.search).forEach((v, k) => { if (k.startsWith('utm_')) utm.set(k, v); }); } catch (e) {}
const haendlerUrl = setId => { const u = new URL(REGION.haendler_url); utm.forEach((v, k) => u.searchParams.set(k, v)); if (setId) u.searchParams.set('set', setId); return u.toString(); };

/* Formular aufbauen */
const chips = (el, name, items, sel) => { el.innerHTML = items.map((it, i) => `<label class="hw-chip"><input type="radio" name="${name}" value="${i}"${i === sel ? ' checked' : ''}><span>${esc(it.label)}</span></label>`).join(''); };
chips($('#f-set'), 'set', SETS.map(s => ({ label: s.wp + ' Wp' })), 0);
chips($('#f-dir'), 'dir', AUSRICHTUNG, 0);
chips($('#f-hh'), 'hh', HAUSHALT, 1);
$('#f-mount').innerHTML = MONTAGE.map((m, i) => `<label><input type="radio" name="mount" value="${i}"${i === 0 ? ' checked' : ''}><span>${esc(m.label)}</span></label>`).join('');
$('#f-price').value = nf(STROMPREIS_CT, 0);

const val = n => +document.querySelector(`input[name="${n}"]:checked`).value;
let rechnerGemeldet = false;

function rechne(user) {
  const set = SETS[val('set')], dir = AUSRICHTUNG[val('dir')], mon = MONTAGE[val('mount')], hh = HAUSHALT[val('hh')];
  const sh = VERSCHATTUNG[+$('#f-shade').value];
  $('#f-shade').setAttribute('aria-valuetext', sh.label);
  const raw = $('#f-price').value.replace(',', '.').trim();
  const preisCt = parseFloat(raw);
  const wrap = $('#w-price'), hint = $('#h-price');
  if (!(preisCt > 0 && preisCt < 200)) {
    wrap.classList.add('hw-input--error'); $('#f-price').setAttribute('aria-invalid', 'true');
    hint.className = 'hw-field__error'; hint.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg> Bitte einen Strompreis zwischen 1 und 199 ct/kWh eingeben.';
    return;
  }
  wrap.classList.remove('hw-input--error'); $('#f-price').removeAttribute('aria-invalid');
  hint.className = 'hw-field__hint'; hint.textContent = 'Trag deinen Tarif ein.';

  const ySpez = Y_BASIS * dir.f * mon.f;
  const ertrag = set.wp / 1000 * ySpez * (1 - sh.v);
  const ersparnis = ertrag * hh.ev * preisCt / 100;
  const bonus = bonusFuer(set.wp);
  const ohne = set.preis / ersparnis, mit = (set.preis - bonus) / ersparnis;
  const lo = (set.preis - bonus) / (ersparnis * (1 + SPANNE)), hi = (set.preis - bonus) / (ersparnis * (1 - SPANNE));

  $('#o-bonus').textContent = bonus;
  $('#o-years').textContent = nf(mit);
  $('#o-span').textContent = `Spanne ca. ${nf(lo)} bis ${nf(hi)} Jahre, je nach tatsächlichem Ertrag.`;
  $('#b-without').textContent = `ca. ${nf(ohne)} J.`; $('#b-with').textContent = `ca. ${nf(mit)} J.`;
  $('#b-without').style.width = '100%'; $('#b-with').style.width = Math.max(20, mit / ohne * 100) + '%';
  $('#o-bars').setAttribute('aria-label', `Amortisation ohne Bonus ca. ${nf(ohne)} Jahre, mit Bonus ca. ${nf(mit)} Jahre`);
  $('#o-save').textContent = 'ca. ' + eur(ersparnis);
  $('#o-save20').textContent = 'ca. ' + eur(ersparnis * JAHRE);
  $('#o-yield').textContent = 'ca. ' + Math.round(ertrag).toLocaleString('de-DE') + ' kWh';
  $('#o-price').textContent = eur(set.preis);
  $('#c-price').textContent = eur(set.preis);
  $('#c-bonus').textContent = '− ' + bonus + ' ' + REGION.waehrung;
  $('#c-net').textContent = eur(set.preis - bonus);
  $('#c-faster').textContent = 'ca. ' + nf(ohne - mit) + ' Jahre';
  $('#o-cta').href = haendlerUrl(set.id); $('#o-cta').dataset.set = set.id;
  $('#o-assume').innerHTML = [
    ['Spezifischer Ertrag (Süd, Geländer)', Y_BASIS + ' kWh/kWp'],
    ['Faktor ' + dir.label, nf(dir.f, 2)], ['Faktor ' + mon.label, nf(mon.f, 2)],
    ['Verschattung ' + sh.label, '−' + Math.round(sh.v * 100) + ' %'],
    ['Eigenverbrauch ' + hh.label, Math.round(hh.ev * 100) + ' %'],
    ['Strompreis', nf(preisCt, 1) + ' ct/kWh'],
    ['Setpreis ' + set.wp + ' Wp', eur(set.preis)],
    ['Bonus', bonus + ' ' + REGION.waehrung + ' (1 ' + REGION.waehrung + ' = 1 €)']
  ].map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('');
  if (user && !rechnerGemeldet) { rechnerGemeldet = true; track('rechner-berechnet', { set: set.id }); }
  document.getElementById('calc').dataset.event = 'rechner-berechnet';
}
$('#calc').addEventListener('input', () => rechne(true));
$('#calc').addEventListener('change', () => rechne(true));
$('#calc').addEventListener('submit', e => e.preventDefault());
rechne(false);

/* Produktkarten */
$('#products').innerHTML = SETS.map((s, i) => `<article class="hw-product">
  <div class="hw-product__media"><img src="${s.img}" alt="Beispielfoto Balkonkraftwerk ${s.wp} Wp am Balkon"></div>
  <div class="hw-product__body">${s.wp >= REGION.bonusWpVoll ? '<span class="hw-product__tag">Voller Bonus</span>' : '<span class="hw-product__tag hw-product__tag--soft">Bonus anteilig</span>'}
  <h3 class="hw-product__title">${esc(s.name)}</h3>
  <p class="hw-product__price hw-num">${eur(s.preis)}<small>inkl. Lieferung, 0 % MwSt.</small></p>
  <ul class="hw-product__list"><li><span>Leistung</span><span>${s.wp} Wp</span></li><li><span>Lieferzeit</span><span>${esc(s.lieferzeit)}</span></li><li><span>Enthalten</span><span>${esc(s.umfang)}</span></li><li class="hw-product__bonus"><span>Bonus</span><span>${bonusFuer(s.wp)} ${esc(REGION.waehrung)}</span></li></ul>
  <a class="hw-btn hw-btn--primary hw-btn--block" href="${esc(haendlerUrl(s.id))}" target="_blank" rel="noopener" data-event="klick-haendler" data-set="${s.id}">Bei ${esc(REGION.haendler)} bestellen</a>
  </div></article>`).join('');

/* Schritte */
const IC = {
  cart: '<path d="M2 3h3l2.5 12h11L21 7H6.2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/>',
  doc: '<path d="M14 2H6v20h12V6z"/><path d="M14 2v4h4M9 13l2 2 4-4"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M9 12h6M12 8v8"/>'
};
const svg = p => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
$('#steps').innerHTML = [
  ['cart', 'Bestellen', `Set bei ${REGION.haendler} wählen. Geliefert wird bis vor die Tür.`],
  ['plug', 'Anstecken', 'Module ans Geländer, Stecker in die Steckdose. Dauert meist unter einer Stunde.'],
  ['doc', 'Anmelden', 'Innerhalb eines Monats im Marktstammdatenregister. Die Anleitung bekommst du von uns.'],
  ['coin', 'Bonus holen', `Rechnung, Foto und MaStR-Bestätigung hochladen, ${REGION.betrag} ${REGION.waehrung} bekommen.`]
].map((s, i) => `<li class="hw-step"><div class="hw-step__icon">${svg(IC[s[0]])}<span class="hw-step__num">${i + 1}</span></div><div><h3 class="hw-step__title">${esc(s[1])}</h3><p class="hw-step__text">${esc(s[2])}</p></div></li>`).join('');

/* FAQ */
const FAQ = [
  ['Darf ich als Mieter*in ein Balkonkraftwerk anbringen?', 'Ja. Seit Oktober 2024 gilt ein Balkonkraftwerk als privilegierte bauliche Veränderung: Deine Vermietung muss zustimmen, darf aber mitreden, wie es angebracht wird. Am besten fragst du kurz schriftlich an, bevor du bestellst.'],
  ['Wie melde ich es im Marktstammdatenregister an?', 'Online unter marktstammdatenregister.de, kostenlos und in etwa 10 Minuten. Das musst du innerhalb eines Monats nach Inbetriebnahme erledigen. Eine Meldung beim Netzbetreiber ist nicht mehr nötig.'],
  ['Wie lange dauert die Auszahlung?', 'Sobald dein Antrag mit Rechnung, Foto und MaStR-Bestätigung vollständig ist, wird er geprüft. Danach bekommst du deine Chiemgauer bar, auf die Regio-Card oder in die Chiemgauer-App.'],
  ['Was ist der Chiemgauer?', `Die Regionalwährung im ${REGION.region}: 1 Chiemgauer = 1 €. Du kannst ihn bei ${REGION.annahmestellen} Annahmestellen ausgeben, vom Bäcker bis zum Hofladen.`],
  ['Was passiert mit der CO₂-Einsparung?', 'Mit dem Antrag überträgst du die CO₂-Minderung deiner Anlage an den Klimabonus e.V. So kann sie gezählt werden, ohne doppelt angerechnet zu werden.'],
  ['Gilt der Bonus auch außerhalb des Chiemgaus?', 'Der Chiemgauer-Bonus gilt in den Landkreisen Rosenheim und Traunstein. Hier Wirken gibt es auch in Flensburg (60 KlimaBoni) und Leipzig (50 KlimaBoni).']
];
$('#faq').innerHTML = FAQ.map(f => `<details data-event="faq-geoeffnet"><summary>${esc(f[0])}</summary><p class="hw-faq__a">${esc(f[1])}</p></details>`).join('');
document.querySelectorAll('#faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) track('faq-geoeffnet', { frage: d.querySelector('summary').textContent }); }));

/* Klick-Events */
document.addEventListener('click', e => { const a = e.target.closest('[data-event="klick-haendler"],[data-event="klick-antrag"]'); if (a) track(a.dataset.event, { set: a.dataset.set || null }); });
}

