// Newest first by default; one button flips the whole timeline.
const btn = document.getElementById("flip");
btn.addEventListener("click", () => {
  const box = document.getElementById("timeline");
  [...box.children].reverse().forEach(sec => { const ol = sec.querySelector("ol"); [...ol.children].reverse().forEach(li => ol.append(li)); box.append(sec); });
  const old = box.dataset.order !== "old"; box.dataset.order = old ? "old" : "new";
  btn.textContent = old ? btn.dataset.new : btn.dataset.old;
});
