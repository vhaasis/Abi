// E2E-Smoke-Test: node tests/e2e.cjs (startet eigenen Server auf :8765)
const { chromium, devices } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");
const OUT = process.env.SHOTS || path.join(__dirname, "..", "tmp-shots");
require("fs").mkdirSync(OUT, { recursive: true });

(async () => {
  const srv = spawn("python3", ["-m", "http.server", "8765"], { cwd: path.join(__dirname, ".."), stdio: "ignore" });
  await new Promise(r => setTimeout(r, 800));
  const B = "http://localhost:8765/";
  const browser = await chromium.launch();
  const errors = [];
  let fail = 0;
  const expect = (c, m) => { console.log((c ? "OK  " : "FAIL") + " " + m); if (!c) fail++; };
  for (const [name, opts] of [["mobil", devices["iPhone 13"]], ["laptop", { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }]]) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    page.on("pageerror", e => errors.push(`${name}: ${e.message}`));
    page.on("console", m => { if (m.type() === "error") errors.push(`${name} console: ${m.text()}`); });
    page.on("dialog", d => d.accept());
    await page.goto(B);
    await page.waitForSelector(".hero");
    expect(await page.locator(".big").first().textContent() !== "", `${name}: Startseite mit Countdown`);
    await page.screenshot({ path: `${OUT}/${name}-1-start.png`, fullPage: true });

    // Diagnose: erste Frage richtig, Rest überspringen
    await page.click("a.cta");
    await page.waitForSelector("#d-final");
    await page.fill("#d-final", "4");
    await page.click("#d-check");
    await page.waitForTimeout(900);
    for (let i = 0; i < 40 && !(await page.locator("text=Ergebnis Diagnosetest").count()); i++) { await page.click("#d-skip"); await page.waitForTimeout(50); }
    await page.waitForSelector("text=Ergebnis Diagnosetest");
    expect((await page.textContent("main")).includes("2 / "), `${name}: Diagnose-Ergebnis zählt richtige BE`);
    await page.screenshot({ path: `${OUT}/${name}-2-diagnose.png`, fullPage: true });

    // Üben: IQB-Aufgabe mit Tipps, falsches Ergebnis -> Fehlerprotokoll
    await page.goto(B + "#/aufgabe/iqb-2024-eA-A-ana-1-2");
    await page.waitForSelector(".katex");
    expect(await page.locator(".badge.iqb").count() > 0, `${name}: IQB-Badge sichtbar`);
    await page.click("#p-b-hint"); await page.click("#p-b-hint");
    expect(await page.locator("#p-b-hints .hint").count() === 2, `${name}: gestufte Tipps`);
    await page.fill("#p-b-text", "Nullstellen -1 und 0, Integral ...");
    await page.fill("#p-b-final", "a/6");
    await page.click("#p-b-submit");
    await page.waitForSelector("#p-b-fb .fb");
    expect((await page.textContent("#p-b-fb")).includes("Endergebnis falsch"), `${name}: Auto-Check erkennt falsches Ergebnis`);
    await page.locator("#p-b-fb .rubric input").nth(0).check();
    await page.locator("#p-b-fb .chip", { hasText: "Rechenfehler" }).click();
    await page.click("#p-b-fb #fb-save");
    expect((await page.textContent("#p-b-fb")).includes("Fehlerprotokoll"), `${name}: Fehler gespeichert`);
    await page.screenshot({ path: `${OUT}/${name}-3-aufgabe.png`, fullPage: true });

    // KI-Übung richtig
    await page.goto(B + "#/aufgabe/ki-ana-tangente");
    await page.waitForSelector(".badge.ki");
    await page.fill("#p-a-final", "y = x - 2"); await page.click("#p-a-submit");
    expect((await page.textContent("#p-a-fb")).includes("Endergebnis richtig"), `${name}: KI-Übung Auto-Check richtig`);

    // Stochastik (IQB) richtig
    await page.goto(B + "#/aufgabe/iqb-2024-eA-A-sto-2-1");
    await page.waitForSelector(".katex");
    expect((await page.textContent("h1")).includes("Stochastik 2.1"), `${name}: Titel IQB Stochastik`);
    await page.fill("#p-a-final", "w = 21"); await page.click("#p-a-submit");
    expect((await page.textContent("#p-a-fb")).includes("Endergebnis richtig"), `${name}: Stochastik Auto-Check richtig`);
    // Lineare Algebra: Ebene, 3D-Punkt, Gerade
    await page.goto(B + "#/aufgabe/iqb-2022-eA-A-la-a2-1-2");
    await page.waitForSelector(".katex");
    expect((await page.textContent("h1")).includes("AG/LA (A2) 1.2"), `${name}: Titel IQB AG/LA`);
    await page.fill("#p-a-final", "3x1 + 4x3 = 40"); await page.click("#p-a-submit");
    expect((await page.textContent("#p-a-fb")).includes("Endergebnis richtig"), `${name}: Ebenengleichung (Vielfaches) erkannt`);
    await page.fill("#p-b-final", "R(-2|2|-1)"); await page.click("#p-b-submit");
    expect((await page.textContent("#p-b-fb")).includes("Endergebnis richtig"), `${name}: 3D-Punkt erkannt`);
    await page.goto(B + "#/aufgabe/ki-la-lgs-unendlich");
    await page.waitForSelector(".badge.ki");
    await page.fill("#p-a-final", "(2|0|1) + t(3|-2|-1)"); await page.click("#p-a-submit");
    expect((await page.textContent("#p-a-fb")).includes("Endergebnis richtig"), `${name}: Lösungsmenge als Gerade erkannt`);
    await page.screenshot({ path: `${OUT}/${name}-3b-linalg.png`, fullPage: true });

    // Fehlerprotokoll: Fehler in 1 Tag geplant; Zeit vorstellen -> fällig
    await page.goto(B + "#/wiederholen");
    expect((await page.textContent("main")).includes("Geplant (1)"), `${name}: Wiederholung geplant (nach 1 Tag)`);
    await page.evaluate(() => { const s = JSON.parse(localStorage.abi27); s.errors.forEach(e => e.due = Date.now() - 1000); localStorage.abi27 = JSON.stringify(s); });
    await page.reload(); await page.waitForSelector("text=Fällig (1)");
    await page.click(".list a.row");
    await page.waitForSelector(".note");
    await page.fill("#p-b-final", "a/12"); await page.click("#p-b-submit");
    await page.locator("#p-b-fb .rubric input").evaluateAll(els => els.forEach(e => { e.checked = true; e.dispatchEvent(new Event("change")); }));
    await page.click("#p-b-fb #fb-save");
    const st = await page.evaluate(() => JSON.parse(localStorage.abi27).errors[0]);
    expect(st.stage === 1 && st.due > Date.now(), `${name}: Wiederholung bestanden → Stufe 2 (3-Tage-Termin)`);

    // Simulation kurz, nur Stochastik + Lineare Algebra
    await page.goto(B + "#/simulation");
    await page.uncheck("#sg-a input[value='analysis']");
    await page.screenshot({ path: `${OUT}/${name}-4a-simstart.png`, fullPage: true });
    await page.click("button[data-be='10']");
    await page.waitForSelector("#clock");
    await page.screenshot({ path: `${OUT}/${name}-4-simulation.png` });
    await page.click("#ex-end");
    await page.waitForSelector("text=Auswertung");
    const n = await page.locator(".fb").count();
    for (let i = 0; i < n; i++) await page.locator("#fb-save").nth(i).click();
    await page.waitForSelector("text=Notenpunkte");
    expect(true, `${name}: Simulation ausgewertet (${n} Teilaufgaben)`);
    await page.screenshot({ path: `${OUT}/${name}-5-auswertung.png`, fullPage: true });

    // Teil B: Aufgabe mit Abbildung, Auto-Checks (Tupel, Term mit Parameter, Ebene)
    await page.goto(B + "#/aufgabe/iqb-2024-eA-B-ana-3");
    await page.waitForSelector(".katex");
    expect((await page.textContent("h1")).includes("Teil B · Analysis 3"), `${name}: Titel IQB Teil B`);
    expect(await page.locator("figure img").evaluate(img => img.complete && img.naturalWidth > 0), `${name}: Teil-B-Abbildung geladen`);
    await page.fill("#p-2e-final", "k(e-2)(x+10)"); await page.click("#p-2e-submit");
    expect((await page.textContent("#p-2e-fb")).includes("Endergebnis richtig"), `${name}: Teil B Term mit Parameter erkannt`);
    await page.goto(B + "#/aufgabe/iqb-2024-eA-B-la-a2-1");
    await page.waitForSelector(".katex");
    await page.fill("#p-c-final", "8y + 6z = 24"); await page.click("#p-c-submit");
    expect((await page.textContent("#p-c-fb")).includes("Endergebnis richtig"), `${name}: Teil B Ebene (x/y/z) erkannt`);
    // Simulation Teil B (je eine Aufgabe pro Sachgebiet) und volle Prüfung
    await page.goto(B + "#/simulation");
    await page.click("#sim-b-all");
    await page.waitForSelector("#clock");
    const nB = await page.locator("#exam-form > section.card").count();
    expect(nB === 3 && (await page.textContent(".examtop")).includes("Teil B"), `${name}: Simulation Teil B mit ${nB} Aufgaben`);
    await page.click("#ex-end");
    await page.waitForSelector("text=Auswertung");
    await page.goto(B + "#/simulation/neu");
    await page.click("#sim-full");
    await page.waitForSelector("#clock");
    const parts = await page.locator(".exam-part").allTextContents();
    expect(parts.length === 2 && parts[0].includes("Teil A") && parts[1].includes("Teil B"), `${name}: volle Prüfung mit Teil A und Teil B`);
    await page.screenshot({ path: `${OUT}/${name}-4b-vollpruefung.png` });
    await page.click("#ex-end");
    await page.waitForSelector("text=Auswertung");

    // Fortschritt & Plan
    await page.goto(B + "#/fortschritt");
    await page.waitForSelector("table.plan");
    const weeks = await page.locator("table.plan tr").count() - 1;
    expect(weeks >= 20, `${name}: Lernplan mit ${weeks} Wochen bis 05.05.2027`);
    await page.screenshot({ path: `${OUT}/${name}-6-plan.png`, fullPage: false });
    await page.goto(B + "#/ueben"); await page.waitForSelector("text=Üben nach Thema");
    expect(await page.locator("a[href='#/bpe/17']").count() === 1 && await page.locator("a[href='#/bpe/16']").count() === 1 && await page.locator("a[href='#/bpe/M']").count() === 1, `${name}: Stochastik, Geometrie und Matrizen sind übbar`);
    await page.screenshot({ path: `${OUT}/${name}-7-themen.png`, fullPage: false });
    // Zusatzthemen: Karte in Üben, Aufgabe markiert, Tupel-Check, Einstellungen
    const zusLinks = await page.locator("#zusatz a[href^='#/bpe/']").count();
    expect(zusLinks === 4, `${name}: Zusatz-Karte mit BPE 19–22 (${zusLinks})`);
    await page.locator("#zusatz").screenshot({ path: `${OUT}/${name}-7b-zusatz.png` });
    await page.goto(B + "#/aufgabe/ki-z19-verflechtung");
    await page.waitForSelector(".badge.fit-zus");
    await page.fill("#p-b-final", "130; 200"); await page.click("#p-b-submit");
    expect((await page.textContent("#p-b-fb")).includes("Endergebnis richtig"), `${name}: Zusatz-Aufgabe (Rohstoffbedarf) Auto-Check`);
    await page.goto(B + "#/einstellungen");
    await page.check("[data-zus='21']"); await page.click("#s-zus");
    const zs = await page.evaluate(() => JSON.parse(localStorage.abi27).settings.zusatz);
    expect(zs["19"] && !zs["20"] && zs["21"] && zs["22"], `${name}: Zusatzthemen-Auswahl gespeichert`);
    await page.goto(B + "#/fortschritt"); await page.waitForSelector("table.plan");
    expect((await page.textContent("main")).includes("BPE 21"), `${name}: BPE 21 nach Einschalten im Fortschritt`);
    // horizontales Scrollen?
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(!overflow, `${name}: kein horizontales Scrollen`);
    if (name === "laptop") {
      // Alle Aufgaben öffnen: KaTeX ohne Fehler
      const ids = await page.evaluate(async () => (await import("./data/tasks/index.js")).TASKS.map(t => t.id));
      let bad = [];
      for (const id of ids) {
        await page.goto(B + "#/aufgabe/" + id);
        await page.waitForSelector(".part");
        await page.waitForTimeout(30);
        if (await page.locator(".katex-error").count()) bad.push(id);
      }
      expect(bad.length === 0, `${name}: ${ids.length} Aufgaben ohne KaTeX-Fehler ${bad.join(", ")}`);
    }
    await ctx.close();
  }
  await browser.close(); srv.kill();
  for (const e of errors) console.log("ERR ", e);
  console.log(fail || errors.length ? `\n${fail} Fehler, ${errors.length} Konsolenfehler` : "\nAlle E2E-Prüfungen bestanden");
  process.exit(fail || errors.length ? 1 : 0);
})();
