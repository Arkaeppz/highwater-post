// HUD: three layers only — law bar, instrument panel (compass integrated),
// one priced dilemma card with objective guidance + energy forecast.
// Reads st/world defensively: parent may add st.nextObjective /
// st.energyForecast / st.arrivalAltFt later; every field falls back to a
// value computed here from the rings, runway island and flight state.
HP.Hud = function () {
  const el = id => document.getElementById(id);
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const fmt = v => Math.round(num(v, 0)).toLocaleString("en-US");
  const CARDINALS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const cardinal = deg => CARDINALS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  // Signed smallest turn from current heading to a bearing, -180..180.
  const turnTo = (hdg, bearing) => ((bearing - hdg + 540) % 360) - 180;
  const turnText = turn => {
    const a = Math.round(Math.abs(turn));
    if (a <= 10) return "▲ " + a + "°";
    return (turn > 0 ? "▶ " : "◀ ") + a + "°";
  };

  // Compass tape: one tick per 15°, built once across -180..540 so the
  // window never runs off either end. Tick width is set per update from
  // the live compass width (90° visible), so it scales with the panel.
  const tape = el("compassTape"), compass = el("compass");
  let tapeTicks = [], tapeWidth = 0;
  if (tape) {
    let html = "";
    for (let d = -180; d <= 540; d += 15) {
      const m = ((d % 360) + 360) % 360;
      const label = m % 90 === 0 ? cardinal(m) : String(m);
      html += '<i' + (m % 90 === 0 ? ' class="card"' : "") + ">" + label + "</i>";
    }
    tape.innerHTML = html;
    tapeTicks = Array.prototype.slice.call(tape.querySelectorAll("i"));
  }

  // Touch steering: main.js steers from mousemove, so a touch drag is
  // forwarded as one — no second input path to keep in sync.
  window.addEventListener("pointermove", e => {
    if (e.pointerType === "touch" && e.buttons) {
      window.dispatchEvent(new MouseEvent("mousemove",
        { clientX: e.clientX, clientY: e.clientY }));
    }
  }, { passive: true });

  let toastTimer = 0, wasInThermal = false;
  const setText = (id, text) => { const n = el(id); if (n) n.textContent = text; };
  const setClass = (id, cls, on) => { const n = el(id); if (n) n.classList.toggle(cls, !!on); };

  return {
    toast(msg, color) {
      const t = el("toast");
      if (!t) return;
      t.textContent = msg;
      t.style.color = color || "#7ef0c9";
      t.style.opacity = "1";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { t.style.opacity = "0"; }, 2600);
    },

    update(st, world) {
      if (!st || !st.pos) return;
      const rings = (world && world.rings) || [];
      const alt = HP.altitudeFt ? HP.altitudeFt(st) : Math.max(0, Math.round(st.pos.y * 8));
      const hdg = HP.headingDeg ? HP.headingDeg(st)
        : ((Math.round((st.heading || 0) * 180 / Math.PI) % 360) + 360) % 360;
      const speed = num(st.speedKt, 0), vario = num(st.varioFpm, 0);
      const hull = Math.max(0, Math.round(num(st.hull, 100)));

      // Instruments + integrated compass.
      setText("altVal", fmt(alt));
      setClass("altVal", "danger", alt < 700);
      setText("spdVal", Math.round(speed));
      setClass("spdVal", "danger", speed < 60);
      setText("hdgVal", String(hdg).padStart(3, "0") + "°");
      setText("hdgUnit", cardinal(hdg));
      setText("varioVal", (vario >= 0 ? "+" : "−") + fmt(Math.abs(Math.round(vario / 10) * 10)));
      setClass("varioVal", "good", vario > 60);
      setClass("varioVal", "danger", vario < -1100);
      const fill = el("fuelFill");
      if (fill) fill.style.width = Math.max(2, Math.min(100, alt / 38)) + "%";
      setText("scoreVal", fmt(st.score));
      setText("hullVal", hull + "%");
      setClass("hullVal", "danger", hull < 55);
      if (tape && compass && compass.clientWidth) {
        const pxPerDeg = compass.clientWidth / 90;
        if (compass.clientWidth !== tapeWidth) {
          tapeWidth = compass.clientWidth;
          tapeTicks.forEach(t => { t.style.width = (15 * pxPerDeg) + "px"; });
        }
        tape.style.transform = "translateX(" + (-(hdg + 180) * pxPerDeg) + "px)";
      }
      const stall = el("stallWarn");
      if (stall) stall.style.display = st.stalled ? "block" : "none";

      // Next objective: parent-supplied st.nextObjective wins, then the
      // first untaken ring, then the Gullrest strip (island table, since
      // world.runway is a scene group without x/z of its own).
      const next = rings.find(r => r && !r.taken);
      const strip = (HP.ISLANDS && HP.ISLANDS[12]) || { name: "GULLREST", x: -60, z: -4340, h: 62 };
      const obj = st.nextObjective || next ||
        { island: strip.name, x: strip.x, y: (strip.h || 62) * 0.62, z: strip.z, runway: true };
      const name = obj.island || obj.name || "GULLREST";
      const dx = num(obj.x, st.pos.x) - st.pos.x, dz = num(obj.z, st.pos.z) - st.pos.z;
      const distWorld = Math.hypot(dx, dz);
      const distNm = num(obj.distNm, Math.round(distWorld * 8 / 10) / 100);
      const bearing = num(obj.bearingDeg,
        ((Math.atan2(dx, -dz) * 180 / Math.PI) % 360 + 360) % 360);
      const turn = num(obj.turnDeg, turnTo(hdg, bearing));
      const letters = Math.min(12, num(st.letters, 0));
      const rival = num(st.rivalLetters, 0);
      const head = el("missionHead");
      if (head) {
        head.innerHTML = "✉ " + (next ? letters + 1 : 12) + "/12 · " + name +
          ' · <span class="turn">' + turnText(turn).replace(" ", "") + "</span> · " +
          distNm.toFixed(1) + " NM";
      }

      // Route dots.
      document.querySelectorAll("#routeMap i").forEach((dot, i) => {
        dot.className = rings[i] && rings[i].taken ? "done" :
          (rings[i] && rings[i] === next ? "next" : "");
      });

      // Energy forecast: height left after the dive, minutes of height
      // at the current sink, and — when low — where the free height is.
      const fc = st.energyForecast || st.forecast || {};
      const targetAltFt = num(fc.afterDiveAltFt, num(st.arrivalAltFt,
        Math.max(0, Math.round(num(obj.y, 0) * 8))));
      const sink = vario < -60 ? -vario : 300; // still-air rent when level/climbing
      const glideMin = num(fc.glideMinutes, alt / sink);
      let forecast = (next ? "AFTER " : "STRIP ") + fmt(targetAltFt) + " FT · " +
        (st.inThermal ? "CLIMBING FREE" : Math.max(0, Math.round(glideMin)) + " MIN");
      let warn = false;
      if (next && alt < 1100 && !st.inThermal && Array.isArray(HP.THERMALS) && HP.THERMALS.length) {
        let best = null;
        for (const t of HP.THERMALS) {
          const d = Math.hypot(t.x - st.pos.x, t.z - st.pos.z);
          if (!best || d < best.d) best = { d, t };
        }
        if (best) {
          const tTurn = turnTo(hdg,
            ((Math.atan2(best.t.x - st.pos.x, -(best.t.z - st.pos.z)) * 180 / Math.PI) % 360 + 360) % 360);
          forecast = "LOW · THERMAL " + turnText(tTurn).replace(" ", "") + " · " +
            (Math.round(best.d * 8 / 10) / 100).toFixed(1) + " NM";
          warn = true;
        }
      } else if (next && targetAltFt < 600) {
        forecast += " · THIN";
        warn = true;
      }
      if (typeof fc.label === "string" && fc.label) forecast = fc.label;
      if (fc.status === "TIGHT" || fc.status === "SHORT") warn = true;
      setText("ledgerLine", forecast);
      setClass("ledgerLine", "warn", warn);

      // The priced dilemma: both numbers, and who pays if you don't.
      const takeB = document.querySelector(".choice.take b");
      const takeS = document.querySelector(".choice.take span");
      const keepB = document.querySelector(".choice.keep b");
      const keepS = document.querySelector(".choice.keep span");
      if (st.strip) {
        const price = HP.STRIP_PRICE || {};
        if (takeB) takeB.textContent = "REPAIR HULL";
        if (takeS) takeS.textContent = "−" + num(price.repairPerHull, 6) + " PTS / %";
        if (keepB) keepB.textContent = "WINCH LAUNCH";
        if (keepS) keepS.textContent = "−" + fmt(num(price.relaunch, 250)) + " PTS";
      } else if (next) {
        const dropFt = num(st.guide && st.guide.dropFt,
          alt - Math.max(0, Math.round(num(obj.y, 0) * 8)));
        if (takeB) takeB.textContent = dropFt >= 0 ? "DIVE THE RING" : "CLIMB TO RING";
        if (takeS) takeS.textContent = "+" + fmt(num(next.pay, 300) + 120) +
          " PTS · " + (dropFt >= 0 ? "−" : "+") + fmt(Math.abs(dropFt)) + " FT";
        if (keepB) keepB.textContent = "KEEP HEIGHT";
        if (keepS) keepS.textContent = "−150 PTS · VESK " + rival + "/12";
      } else {
        if (takeB) takeB.textContent = "LAND SLOW";
        if (takeS) takeS.textContent = "+500 PTS · BONUS";
        if (keepB) keepB.textContent = "COME IN HOT";
        if (keepS) keepS.textContent = "−46% HULL";
      }

      // Thermal toast on entry only — not re-armed every frame.
      if (st.inThermal && !wasInThermal) {
        this.toast("THERMAL — FREE HEIGHT +" + Math.round(vario) + " FT/MIN", "#ffd166");
      }
      wasInThermal = !!st.inThermal;
    },

    debrief(st) {
      if (!st) return;
      const letters = Math.max(0, Math.min(12, Math.round(num(st.letters, 0))));
      const rival = Math.max(0, Math.min(12, Math.round(num(st.rivalLetters, 0))));
      const hull = Math.max(0, Math.min(100, Math.round(num(st.hull, 0))));
      const score = Math.round(num(st.score, 0));
      const islands = Array.isArray(HP.ISLANDS) ? HP.ISLANDS : [];
      const signed = v => (v >= 0 ? "+" : "−") + fmt(Math.abs(v));
      const mins = Math.floor(num(st.timeSec, 0) / 60);
      const secs = Math.round(num(st.timeSec, 0) % 60);

      // Itemised ledger, honest about what state actually tracks:
      // letter base pay is the island table, the landing bonus is the
      // flight.js formula, repairs are st.repairSpent. Ring bonuses
      // (low + centre) have no running total in state, so unless a
      // centre/low total is supplied they are the derived remainder
      // that makes the rows sum to the score — and labelled derived.
      let lettersPay = 0;
      for (let i = 0; i < letters; i++) lettersPay += num(islands[i] && islands[i].pay, 300);
      const landing = st.landed
        ? Math.round(num(st.landingBonus, 500 + hull * 4 + letters * 120)) : 0;
      const repair = Math.round(num(st.repairSpent, 0));
      const winch = Math.round(num(st.winchSpent,
        num(st.relaunchSpent, num(st.stripCount, 0) * num(HP.STRIP_PRICE && HP.STRIP_PRICE.relaunch, 250))));
      const remainder = score - lettersPay - landing + repair + winch;
      const centre = [st.centreBonusTotal, st.centreBonuses, st.centreBonus]
        .find(v => typeof v === "number" && isFinite(v));
      const low = [st.lowBonusTotal, st.lowBonuses, st.lowBonus]
        .find(v => typeof v === "number" && isFinite(v));
      let bonusRows = "";
      if (centre !== undefined || low !== undefined) {
        const c = Math.round(num(centre, 0)), l = Math.round(num(low, remainder - c));
        bonusRows =
          '<div class="lrow"><span>◎ CENTRE BONUSES</span><b>' + signed(c) + "</b></div>" +
          '<div class="lrow"><span>▼ LOW-RING BONUSES' +
          (low === undefined ? " (DERIVED)" : "") + "</span><b>" + signed(l) + "</b></div>";
      } else {
        const plausible = remainder >= 0 && remainder <= 180 * letters;
        bonusRows = '<div class="lrow"><span>◎ RING BONUSES · LOW+CENTRE (DERIVED)</span><b>' +
          signed(remainder) + "</b></div>";
        if (!plausible) bonusRows = bonusRows.replace("RING BONUSES · LOW+CENTRE", "OTHER ADJUSTMENTS");
      }

      // Grade from score, hull and letters (60/15/25): a full route,
      // a clean hull and a ~10k score is the A/S band.
      const gradePts = Math.min(1, Math.max(0, score) / 10200) * 60 +
        letters / 12 * 25 + hull / 100 * 15;
      const grade = gradePts >= 95 ? "S" : gradePts >= 88 ? "A" : gradePts >= 78 ? "B" :
        gradePts >= 65 ? "C" : gradePts >= 50 ? "D" : "F";
      const starCount = gradePts >= 94 ? 5 : gradePts >= 84 ? 4 : gradePts >= 70 ? 3 :
        gradePts >= 52 ? 2 : gradePts >= 34 ? 1 : 0;
      const stars = "★★★★★".slice(0, starCount) + "☆☆☆☆☆".slice(0, 5 - starCount);

      // VESK scoreboard is explicit both ways — "YOU 12/12 · VESK
      // BEATEN 10/12" — and never claims a rout on a 12/12 tie:
      // landed against her 12 is a landing race won, not a beating.
      const vesk = st.landed
        ? (rival < letters
          ? "YOU " + letters + "/12 · VESK BEATEN " + rival + "/12"
          : "YOU " + letters + "/12 · VESK " + rival + "/12 — LANDED FIRST")
        : "VESK " + rival + "/12 · YOU " + letters + "/12 — ROUTE UNFINISHED";
      const nextIsl = islands[letters];
      const nextLeg = st.landed
        ? "NEXT: DAWN REMATCH — BEAT " + grade
        : letters < 12 && nextIsl
          ? "NEXT: " + nextIsl.name + " · " + fmt(nextIsl.pay) + " PTS"
          : "NEXT: GULLREST STRIP — LAND SLOW";

      // Route strip: 12 letter islands + Gullrest as dots only — the
      // names live in the title attributes, not as a stacked code row.
      let route = "";
      for (let i = 0; i < 13; i++) {
        const isl = islands[i] || { name: i === 12 ? "GULLREST" : "ISLE " + (i + 1) };
        const done = i < letters || (i === 12 && st.landed);
        route += '<div class="rcell' + (done ? " done" : i === letters ? " next" : "") +
          '" title="' + isl.name + '"><i></i></div>';
      }

      const spent = Math.max(0, Math.round(num(st.heightSpent, 0)));
      const earned = Math.max(0, Math.round(num(st.heightEarned, 0)));
      const barTotal = Math.max(1, spent + earned);
      const lowest = num(st.minAltFt, 99999) >= 99999 ? "—" : fmt(Math.max(0, st.minAltFt)) + " FT";

      setText("debriefTitle", st.landed ? "POST DELIVERED" : "ROUTE UNFINISHED");
      const rows = el("debriefRows");
      if (rows) {
        rows.innerHTML =
          '<div class="debTop">' +
            '<div class="gradeBadge" aria-label="grade ' + grade + '"><b>' + grade +
              "</b><span>" + stars + "</span></div>" +
            '<div class="debHead">' +
              '<div class="debScore"><span>FINAL SCORE</span><b>' + fmt(score) + "</b></div>" +
              '<div class="veskLine">' + vesk + "</div>" +
            "</div>" +
          "</div>" +
          '<div class="ledgerRows">' +
            '<div class="lrow"><span>✉ LETTERS ' + letters + '/12 · BASE PAY</span><b>' +
              signed(lettersPay) + "</b></div>" +
            bonusRows +
            (st.landed
              ? '<div class="lrow"><span>⚓ LANDING · GULLREST + HULL ' + hull + '%</span><b>' +
                signed(landing) + "</b></div>"
              : '<div class="lrow dim"><span>⚓ LANDING · NOT LANDED</span><b>0</b></div>') +
            (repair + winch > 0
              ? '<div class="lrow neg"><span>🔧 REPAIRS + WINCH</span><b>' +
                signed(-(repair + winch)) + "</b></div>" : "") +
            '<div class="lrow total"><span>TOTAL</span><b>' + fmt(score) + " PTS</b></div>" +
          "</div>" +
          '<div class="heightChart">' +
            '<div class="hbar"><i class="spent" style="width:' +
              Math.round(spent / barTotal * 100) + '%"></i><i class="earned" style="width:' +
              Math.round(earned / barTotal * 100) + '%"></i></div>' +
            '<div class="debMeta">SPENT ' + fmt(spent) + " · EARNED " + fmt(earned) +
              " · NET " + signed(earned - spent) + " FT</div>" +
            '<div class="debMeta nextLeg">' + nextLeg + "</div>" +
          "</div>" +
          '<div class="routeStrip">' + route + "</div>" +
          '<div class="debBreadth"><span><b>13</b> ISLANDS</span><span><b>12</b> LETTERS</span>' +
            "<span><b>24</b> THERMALS</span>" +
            "<span><b>0</b> ENGINES</span></div>";
      }
      const app = el("app"), panel = el("debrief");
      if (app) app.classList.add("debrief-open");
      if (panel) panel.hidden = false;
    }
  };
};
