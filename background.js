const PENDING_VIEW_KEY = "pendingSidebarView";

function getSessionStorage() {
  return browser.storage.session || browser.storage.local;
}

async function notifySidebarToOpenTabs() {
  let targetWindowId = null;
  try {
    const win = await browser.windows.getLastFocused();
    if (win && typeof win.id === "number") {
      targetWindowId = win.id;
    }
  } catch {
    // 忽略窗口查询异常
  }

  const payload = {
    view: "tabs",
    windowId: targetWindowId,
    ts: Date.now()
  };

  try {
    await getSessionStorage().set({ [PENDING_VIEW_KEY]: payload });
  } catch {
    // 忽略存储异常
  }

  browser.runtime
    .sendMessage({
      type: "switch-sidebar-view",
      view: "tabs",
      windowId: targetWindowId
    })
    .catch(() => {
      // 侧边栏尚未加载完成时，启动后会读取 pendingSidebarView
    });
}

browser.action.onClicked.addListener(() => {
  browser.sidebarAction.toggle();
  getSessionStorage().remove(PENDING_VIEW_KEY).catch(() => {});
});

browser.commands.onCommand.addListener((command) => {
  if (command !== "open-tab-switcher") return;

  // 必须在同步用户手势内调用 sidebarAction.open()
  browser.sidebarAction.open();
  notifySidebarToOpenTabs();
});
