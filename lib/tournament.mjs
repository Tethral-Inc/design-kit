// The full path: for each setting the winner stays. A meets B, your pick meets C, then D, and so on through every
// kind. Then a short follow-up between versions of the kind you picked (which font, which accent colour), and on to
// the next setting. Every pick carries forward, so later pictures already wear what you chose.
//
// The same function runs in the round page (it's copied in as text) and in `tdk taste apply`, so the page and the
// saved result can never disagree. Keep it self-contained: no imports, nothing from outside the function.

export function replay(plan, log) {
  var settings = JSON.parse(JSON.stringify(plan.base));
  settings.variants = settings.variants || {};
  var results = {};
  var used = 0;

  function copy(s) { var o = JSON.parse(JSON.stringify(s)); o.variants = o.variants || {}; return o; }

  // One winner-stays run over ids. Returns { winner, also, notes } or { pending } when it needs a pick.
  function stage(dial, d, name, ids, make) {
    var champ = null, queue = ids.slice(), also = [], notes = [], dropped = [], m = 0;
    for (;;) {
      if (!queue.length) return { winner: champ, also: also, notes: notes };
      // after a "neither" with one kind left, show it against the first one that dropped out, so every kind gets seen
      var a = champ !== null ? champ : queue.length === 1 ? dropped[0] : queue.shift();
      if (a === undefined) return { winner: null, also: also, notes: notes };
      var b = queue.shift();
      var type = dial.types[used % dial.types.length];
      var match = { dial: dial.id, stage: name, a: a, b: b, type: type, held: champ !== null, at: used,
        dialIndex: d, dialCount: plan.dials.length, pick: m + 1, picks: Math.max(ids.length - 1, m + 1),
        settingsA: make(a), settingsB: make(b) };
      var e = log[used];
      if (!e || e.dial !== dial.id || e.stage !== name || e.a !== a || e.b !== b) return { pending: match };
      used++; m++;
      if (e.note) notes.push(e.note);
      if (e.pick === 'a') champ = a;
      else if (e.pick === 'b') champ = b;
      else if (e.pick === 'both') { champ = a; also.push(b); }
      else { dropped.push(a, b); champ = null; } // neither: both drop out
    }
  }

  for (var d = 0; d < plan.dials.length; d++) {
    var dial = plan.dials[d];
    var r = results[dial.id] = { kind: null, variant: null, also: [], notes: [], unsettled: false };
    var kinds = dial.kinds.map(function (k) { return k.id; });
    var k = stage(dial, d, 'kind', kinds, function (id) {
      var s = copy(settings); s[dial.id] = id; delete s.variants[dial.id]; return s;
    });
    if (k.pending) return { done: false, next: k.pending, settings: settings, results: results, used: used };
    r.also = k.also; r.notes = k.notes;
    if (k.winner === null) { r.unsettled = true; continue; }
    r.kind = k.winner;
    settings[dial.id] = k.winner;
    delete settings.variants[dial.id];
    var vs = (dial.variants && dial.variants[k.winner]) || [];
    if (vs.length < 2) continue;
    var v = stage(dial, d, 'variant', vs.map(function (x) { return x.id; }), function (id) {
      var s = copy(settings); s.variants[dial.id] = id; return s;
    });
    if (v.pending) return { done: false, next: v.pending, settings: settings, results: results, used: used };
    r.notes = r.notes.concat(v.notes);
    if (v.winner !== null) { r.variant = v.winner; settings.variants[dial.id] = v.winner; }
  }
  return { done: true, next: null, settings: settings, results: results, used: used };
}

/** Roughly how many picks a plan takes: every kind but one, plus the longest follow-up of each setting. */
export function estimate(plan) {
  return plan.dials.reduce(function (n, d) {
    var longest = Object.keys(d.variants || {}).reduce(function (m, k) { return Math.max(m, d.variants[k].length - 1); }, 0);
    return n + d.kinds.length - 1 + longest;
  }, 0);
}
