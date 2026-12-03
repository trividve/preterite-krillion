/* KRILLION · PRETÉRITO EDITION — prompts, answer key and scoring engine.
   Pure logic (no DOM) so it can be tested in Node. */
(function (root) {
  'use strict';

  // Classic Krillion scoring ladder (ordered by points).
  const TIERS = [
    { k: 'plank',  name: 'PLANKTON',          pts: 10,  sq: '🟩', color: '#7fe3b0' },
    { k: 'clever', name: 'TOO CLEVER',        pts: 15,  sq: '🟨', color: '#ffd45e' },
    { k: 'school', name: 'SCHOOLER',          pts: 30,  sq: '🟦', color: '#4cc9ff' },
    { k: 'rare',   name: 'RARE',              pts: 60,  sq: '🟪', color: '#b98cff' },
    { k: 'deep',   name: 'DEEP CUT',          pts: 85,  sq: '🟧', color: '#ff9a3c' },
    { k: 'krill',  name: 'ONE IN A KRILLION', pts: 100, sq: '🟥', color: '#ff4f6a' }
  ];
  const TIER = {}; TIERS.forEach((t, i) => { t.rank = i; TIER[t.k] = t; });
  const METERS_PER_POINT = 3;           // 100 pts = 300 m, 700 pts = 2100 m
  const MAX_DEPTH = 700 * METERS_PER_POINT;
  const SECONDS = 25;

  const PERSON = {
    yo: 'yo', tu: 'tú', el: 'él/ella/usted', nos: 'nosotros', vos: 'vosotros', ellos: 'ellos/ellas/ustedes'
  };

  // Entry format: "form/infinitive" (or "form/infinitive/person" for prompt 7)
  const PROMPTS = [
    {
      tag: 'REGULAR · -AR',
      text: 'Type any regular -AR verb in the YO form.',
      hint: 'No stem changes, no spelling tricks. The simple one.',
      person: 'yo',
      rule: 'Regular -ar verbs: drop -ar, add -é for yo (hablar → hablé).',
      tiers: {
        plank: 'hablé/hablar, compré/comprar, trabajé/trabajar, caminé/caminar, estudié/estudiar, miré/mirar, llamé/llamar, terminé/terminar, necesité/necesitar, bailé/bailar, canté/cantar, visité/visitar, escuché/escuchar',
        clever: 'chateé/chatear, tuiteé/tuitear, googleé/googlear, hackeé/hackear, whatsappeé/whatsappear',
        school: 'viajé/viajar, olvidé/olvidar, pensé/pensar, cociné/cocinar, nadé/nadar, ayudé/ayudar, lavé/lavar, esperé/esperar, cené/cenar, dibujé/dibujar, preparé/preparar, ahorré/ahorrar',
        rare: 'desayuné/desayunar, cepillé/cepillar, regalé/regalar, estacioné/estacionar, afeité/afeitar, lastimé/lastimar, enojé/enojar, emocioné/emocionar, mojé/mojar, ensucié/ensuciar',
        deep: 'ahuyenté/ahuyentar, apuñalé/apuñalar, ensillé/ensillar, cuchicheé/cuchichear, fisgoneé/fisgonear, enyesé/enyesar, aullé/aullar, maullé/maullar',
        krill: 'cacareé/cacarear, chapoteé/chapotear, zozobré/zozobrar, garabateé/garabatear'
      }
    },
    {
      tag: 'REGULAR · -ER / -IR',
      text: 'Type any ELLOS form of a regular -ER or -IR verb.',
      hint: 'Regular means: no stem change and no i→y. Just the plain ending.',
      person: 'ellos',
      rule: 'Regular -er/-ir verbs: stem + -ieron for ellos (comer → comieron).',
      tiers: {
        plank: 'comieron/comer, vivieron/vivir, bebieron/beber, escribieron/escribir, abrieron/abrir, salieron/salir, aprendieron/aprender, corrieron/correr, vendieron/vender, recibieron/recibir, decidieron/decidir, subieron/subir, debieron/deber',
        clever: 'gruñeron/gruñir, bulleron/bullir, tañeron/tañer, zambulleron/zambullir, engulleron/engullir',
        school: 'respondieron/responder, permitieron/permitir, dividieron/dividir, sufrieron/sufrir, descubrieron/descubrir, rompieron/romper, prometieron/prometer, metieron/meter, partieron/partir, cosieron/coser, compartieron/compartir, asistieron/asistir, unieron/unir',
        rare: 'ofrecieron/ofrecer, conocieron/conocer, nacieron/nacer, crecieron/crecer, aparecieron/aparecer, pertenecieron/pertenecer, escupieron/escupir, lamieron/lamer, encogieron/encoger, escogieron/escoger',
        deep: 'barrieron/barrer, tosieron/toser, sucumbieron/sucumbir, ensordecieron/ensordecer, arremetieron/arremeter, sorbieron/sorber',
        krill: 'escurrieron/escurrir, entumecieron/entumecer, estremecieron/estremecer, desvanecieron/desvanecer'
      }
    },
    {
      tag: 'SPELLING CHANGE',
      text: 'Type any YO form that needs a spelling change: c→qu, g→gu, z→c (or gu→gü).',
      hint: 'Think of verbs ending in -car, -gar, -zar, -guar.',
      person: 'yo',
      rule: 'Before -é the spelling shifts to keep the sound: c→qu, g→gu, z→c, gu→gü.',
      tiers: {
        plank: 'busqué/buscar, pagué/pagar, llegué/llegar, toqué/tocar, saqué/sacar, empecé/empezar, comencé/comenzar, jugué/jugar',
        clever: 'cliqué/clicar',
        school: 'practiqué/practicar, expliqué/explicar, almorcé/almorzar, abracé/abrazar, apagué/apagar, entregué/entregar, marqué/marcar, lancé/lanzar, cacé/cazar',
        rare: 'organicé/organizar, crucé/cruzar, aterricé/aterrizar, utilicé/utilizar, rechacé/rechazar, colgué/colgar, negué/negar, rogué/rogar, dediqué/dedicar, critiqué/criticar, indiqué/indicar, ataqué/atacar, ahogué/ahogar, amenacé/amenazar, gocé/gozar',
        deep: 'pesqué/pescar, regué/regar, enjuagué/enjuagar, tropecé/tropezar, avergoncé/avergonzar',
        krill: 'averigüé/averiguar, apacigüé/apaciguar, atestigüé/atestiguar, santigüé/santiguar'
      }
    },
    {
      tag: 'STEM-CHANGING -IR',
      text: 'Type any ÉL/ELLA form of a stem-changing -IR verb (e→i or o→u).',
      hint: 'The stem change only happens in the third person: él, ella, ellos…',
      person: 'el',
      rule: 'Stem-changing -ir verbs change e→i or o→u in the third person (pedir → pidió, dormir → durmió).',
      tiers: {
        plank: 'pidió/pedir, durmió/dormir, sirvió/servir, prefirió/preferir, murió/morir, siguió/seguir, sintió/sentir, repitió/repetir',
        school: 'mintió/mentir, vistió/vestir, despidió/despedir, divirtió/divertir, convirtió/convertir, advirtió/advertir, eligió/elegir, corrigió/corregir, competió/competir, hirió/herir',
        rare: 'sugirió/sugerir, invirtió/invertir, impidió/impedir, consiguió/conseguir, persiguió/perseguir, gimió/gemir, digirió/digerir, refirió/referir, rindió/rendir, midió/medir',
        deep: 'derritió/derretir, concibió/concebir, adhirió/adherir, transfirió/transferir, hirvió/hervir, embistió/embestir, reinvirtió/reinvertir',
        krill: 'riñó/reñir, tiñó/teñir, ciñó/ceñir, constriñó/constreñir'
      }
    },
    {
      tag: 'IRREGULAR STEM',
      text: 'Type any YO form of a verb with an irregular preterite stem.',
      hint: 'Think tuve, hice, dije… no accents, and the ending is a plain -e. Try obscure ones!',
      person: 'yo',
      rule: 'Irregular-stem verbs swap the stem and take unaccented endings: -e, -iste, -o, -imos, -isteis, -ieron.',
      tiers: {
        plank: 'tuve/tener, hice/hacer, puse/poner, pude/poder, dije/decir, vine/venir, quise/querer, estuve/estar, supe/saber',
        clever: 'detuve/detener, mantuve/mantener, contuve/contener, obtuve/obtener, retuve/retener, sostuve/sostener, propuse/proponer, supuse/suponer, compuse/componer, dispuse/disponer, expuse/exponer, impuse/imponer, repuse/reponer, predije/predecir, contradije/contradecir, maldije/maldecir, bendije/bendecir, deshice/deshacer, rehice/rehacer, satisfice/satisfacer, convine/convenir, previne/prevenir, intervine/intervenir, atraje/atraer, extraje/extraer, distraje/distraer, contraje/contraer, sustraje/sustraer',
        school: 'anduve/andar, traje/traer, conduje/conducir, produje/producir',
        rare: 'traduje/traducir, reduje/reducir, seduje/seducir, introduje/introducir, deduje/deducir',
        deep: 'cupe/caber, hube/haber, induje/inducir, reproduje/reproducir',
        krill: 'aduje/aducir, abduje/abducir, eduje/educir'
      }
    },
    {
      tag: 'I → Y',
      text: 'Type any ÉL or ELLOS form with the i→y spelling change.',
      hint: 'An unaccented i between two vowels turns into y. (-aer, -eer, -oír, -uir verbs.)',
      person: 'el',
      ellosAuto: true,
      rule: 'An unstressed i between vowels becomes y: leer → leyó / leyeron, construir → construyó / construyeron.',
      tiers: {
        plank: 'leyó/leer, creyó/creer, cayó/caer, oyó/oír, construyó/construir',
        clever: 'releyó/releer, reconstruyó/reconstruir, descreyó/descreer, entreoyó/entreoír',
        school: 'huyó/huir, destruyó/destruir, incluyó/incluir, contribuyó/contribuir, concluyó/concluir, influyó/influir, poseyó/poseer, sustituyó/sustituir',
        rare: 'distribuyó/distribuir, atribuyó/atribuir, excluyó/excluir, instruyó/instruir, constituyó/constituir, recayó/recaer, decayó/decaer, proveyó/proveer',
        deep: 'royó/roer, corroyó/corroer, diluyó/diluir, disminuyó/disminuir, retribuyó/retribuir, restituyó/restituir, desoyó/desoír, fluyó/fluir, obstruyó/obstruir, afluyó/afluir',
        krill: 'arguyó/argüir, sobreseyó/sobreseer, rehuyó/rehuir, inmiscuyó/inmiscuir'
      }
    },
    {
      tag: 'IRREGULAR · ANY PERSON',
      text: 'Type any irregular preterite form for tú, él, nosotros, vosotros or ellos. (Not yo!)',
      hint: 'Ser/ir, dar, ver, tener, hacer, decir, traer… and the sneaky vosotros forms.',
      person: 'any',
      rule: 'Irregular preterites keep their special stem in every person.',
      tiers: {
        plank: 'fue/ser o ir/el, fueron/ser o ir/ellos, hizo/hacer/el, hicieron/hacer/ellos, tuvo/tener/el, tuvieron/tener/ellos, dijo/decir/el, puso/poner/el, vino/venir/el, quiso/querer/el, pudo/poder/el, estuvo/estar/el, dio/dar/el, vio/ver/el, dieron/dar/ellos, vieron/ver/ellos, supo/saber/el, vinieron/venir/ellos, pusieron/poner/ellos, quisieron/querer/ellos, pudieron/poder/ellos, estuvieron/estar/ellos',
        clever: 'obtuvo/obtener/el, mantuvo/mantener/el, contuvo/contener/el, detuvo/detener/el, sostuvo/sostener/el, retuvo/retener/el, propuso/proponer/el, compuso/componer/el, supuso/suponer/el, dispuso/disponer/el, expuso/exponer/el, impuso/imponer/el, predijo/predecir/el, deshizo/deshacer/el, rehizo/rehacer/el, satisfizo/satisfacer/el, convino/convenir/el, intervino/intervenir/el, previno/prevenir/el, atrajo/atraer/el, extrajo/extraer/el, distrajo/distraer/el, contrajo/contraer/el, sustrajo/sustraer/el, obtuvieron/obtener/ellos, mantuvieron/mantener/ellos, propusieron/proponer/ellos',
        school: 'fuiste/ser o ir/tu, fuimos/ser o ir/nos, hiciste/hacer/tu, hicimos/hacer/nos, tuviste/tener/tu, tuvimos/tener/nos, dijiste/decir/tu, dijimos/decir/nos, pusiste/poner/tu, pusimos/poner/nos, estuviste/estar/tu, estuvimos/estar/nos, pudiste/poder/tu, pudimos/poder/nos, quisiste/querer/tu, quisimos/querer/nos, supiste/saber/tu, supimos/saber/nos, viniste/venir/tu, vinimos/venir/nos, diste/dar/tu, dimos/dar/nos, viste/ver/tu, vimos/ver/nos, dijeron/decir/ellos, trajo/traer/el, anduvo/andar/el, anduvieron/andar/ellos',
        rare: 'trajeron/traer/ellos, condujo/conducir/el, condujeron/conducir/ellos, produjeron/producir/ellos, tradujeron/traducir/ellos, trajiste/traer/tu, trajimos/traer/nos, condujiste/conducir/tu, condujimos/conducir/nos, anduviste/andar/tu, anduvimos/andar/nos, cupo/caber/el, hubo/haber/el',
        deep: 'fuisteis/ser o ir/vos, hicisteis/hacer/vos, tuvisteis/tener/vos, dijisteis/decir/vos, pusisteis/poner/vos, estuvisteis/estar/vos, quisisteis/querer/vos, pudisteis/poder/vos, supisteis/saber/vos, vinisteis/venir/vos, disteis/dar/vos, visteis/ver/vos',
        krill: 'trajisteis/traer/vos, condujisteis/conducir/vos, anduvisteis/andar/vos, tradujisteis/traducir/vos, produjisteis/producir/vos, cupisteis/caber/vos, hubisteis/haber/vos, cupieron/caber/ellos'
      }
    }
  ];

  // ---- normalisation -------------------------------------------------------
  const PRONOUNS = ['yo', 'tu', 'tú', 'el', 'él', 'ella', 'usted', 'ud', 'ellos', 'ellas', 'ustedes', 'uds', 'nosotros', 'nosotras', 'vosotros', 'vosotras'];
  function stripAccents(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); }
  function clean(s) { return String(s == null ? '' : s).normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.,;:!?¡¿"'()]/g, ''); }
  function key(s) {
    let c = clean(s);
    const parts = c.split(' ');
    if (parts.length === 2 && PRONOUNS.indexOf(parts[0]) >= 0) c = parts[1];
    return stripAccents(c);
  }

  // ---- build lookup tables ------------------------------------------------
  function guessStemChange(inf, form) {
    for (let i = 0; i < Math.min(inf.length, form.length); i++) if (inf[i] !== form[i]) return inf[i] + '→' + form[i];
    return '';
  }
  function explain(pi, e) {
    const p = PROMPTS[pi];
    const per = PERSON[e.person] || '';
    const head = e.form + ' = ' + e.inf + ' (' + per + '). ';
    let why = '';
    const f = e.form;
    switch (pi) {
      case 0: why = 'Regular -ar: ' + e.inf.replace(/ar$/, '') + ' + é.'; if (e.tier === 'clever') why = 'A loanword/neologism verb — still a regular -ar: stem + é. Technically valid, wonderfully cheeky.'; break;
      case 1: why = 'Regular -er/-ir: stem + ieron.';
        if (/(ñ|ll)eron$/.test(f)) why = 'After ñ or ll the i of -ieron disappears (' + f.replace(/eron$/, '') + '+eron). A wrinkle on the regular pattern, so it counts as Too Clever.'; break;
      case 2:
        if (/güé$/.test(f)) why = 'gu→gü: the u must be pronounced, so it gets a diaeresis before é.';
        else if (/qué$/.test(f)) why = 'c→qu: keeps the hard /k/ sound before é.';
        else if (/gué$/.test(f)) why = 'g→gu: keeps the hard /g/ sound before é.';
        else if (/cé$/.test(f)) why = 'z→c: Spanish avoids ze/zi, so z becomes c before é.';
        if (e.tier === 'clever') why += ' (A loanword verb with the c→qu change — Too Clever!)';
        break;
      case 3: {
        const ch = guessStemChange(e.inf, f);
        why = 'Stem change ' + (ch || 'e→i / o→u') + ' in the third person of an -ir verb.';
        if (/ñó$/.test(f)) why += ' The i of -ió is absorbed by the ñ (riñ+ó).';
        break; }
      case 4:
        why = (/duj/.test(f) ? 'j-stem (-ducir verbs): stem -duj-' : 'Irregular stem ' + f.replace(/e$/, '') + '-') + ' + -e, with no accent. Ellos would be -eron after j.';
        if (e.tier === 'clever') why = 'A compound of an everyday irregular verb — it borrows the same stem, so it is valid but "too clever". ' + f.replace(/e$/, '') + '- + e.';
        break;
      case 5: why = 'Unstressed i between vowels becomes y.'; if (e.tier === 'clever') why += ' (A prefixed form of an easy verb — Too Clever.)'; break;
      case 6:
        why = 'Irregular preterite.';
        if (/^f(ue|ui)/.test(f)) why = 'Ser and ir share exactly the same preterite forms — context tells you which verb it is.';
        else if (/^(di|vi|dio|vio|dieron|vieron)/.test(f) || /^(dimos|vimos|diste|viste|disteis|visteis)$/.test(f)) why = 'Dar and ver take -er/-ir endings with no accents (one-syllable forms never get one).';
        else if (/j(eron)$/.test(f)) why = 'Stems ending in j drop the i: -eron instead of -ieron (dijeron, trajeron, condujeron).';
        else if (e.person === 'vos') why = 'Vosotros (Spain) always ends in -isteis. Rarely typed, so rarely matched!';
        else if (/^(tuv|estuv|anduv|pus|pud|sup|quis|vin|hic|hiz|dij)/.test(f)) why = 'Irregular stem: ' + f.replace(/(iste|imos|isteis|ieron|o|iste|ó)$/, '') + '- + unaccented endings.';
        if (e.tier === 'clever') why = 'A compound of a basic irregular verb — same stem, so valid, but it dodges the challenge. Too Clever!';
        break;
    }
    return head + why;
  }

  const LEX = {};            // global lexicon: key -> [{prompt, entry}]
  PROMPTS.forEach((p, pi) => {
    p.map = {};
    p.entries = [];
    TIERS.forEach(t => {
      const raw = p.tiers[t.k];
      if (!raw) return;
      raw.split(',').forEach(tok => {
        const bits = tok.trim().split('/').map(s => s.trim());
        if (!bits[0]) return;
        const add = (form, inf, person) => {
          const e = { form, inf, person, tier: t.k, pts: t.pts };
          e.note = explain(pi, e);
          const kk = key(form);
          if (p.map[kk]) throw new Error('duplicate answer in prompt ' + (pi + 1) + ': ' + form);
          p.map[kk] = e; p.entries.push(e);
          (LEX[kk] = LEX[kk] || []).push({ prompt: pi, entry: e });
        };
        const person = pi === 6 ? bits[2] : p.person;
        add(bits[0], bits[1], person);
        if (p.ellosAuto && /yó$/.test(bits[0])) add(bits[0].replace(/yó$/, 'yeron'), bits[1], 'ellos');
      });
    });
  });

  // ---- public engine ------------------------------------------------------
  function lookup(pi, input) {
    const kk = key(input);
    if (!kk) return { status: 'empty' };
    const e = PROMPTS[pi].map[kk];
    if (e) return { status: 'ok', entry: e, key: kk };
    if (LEX[kk]) return { status: 'elsewhere', key: kk, other: LEX[kk][0].entry };
    return { status: 'miss', key: kk };
  }
  function bump(tierKey) {
    const t = TIER[tierKey];
    return TIERS[Math.min(TIERS.length - 1, t.rank + 1)];
  }
  /* Score one round. answers: [{id, text}], roomSize = number of players in room.
     Unique bonus (multiplayer): if the answer is valid and nobody else typed the same
     answer, the tier is bumped one rung up the ladder (capped at 100 = One in a Krillion). */
  function scoreRound(pi, answers, roomSize) {
    const counts = {};
    answers.forEach(a => { const k = key(a.text || ''); if (k) counts[k] = (counts[k] || 0) + 1; });
    return answers.map(a => {
      const r = lookup(pi, a.text || '');
      if (r.status !== 'ok') return { id: a.id, ok: false, tier: null, base: 0, pts: 0, bonus: false, status: r.status };
      const baseT = TIER[r.entry.tier];
      let t = baseT, bonus = false;
      if (roomSize >= 2 && counts[r.key] === 1) { const b = bump(r.entry.tier); if (b.rank > baseT.rank) { t = b; bonus = true; } }
      return { id: a.id, ok: true, tier: t.k, base: baseT.pts, pts: t.pts, bonus, status: 'ok', form: r.entry.form };
    });
  }

  const api = { TIERS, TIER, PROMPTS, SECONDS, METERS_PER_POINT, MAX_DEPTH, PERSON, key, clean, stripAccents, lookup, scoreRound, bump };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KR = api;
})(typeof window !== 'undefined' ? window : globalThis);
