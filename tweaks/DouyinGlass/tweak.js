// DouyinGlass by Luna - liquid-glass tab/nav bars for Douyin, first version.
// Written from scratch against the jinsb script API using only public UIKit
// classes (UITabBar / UINavigationBar / UIVisualEffectView), so it does not
// depend on Douyin's private class names. Every dress/restore is logged.

let enabled = true;
const dressed = []; // {bar, effect, bg, shadow}

function makeEffect(bar) {
  const blur = cls("UIBlurEffect").effectWithStyle_(2); // dark material, Douyin is dark UI
  const effect = cls("UIVisualEffectView").alloc().initWithEffect_(blur);
  effect.setFrame_(bar.bounds());
  effect.setAutoresizingMask_(18); // flexible width + height
  effect.setUserInteractionEnabled_(0);
  const layer = effect.layer();
  layer.setCornerRadius_(Number(pref("radius") || 24));
  layer.setMasksToBounds_(1);
  layer.setBorderWidth_(0.5);
  const tint = Number(pref("tint") || 20) / 100;
  effect.setBackgroundColor_(cls("UIColor").colorWithWhite_alpha_(1, tint * 0.35));
  return effect;
}

function dress(bar, kind) {
  if (dressed.some(d => d.bar === bar)) return;
  const effect = makeEffect(bar);
  bar.insertSubview_atIndex_(effect, 0);
  bar.setBackgroundColor_(cls("UIColor").clearColor());
  bar.setClipsToBounds_(1);
  dressed.push({ bar, effect });
  log("[抖音液态玻璃] 已装上:", kind, "圆角", Number(pref("radius") || 24));
}

function restoreAll() {
  for (const d of dressed) d.effect.removeFromSuperview();
  dressed.length = 0;
  log("[抖音液态玻璃] 已还原");
}

function scan() {
  if (!enabled || !pref("glass")) return;
  const tabs = views("UITabBar");
  const navs = views("UINavigationBar");
  for (const bar of tabs) dress(bar, "标签栏");
  for (const bar of navs) dress(bar, "导航栏");
  log("[抖音液态玻璃] 扫描: 标签栏", tabs.length, "导航栏", navs.length, "已装", dressed.length);
}

scan();
every(2, scan);
onPrefs(() => { restoreAll(); scan(); });
onSwitch(on => { enabled = on; if (on) scan(); else restoreAll(); });
log("[抖音液态玻璃] 启动, 设备:", device.model, "iOS", device.system);
