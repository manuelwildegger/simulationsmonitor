/* leitstand.js – Bedienhilfen des hellen Steuerungsfensters:
     - Reiter „Szenarien | Nur Rhythmus“
     - aktuelles Szenario in der Vorschau und in der Liste
     - Zusammenfassungen der zugeklappten Bereiche (EKG-Form, Labor, Anzeige)
     - Suchfeld (⌘K / Strg+K oder /): findet Szenarien, Rhythmen, Medikamente,
       EKG-Formen, Artefakte, Aktionen und Regler. Enter löst die Taste aus,
       die es auch auf der Seite gibt – die Suche hat keine eigene Logik.
   Läuft nach control.js; alle Tasten sind dann schon gebaut. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var qa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var EMBED = document.documentElement.classList.contains('embed');

  /* ---------- EKG-Regler in den Bereich „EKG-Form“ ---------- */
  var ekgBox = $('ekgSliders');
  ['st', 'qrs', 'pamp', 'qtf', 'uw', 'jw', 'pq'].forEach(function (k) {
    var el = document.querySelector('#sliders .slider.' + k);
    if (el && ekgBox) ekgBox.appendChild(el);
  });

  /* ---------- Reiter ---------- */
  function tab(which) {
    var sz = which === 'sz';
    $('tabSz').setAttribute('aria-selected', sz);
    $('tabRh').setAttribute('aria-selected', !sz);
    $('paneSz').hidden = !sz && !EMBED;
    $('paneRh').hidden = sz && !EMBED;
    $('fallNote').textContent = sz ? 'ein Klick setzt Rhythmus, Druck, Sättigung und Labor'
                                   : 'Druck, Sättigung und Labor bleiben stehen';
  }
  $('tabSz').onclick = function () { tab('sz'); };
  $('tabRh').onclick = function () { tab('rh'); };
  tab('sz');

  /* ---------- aktuelles Szenario ---------- */
  function presetName(b) {
    var t = b.firstChild && b.firstChild.nodeType === 3 ? b.firstChild.nodeValue : b.textContent;
    return t.trim();
  }
  document.addEventListener('szenario', function (e) {
    $('szNow').textContent = e.detail;
    qa('#presetRow button').forEach(function (b) {
      b.classList.toggle('cur', presetName(b) === e.detail);
    });
  });

  /* ---------- BGA-Taste in der Kopfzeile des Laborbereichs ---------- */
  $('btnBgaQuick').addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    $('btnBga').click();
  });

  /* ---------- Zusammenfassungen der Klappbereiche ---------- */
  function sval(k) { var i = document.querySelector('.slider.' + k + ' input'); return i ? parseFloat(i.value) : null; }
  function de(v, d) { return v.toFixed(d).replace('.', ','); }
  function activeText(sel) { var b = document.querySelector(sel + ' .active'); return b ? b.textContent.trim() : ''; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var lastSum = {};
  function setSum(id, html) {
    if (lastSum[id] === html) return;
    lastSum[id] = html;
    var el = $(id); if (el) el.innerHTML = html;
  }
  function summaries() {
    var p = [];
    p.push(esc(activeText('#twRow') || 'T normal'));
    var st = sval('st');
    if (st) p.push('ST <b>' + (st > 0 ? '+' : '−') + de(Math.abs(st), st % 1 ? 1 : 0) + ' mm</b>');
    var blk = document.querySelector('#blockRow .active');
    p.push('QRS ' + sval('qrs') + ' ms');
    p.push(esc(blk ? blk.textContent.trim() : 'kein Block'));
    var pq = sval('pq'); if (pq) p.push('PQ <b>+' + pq + ' ms</b>');
    var pa = sval('pamp'); if (pa !== 100) p.push('P ' + pa + ' %');
    var qt = sval('qtf'); if (qt !== 100) p.push('QT ' + qt + ' %');
    var uw = sval('uw'); if (uw) p.push('U-Welle <b>' + uw + ' %</b>');
    var jw = sval('jw'); if (jw) p.push('J-Welle <b>' + jw + ' %</b>');
    setSum('sumEkg', p.join(' · '));

    var l = [];
    var k = sval('lab-k'), lac = sval('lab-lac'), fio2 = sval('lab-fio2'), t = sval('lab-temp'), hb = sval('lab-hb');
    if (k !== null) l.push((k >= 5.5 || k < 3.5 ? '<b>K ' + de(k, 1) + '</b>' : 'K ' + de(k, 1)));
    if (lac !== null) l.push((lac > 2 ? '<b>Laktat ' + de(lac, 1) + '</b>' : 'Laktat ' + de(lac, 1)) +
                             ($('btnLacAuto').classList.contains('active') ? ' (auto)' : ''));
    if (fio2 !== null) l.push('FiO₂ ' + fio2 + ' %');
    if (hb !== null) l.push('Hb ' + de(hb, 1));
    if (t !== null) l.push((t < 35 || t >= 38.5 ? '<b>' + de(t, 1) + ' °C</b>' : de(t, 1) + ' °C'));
    setSum('sumLab', l.join(' · '));

    var s = [];
    s.push(esc($('pName').value || '–'));
    if ($('pBed').value) s.push(esc($('pBed').value));
    var on = qa('#showRow button.active').map(function (b) { return b.textContent.trim(); });
    var curves = on.filter(function (x) { return /Arterie|Pleth|ZVD/.test(x); });
    s.push('Kurven: ' + (curves.length ? curves.join(', ') : 'nur EKG'));
    var sw = activeText('#sweepRow'); if (sw) s.push(sw.replace(/^(\w+).*\((.*)\)$/, '$2'));
    if (!on.some(function (x) { return x === 'Alarme'; })) s.push('<b>Alarme aus</b>');
    setSum('sumShow', s.join(' · '));
  }
  summaries();
  setInterval(summaries, 400);
  document.addEventListener('click', function () { setTimeout(summaries, 0); }, true);
  document.addEventListener('input', function () { setTimeout(summaries, 0); }, true);

  /* ---------- Suche ---------- */
  var inp = $('srchIn'), list = $('srchList'), wrap = $('srch');
  if (!inp) return;
  var MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $('srchKey').textContent = MAC ? '⌘K' : 'Strg K';

  function norm(t) {
    return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/ß/g, 'ss').replace(/₂/g, '2').replace(/°/g, '').toLowerCase();
  }
  /* Andere Namen, unter denen man sucht */
  var SYN = [
    [/Kammerflimmern/, 'kf vf vt kammer flimmern'], [/Pulslose VT/, 'pvt kammertachykardie'],
    [/VT mit Puls/, 'kammertachykardie'], [/Vorhofflimmern/, 'vhf afib'], [/Vorhofflattern/, 'flattern'],
    [/^Adrenalin/, 'epinephrin suprarenin epi'], [/Noradrenalin/, 'norepinephrin arterenol nora'],
    [/Thoraxkompressionen|Reanimation/, 'cpr hlw rea herzdruckmassage'], [/Asystolie/, 'nulllinie'],
    [/Herzfrequenz/, 'hf puls'], [/SpO/, 'sattigung sauerstoff spo2'], [/Blutdruck|ABP/, 'rr druck abp'],
    [/ZVD/, 'cvp'], [/Atemfrequenz/, 'af atmung'], [/Temperatur/, 'temp fieber'], [/Laktat/, 'lactat'],
    [/Glukose/, 'bz zucker'], [/Kalium/, 'k kalium'], [/Standbild/, 'freeze pause einfrieren'],
    [/Kurven l/, 'leeren neu aufbauen reset zurucksetzen bildschirm wischen'],
    [/Schrittmacher|Pacer/, 'pacer pace pacing'], [/Defi|Schock|Kardioversion/, 'defibrillator schock'],
    [/12-Kanal/, 'ekg zwolf'], [/Schenkelblock|RSB|LSB/, 'schenkelblock'], [/AV-Block/, 'avb block'],
    [/Hinterwand|STEMI/, 'infarkt herzinfarkt mi'], [/NSTEMI/, 'infarkt herzinfarkt'],
    [/Lungenembolie/, 'le embolie'], [/Anaphylaxie/, 'allergie schock'], [/Amiodaron/, 'cordarex'],
    [/Metoprolol/, 'beloc betablocker'], [/Urapidil/, 'ebrantil'], [/Atropin/, 'parasympatholytikum'],
    [/Propofol/, 'narkose'], [/Elektrode ab/, 'ableitung'], [/50-Hz/, 'netzbrumm storung'],
    [/Hypothermie/, 'unterkuhlung kalte'], [/Hyperthermie/, 'mh fieber'], [/ROSC/, 'spontankreislauf']
  ];
  function synFor(label) {
    var k = '';
    SYN.forEach(function (s) { if (s[0].test(label)) k += ' ' + s[1]; });
    return k;
  }
  function headBefore(el, boxSel) {
    var row = el.closest('.btnrow'), h = row && row.previousElementSibling;
    while (h && h.classList.contains('btnrow')) h = h.previousElementSibling;
    if (!h) return '';
    var t = h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.nodeValue : h.textContent;
    return t.trim();
  }

  function medGroup(b) {
    var row = b.closest('.btnrow'), h = row && row.previousElementSibling;
    return h && h.classList.contains('medgrp') ? h.textContent : '';
  }

  function buildIndex() {
    var items = [];
    function add(cat, label, extra, run, key, el, kw) {
      items.push({ cat: cat, label: label, extra: extra || '', run: run, key: key || '',
                   n: norm(label), hay: norm(label + ' ' + (extra || '') + ' ' + cat + ' ' + (kw || '') + synFor(label)), el: el });
    }
    function click(el) { return function () { el.click(); }; }

    qa('#presetRow button').forEach(function (b, i) {
      var sp = b.querySelector('span');
      add('Szenario', presetName(b), headBefore(b), click(b), sp ? sp.textContent.trim() : '', b);
    });
    qa('#rhythmBox button').forEach(function (b) {
      add('Nur Rhythmus', b.textContent.trim(), headBefore(b), function () { b.click(); }, '', b);
    });
    qa('#medBox button.med').forEach(function (b) {
      var nm = b.querySelector('.nm'), ds = b.querySelector('.ds'), ef = b.querySelector('.medeff');
      add('Medikament geben', (nm ? nm.textContent : b.textContent).trim() + (ds ? ' ' + ds.textContent.trim() : ''),
          ef ? ef.textContent.trim() : '', click(b), '', b, medGroup(b));
    });
    qa('#twRow button').forEach(function (b) { add('EKG-Form', b.textContent.trim(), '', click(b), '', b); });
    qa('#blockRow button').forEach(function (b) {
      add('EKG-Form', b.title || b.textContent.trim(), b.title ? b.textContent.trim() : '', click(b), '', b);
    });
    qa('#artRow button').forEach(function (b) { add('Artefakt', b.textContent.trim(), '', click(b), '', b); });
    qa('#defiMode button').forEach(function (b) { add('Defibrillation', b.textContent.trim(), 'Betriebsart', click(b), '', b); });
    qa('#defiEnergy button').forEach(function (b) { add('Defibrillation', 'Energie ' + b.textContent.trim(), '', click(b), '', b); });
    qa('#defiOutcome button').forEach(function (b) { add('Defibrillation', 'Ergebnis: ' + b.textContent.trim(), 'nach dem Schock', click(b), '', b); });

    [['btnShock', null, 'D'], ['btnBga', 'BGA abnehmen', 'B'], ['btnEkg', '12-Kanal-EKG schreiben', 'E'],
     ['btnFreeze', null, 'P'], ['btnClear', 'Kurven löschen – Monitor neu aufbauen', 'L'], ['btnOpen', 'Monitorfenster öffnen'], ['btnDefi', 'Defibrillator öffnen'],
     ['btnPacer', 'Externen Schrittmacher öffnen'], ['btnDecomp', 'Kritische Werte entgleisen (an/aus)'],
     ['btnLacAuto', 'Laktat automatisch (an/aus)'], ['btnMedConv', 'Rhythmusumschlag nach Medikament (an/aus)'],
     ['btnMedClear', 'Medikationsliste leeren'], ['btnRhythmCheck', 'Rhythmuskontrolle jetzt']].forEach(function (a) {
      var b = $(a[0]);
      if (!b || (a[0] === 'btnRhythmCheck' && !b.offsetParent)) return;
      add('Aktion', a[1] || b.textContent.trim(), '', click(b), a[2], b);
    });
    qa('#transRow button').forEach(function (b) { add('Übergang', 'Übergang ' + b.textContent.trim(), 'für Wertänderungen', click(b), '', b); });
    qa('#showRow button').forEach(function (b) {
      add('Anzeige', b.textContent.trim(), b.classList.contains('active') ? 'ist an – ausschalten' : 'ist aus – einschalten', click(b), '', b);
    });
    qa('#sweepRow button').forEach(function (b) { add('Anzeige', 'Kurvengeschwindigkeit ' + b.textContent.trim(), '', click(b), '', b); });

    qa('.slider').forEach(function (d) {
      var nm = d.querySelector('.name'), v = d.querySelector('.v');
      add('Wert einstellen', nm.textContent.trim(), 'jetzt ' + v.textContent.replace(/\s+/g, ' ').trim(),
          function () { reveal(d, d.querySelector('input')); }, '', d);
    });
    [['pName', 'Patientenname'], ['pAge', 'Alter des Patienten'], ['pBed', 'Bettplatz']].forEach(function (f) {
      add('Patient', f[1], $(f[0]).value, function () { reveal($(f[0]).closest('.btnrow'), $(f[0])); }, '', $(f[0]));
    });
    return items;
  }

  /* Bereich aufklappen, hinscrollen, kurz hervorheben, Fokus setzen */
  function reveal(box, focusEl) {
    var det = box.closest('details'); if (det) det.open = true;
    var pane = box.closest('.pane'); if (pane && pane.hidden) tab(pane.id === 'paneRh' ? 'rh' : 'sz');
    box.scrollIntoView({ block: 'center' });
    box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
    if (focusEl) setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 250);
  }

  var CAT_ORDER = ['Szenario', 'Nur Rhythmus', 'Medikament geben', 'Aktion', 'Defibrillation', 'EKG-Form',
                   'Wert einstellen', 'Artefakt', 'Übergang', 'Anzeige', 'Patient'];
  var results = [], sel = 0;

  function score(it, q, toks) {
    if (!toks.every(function (t) { return it.hay.indexOf(t) >= 0; })) return 0;
    var s = 10;
    if (it.n.indexOf(q) === 0) s = 100;
    else if (new RegExp('(^|[\\s(/:+-])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(it.n)) s = 75;
    else if (it.n.indexOf(q) >= 0) s = 55;
    else if (toks.every(function (t) { return it.n.indexOf(t) >= 0; })) s = 40;
    s -= CAT_ORDER.indexOf(it.cat) * 0.5;
    return s;
  }
  function hl(label, q) {
    var n = norm(label);
    if (n.length !== label.length || !q) return esc(label);
    var i = n.indexOf(q);
    if (i < 0) return esc(label);
    return esc(label.slice(0, i)) + '<mark>' + esc(label.slice(i, i + q.length)) + '</mark>' + esc(label.slice(i + q.length));
  }

  function render() {
    var q = norm(inp.value).trim();
    if (!q) { close(); return; }
    var toks = q.split(/\s+/);
    results = buildIndex().map(function (it) { return { it: it, s: score(it, q, toks) }; })
      .filter(function (r) { return r.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 14).map(function (r) { return r.it; });
    /* nach Kategorie gruppieren, die Kategorie des besten Treffers zuerst */
    var cats = [];
    results.forEach(function (r) { if (cats.indexOf(r.cat) < 0) cats.push(r.cat); });
    var ordered = [];
    cats.forEach(function (c) { results.forEach(function (r) { if (r.cat === c) ordered.push(r); }); });
    results = ordered;
    sel = 0;
    var h = '', lastCat = '';
    if (!results.length) h = '<div class="empty">Nichts gefunden für „' + esc(inp.value) + '“</div>';
    results.forEach(function (r, i) {
      if (r.cat !== lastCat) { h += '<div class="grp">' + esc(r.cat) + '</div>'; lastCat = r.cat; }
      h += '<div class="opt" role="option" id="so-' + i + '" data-i="' + i + '">' +
           '<span class="l">' + hl(r.label, q) + '</span>' +
           (r.extra ? '<span class="x">' + esc(r.extra) + '</span>' : '') +
           (r.key ? '<kbd class="key">' + esc(r.key) + '</kbd>' : '') + '</div>';
    });
    if (results.length) h += '<div class="foot"><span><b>↑↓</b> wählen</span><span><b>↵</b> auslösen</span><span><b>esc</b> schließen</span></div>';
    list.innerHTML = h;
    list.hidden = false;
    inp.setAttribute('aria-expanded', 'true');
    mark();
  }
  function mark() {
    qa('.opt', list).forEach(function (o, i) { o.classList.toggle('on', i === sel); o.setAttribute('aria-selected', i === sel); });
    var on = $('so-' + sel);
    if (on) { on.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', on.id); }
  }
  function close() {
    list.hidden = true; list.innerHTML = ''; results = [];
    inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant');
  }
  function run(i) {
    var r = results[i]; if (!r) return;
    inp.value = ''; close(); inp.blur();
    r.run();
  }

  inp.addEventListener('input', render);
  inp.addEventListener('focus', function () { if (inp.value) render(); });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { if (results.length) { sel = (sel + 1) % results.length; mark(); } e.preventDefault(); }
    else if (e.key === 'ArrowUp') { if (results.length) { sel = (sel - 1 + results.length) % results.length; mark(); } e.preventDefault(); }
    else if (e.key === 'Enter') { run(sel); e.preventDefault(); }
    else if (e.key === 'Escape') { if (inp.value) { inp.value = ''; close(); } else inp.blur(); e.preventDefault(); e.stopPropagation(); }
  });
  list.addEventListener('mousedown', function (e) { e.preventDefault(); });
  list.addEventListener('click', function (e) {
    var o = e.target.closest('.opt'); if (o) run(parseInt(o.getAttribute('data-i'), 10));
  });
  list.addEventListener('mousemove', function (e) {
    var o = e.target.closest('.opt'); if (!o) return;
    var i = parseInt(o.getAttribute('data-i'), 10); if (i !== sel) { sel = i; mark(); }
  });
  inp.addEventListener('blur', function () { setTimeout(close, 120); });

  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === 'k') { e.preventDefault(); inp.focus(); inp.select(); return; }
    if (e.key === '/' && !/input|textarea|select/i.test(e.target.tagName)) { e.preventDefault(); inp.focus(); }
  });
})();
