// WeChatHelperLite by Luna - WeChat anti-revoke, first version.
// Written from scratch against the jinsb script API. Class/selector names below are
// interface facts probed at runtime: nothing is hooked unless the class exists in
// this WeChat build AND answers the selector, and every hit is logged so the
// entry point can be confirmed (or corrected) from the jinsb log on device.

const CANDIDATES = [
  ["MessageRevokeMgr", ["handleRevokeMsg:", "onRevokeMsg:", "processRevokeMsg:",
                        "handleRevokeMessage:", "onRevokeMessage:", "revokeMsg:"]],
  ["CMessageMgr", ["onRevokeMsg:", "handleRevokeMsg:", "processRevokeMsg:",
                   "onRevokeMessage:", "handleRevokeMessage:"]],
];
// Probed and logged only, for the next version (ads / moments). Never hooked here.
const PROBE_ONLY = ["WCAdvertiseDataHelper", "WCAdvertiseStorage", "WCTimelineMgr",
                    "RevokeMessageCellView", "CMessageWrap"];

let enabled = true;
let hooked = 0;

function classExists(name) {
  try { return !!cls(name); } catch (e) { return false; }
}
function answers(name, selector) {
  try { return !!cls(name).instancesRespondToSelector_(selector); } catch (e) { return false; }
}

for (const [name, selectors] of CANDIDATES) {
  if (!classExists(name)) { log("[微信小助手] 类不存在:", name); continue; }
  for (const sel of selectors) {
    if (!answers(name, sel)) continue;
    hook(name, sel, (self, orig, arg) => {
      if (!enabled || !pref("antiRevoke")) return orig();
      log("[微信小助手] 拦下一次撤回, 入口:", name, sel);
      return 0; // do not let WeChat process the revoke; the message stays
    });
    hooked++;
    log("[微信小助手] 已挂载:", name, sel);
  }
}

if (pref("probe")) {
  for (const name of PROBE_ONLY) log("[微信小助手] 探查类", name, classExists(name) ? "存在" : "不存在");
}

onSwitch(on => { enabled = on; log("[微信小助手] 开关:", on ? "开" : "关"); });
log("[微信小助手] 启动, 挂载入口数:", hooked, "设备:", device.model, "iOS", device.system);
if (hooked === 0) log("[微信小助手] 警告: 一个入口都没挂上, 把这段日志截图发 Luna");
