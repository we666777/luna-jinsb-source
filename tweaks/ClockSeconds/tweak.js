// ClockSeconds by Luna - status bar clock with seconds, one line, no settings.
// Written from scratch against the jinsb script API (cls / views / hook / every / onSwitch).
// How it works: watch the status bar's string views; when the system writes a plain
// HH:mm clock into one, remember that text and write HH:mm:ss instead, refreshed
// five times a second so the second hand never lags. Switching the tweak off puts
// the system's own text back.

const VIEW = "STUIStatusBarStringView";
const PLAIN_CLOCK = /^\s*(上午|下午|AM|PM)?\s*\d{1,2}[:.]\d{2}\s*(上午|下午|AM|PM)?\s*$/i;
const WITH_SECONDS = /^\s*(上午|下午|AM|PM)?\s*\d{1,2}:\d{2}:\d{2}\s*(上午|下午|AM|PM)?\s*$/i;

const tracked = cls("NSHashTable").weakObjectsHashTable();
let enabled = true;
let writing = false;      // true while we set the text ourselves, so our hooks pass it through
let systemText = "";      // last plain clock text the system wrote, for restoring on switch-off
let shownSecond = -1;

const pad = n => (n < 10 ? "0" : "") + n;

function clockText(now) {
  const marker = systemText.match(/上午|下午|AM|PM/i);
  let h = now.getHours();
  if (marker) { h = h % 12; if (h === 0) h = 12; }
  const body = pad(h) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
  if (!marker) return body;
  // Keep the marker on the side the system put it.
  return systemText.trim().startsWith(marker[0]) ? marker[0] + " " + body : body + " " + marker[0];
}

function write(view, text) {
  writing = true;
  try { view.setText_(text); } finally { writing = false; }
}

function dress(view) {
  // One line, and let the font shrink a little instead of clipping the seconds.
  view.setNumberOfLines_(1);
  view.setAdjustsFontSizeToFitWidth_(1);
  view.setMinimumScaleFactor_(0.65);
  tracked.addObject_(view);
}

function refresh(force) {
  if (!enabled) return;
  const now = new Date();
  if (!force && now.getSeconds() === shownSecond) return;
  shownSecond = now.getSeconds();
  const text = clockText(now);
  for (const view of tracked.allObjects()) {
    if (view.window() || view.superview()) write(view, text);
  }
}

function adopt(view, plainText) {
  systemText = plainText;
  dress(view);
  refresh(true);
}

function scan() {
  for (const view of views(VIEW)) {
    const text = view.text();
    if (typeof text === "string" && PLAIN_CLOCK.test(text)) adopt(view, text);
  }
}

hook(VIEW, "setText:", (self, orig, text) => {
  if (writing || !enabled || typeof text !== "string") return orig();
  if (WITH_SECONDS.test(text)) return orig();
  if (PLAIN_CLOCK.test(text)) { adopt(self, text); return; }
  orig();
});

hook(VIEW, "setAttributedText:", (self, orig, text) => {
  if (writing || !enabled || !text) return orig();
  const plain = text.string();
  if (typeof plain === "string" && PLAIN_CLOCK.test(plain) && !WITH_SECONDS.test(plain)) {
    adopt(self, plain);
    return;
  }
  orig();
});

hook(VIEW, "didMoveToWindow", (self, orig) => {
  orig();
  if (!enabled || !self.window()) return;
  const text = self.text();
  if (typeof text === "string" && PLAIN_CLOCK.test(text)) adopt(self, text);
  else if (tracked.containsObject_(self)) refresh(true);
});

scan();
refresh(true);
every(0.2, () => refresh(false));

onSwitch(on => {
  enabled = on;
  if (on) { scan(); refresh(true); return; }
  for (const view of tracked.allObjects()) {
    view.setAdjustsFontSizeToFitWidth_(0);
    if (systemText) write(view, systemText);
  }
  tracked.removeAllObjects();
  shownSecond = -1;
});

log("ClockSeconds on", device.model, "iOS", device.system);
