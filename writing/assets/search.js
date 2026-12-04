// Full-text search in the browser. All words must appear; title matches rank first.
const root = document.getElementById("search");
const input = root.querySelector("input"), topic = root.querySelector("[name=topic]"), year = root.querySelector("[name=year]");
const out = document.getElementById("results"), count = document.getElementById("count");
let index = null;
const norm = s => s.normalize("NFC").toLowerCase();

function marked(text, words) {
  const frag = document.createDocumentFragment(), low = norm(text);
  let i = 0;
  while (i < text.length) {
    let at = -1, len = 0;
    for (const w of words) { const p = low.indexOf(w, i); if (p >= 0 && (at < 0 || p < at)) { at = p; len = w.length; } }
    if (at < 0) break;
    frag.append(text.slice(i, at));
    const m = document.createElement("mark"); m.textContent = text.slice(at, at + len); frag.append(m); i = at + len;
  }
  frag.append(text.slice(i));
  return frag;
}

function run() {
  if (!index) return;
  const words = norm(input.value).split(/\s+/).filter(Boolean);
  const url = new URL(location.href);
  for (const [k, v] of [["q", input.value.trim()], ["topic", topic.value], ["year", year.value]]) v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
  history.replaceState(null, "", url);
  out.replaceChildren();
  if (!words.length && !topic.value && !year.value) { count.textContent = root.dataset.hint; return; }
  const hits = [];
  for (const p of index) {
    if (topic.value && !p.k.includes(topic.value)) continue;
    if (year.value && !p.d.startsWith(year.value)) continue;
    let score = 0, ok = true;
    for (const w of words) {
      const inTitle = p.nt.includes(w), inMeta = p.ns.includes(w), at = p.nx.indexOf(w);
      if (!inTitle && !inMeta && at < 0) { ok = false; break; }
      score += (inTitle ? 20 : 0) + (inMeta ? 3 : 0) + (at >= 0 ? 1 : 0) + Math.min(p.nx.split(w).length - 1, 20) / 10;
    }
    if (ok) hits.push([score, p]);
  }
  hits.sort((a, b) => b[0] - a[0] || b[1].d.localeCompare(a[1].d));
  count.textContent = root.dataset.count.replace("%d", hits.length);
  for (const [, p] of hits.slice(0, 100)) {
    const li = document.createElement("li"), time = document.createElement("time"), a = document.createElement("a"), s = document.createElement("p");
    time.textContent = p.d; a.href = p.u; a.append(marked(p.t, words));
    const first = words.map(w => p.nx.indexOf(w)).filter(n => n >= 0).sort((x, y) => x - y)[0] ?? 0;
    const from = Math.max(0, first - 50);
    s.append(from ? "… " : "", marked(p.x.slice(from, from + 170), words), " …");
    li.append(time, a, s); out.append(li);
  }
}

const params = new URLSearchParams(location.search);
input.value = params.get("q") || ""; topic.value = params.get("topic") || ""; year.value = params.get("year") || "";
count.textContent = root.dataset.loading;
fetch(root.dataset.index).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(data => {
  index = data.map(p => ({ ...p, x: p.x.normalize("NFC"), nt: norm(p.t), ns: norm(p.h + " " + p.s), nx: norm(p.x) }));
  run();
}).catch(() => { count.textContent = root.dataset.error; });
let timer;
input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 150); });
topic.addEventListener("change", run); year.addEventListener("change", run);
root.addEventListener("submit", e => { e.preventDefault(); run(); });
