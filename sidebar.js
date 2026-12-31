const COLLECTION_COLORS = [
  "#0060df", // 经典蓝
  "#7542e5", // 鸢尾紫
  "#ff6b35", // 珊瑚橙
  "#10b981", // 翡翠绿
  "#f59e0b", // 琥珀金
  "#ec4899"  // 玫瑰粉
];

const PENDING_VIEW_KEY = "pendingSidebarView";
const SVG_NS = "http://www.w3.org/2000/svg";

// 线性 SVG 图标路径定义（纯 DOM 构建，符合扩展 CSP 与安全规范）
const ICON_DEFS = {
  folder: [
    ["path", { d: "M3 7.5A2.5 2.5 0 0 1 5.5 5h3.3a2 2 0 0 1 1.48.66l1.14 1.26a1.5 1.5 0 0 0 1.11.49H18.5A2.5 2.5 0 0 1 21 9.91v7.59A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-10Z" }]
  ],
  globe: [
    ["circle", { cx: "12", cy: "12", r: "9" }],
    ["path", { d: "M3.6 9h16.8M3.6 15h16.8" }],
    ["path", { d: "M12 3a14.5 14.5 0 0 1 0 18M12 3a14.5 14.5 0 0 0 0 18" }]
  ],
  chevronRight: [
    ["path", { d: "m9 6 6 6-6 6" }]
  ],
  copy: [
    ["rect", { x: "9", y: "9", width: "11", height: "11", rx: "2" }],
    ["path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" }]
  ],
  check: [
    ["path", { d: "M20 6 9 17l-5-5" }]
  ],
  trash: [
    ["path", { d: "M4 7h16M10 11v6M14 11v6" }],
    ["path", { d: "M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" }],
    ["path", { d: "M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" }]
  ],
  edit: [
    ["path", { d: "M12 20h9" }],
    ["path", { d: "M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" }]
  ],
  bookmarkPlus: [
    ["path", { d: "M19 21l-7-4.5L5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z" }],
    ["path", { d: "M12 8v6M9 11h6" }]
  ],
  close: [
    ["path", { d: "M18 6 6 18M6 6l12 12" }]
  ],
  pin: [
    ["path", { d: "M12 17v5" }],
    ["path", { d: "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1Z" }]
  ],
  volume: [
    ["path", { d: "M11 5 6 9H2v6h4l5 4V5Z" }],
    ["path", { d: "M15.54 8.46a5 5 0 0 1 0 7.07" }],
    ["path", { d: "M19.07 4.93a10 10 0 0 1 0 14.14" }]
  ],
  volumeOff: [
    ["path", { d: "M11 5 6 9H2v6h4l5 4V5Z" }],
    ["path", { d: "m22 9-6 6M16 9l6 6" }]
  ],
  search: [
    ["circle", { cx: "11", cy: "11", r: "7.5" }],
    ["path", { d: "m20 20-3.8-3.8" }]
  ],
  tabs: [
    ["rect", { x: "3", y: "4", width: "18", height: "16", rx: "2.5" }],
    ["path", { d: "M3 9.5h18" }],
    ["path", { d: "M9 4v5.5" }]
  ]
};

// 状态
let activeMode = "collections"; // "collections" | "tabs"
let collections = [];
let currentCollectionId = null;
let selectedColorIndex = 0;
let editingCollectionId = null;
let isRenamingDetail = false;

let currentWindowId = null;
let openTabs = [];
let filteredTabs = [];
let selectedTabId = null;
let hasInitializedTabSelection = false;
let tabsRefreshTimer = null;

// DOM 引用
const navCollectionsBtn = document.getElementById("nav-collections-btn");
const navTabsBtn = document.getElementById("nav-tabs-btn");
const collectionsCountBadge = document.getElementById("collections-count-badge");
const tabsCountBadge = document.getElementById("tabs-count-badge");

const listToolbar = document.getElementById("list-toolbar");
const detailToolbar = document.getElementById("detail-toolbar");
const tabsToolbar = document.getElementById("tabs-toolbar");

const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const tabsView = document.getElementById("tabs-view");

const newForm = document.getElementById("new-collection-form");
const nameInput = document.getElementById("collection-name-input");
const newColorBtn = document.getElementById("new-color-btn");
const importCollectionsBtn = document.getElementById("import-collections-btn");
const exportCollectionsBtn = document.getElementById("export-collections-btn");
const importFileInput = document.getElementById("import-file-input");
const toastBanner = document.getElementById("toast-banner");
const collectionsContainer = document.getElementById("collections-container");

let toastTimer = null;
let uniqueIdSeq = 0;

const currentTitle = document.getElementById("current-collection-title");
const detailColorDot = document.getElementById("detail-color-dot");
const detailRenameInput = document.getElementById("detail-rename-input");
const detailRenameBtn = document.getElementById("detail-rename-btn");
const itemsCountBadge = document.getElementById("items-count-badge");
const itemsContainer = document.getElementById("items-container");
const backBtn = document.getElementById("back-btn");
const addCurrentTabBtn = document.getElementById("add-current-tab-btn");

const tabSearchInput = document.getElementById("tab-search-input");
const clearSearchBtn = document.getElementById("clear-search-btn");
const tabsContainer = document.getElementById("tabs-container");

function getSessionStorage() {
  return browser.storage.session || browser.storage.local;
}

function createSvgIcon(name, extraClass = "svg-icon", titleText = "") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  if (titleText) {
    const titleEl = document.createElementNS(SVG_NS, "title");
    titleEl.textContent = titleText;
    svg.appendChild(titleEl);
  } else {
    svg.setAttribute("aria-hidden", "true");
  }
  if (extraClass) {
    svg.setAttribute("class", extraClass);
  }

  const shapes = ICON_DEFS[name] || [];
  shapes.forEach(([tag, attrs]) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    svg.appendChild(el);
  });
  return svg;
}

function getCollectionColor(col, fallbackIndex = 0) {
  if (col && col.color) return col.color;
  return COLLECTION_COLORS[fallbackIndex % COLLECTION_COLORS.length];
}

function updateSelectedColorDot() {
  const color = COLLECTION_COLORS[selectedColorIndex];
  newColorBtn.style.setProperty("--selected-color", color);
}

function isLoadableFavicon(url) {
  return (
    typeof url === "string" &&
    (url.startsWith("https://") ||
      url.startsWith("http://") ||
      url.startsWith("data:image/"))
  );
}

function formatDomain(rawUrl) {
  if (!rawUrl) return "";
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.hostname.replace(/^www\./i, "");
    }
    return parsed.hostname || rawUrl;
  } catch {
    return rawUrl;
  }
}

function formatTabSubtitle(rawUrl) {
  if (!rawUrl) return "";
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      const host = parsed.hostname.replace(/^www\./i, "");
      const path =
        parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : "";
      return `${host}${path}`;
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function playViewTransition(viewEl, animClass) {
  viewEl.classList.remove("view-enter-right", "view-enter-left");
  void viewEl.offsetWidth;
  viewEl.classList.add(animClass);
  viewEl.addEventListener(
    "animationend",
    () => viewEl.classList.remove(animClass),
    { once: true }
  );
}

function createEmptyState(iconName, titleText, descText) {
  const wrap = document.createElement("div");
  wrap.className = "empty-state";

  const iconBox = document.createElement("div");
  iconBox.className = "empty-icon";
  iconBox.appendChild(createSvgIcon(iconName));

  const title = document.createElement("div");
  title.className = "empty-title";
  title.textContent = titleText;

  const desc = document.createElement("div");
  desc.className = "empty-desc";
  desc.textContent = descText;

  wrap.append(iconBox, title, desc);
  return wrap;
}

// 统一同步顶部切换按钮、工具栏与主视图显隐
function syncVisibleView() {
  const isTabs = activeMode === "tabs";
  const isDetail = !isTabs && currentCollectionId !== null;
  const isList = !isTabs && currentCollectionId === null;

  navCollectionsBtn.classList.toggle("is-active", !isTabs);
  navCollectionsBtn.setAttribute("aria-selected", !isTabs ? "true" : "false");
  navTabsBtn.classList.toggle("is-active", isTabs);
  navTabsBtn.setAttribute("aria-selected", isTabs ? "true" : "false");

  listToolbar.classList.toggle("hidden", !isList);
  listView.classList.toggle("hidden", !isList);

  detailToolbar.classList.toggle("hidden", !isDetail);
  detailView.classList.toggle("hidden", !isDetail);

  tabsToolbar.classList.toggle("hidden", !isTabs);
  tabsView.classList.toggle("hidden", !isTabs);
}

function switchMode(mode, { focusSearch = false, animate = true } = {}) {
  const prevMode = activeMode;
  editingCollectionId = null;
  resetDetailRenameUi();
  activeMode = mode;
  syncVisibleView();

  if (mode === "tabs") {
    loadOpenTabs({ scrollSelected: true });
    if (animate && prevMode !== "tabs") {
      playViewTransition(tabsView, "view-enter-right");
    }
    if (focusSearch) {
      requestAnimationFrame(() => {
        tabSearchInput.focus();
        tabSearchInput.select();
      });
    }
  } else {
    if (currentCollectionId) {
      renderItems();
      if (animate && prevMode !== "collections") {
        playViewTransition(detailView, "view-enter-left");
      }
    } else {
      renderCollections();
      if (animate && prevMode !== "collections") {
        playViewTransition(listView, "view-enter-left");
      }
    }
  }
}

// ========================
// 集锦功能
// ========================

async function loadCollectionsData() {
  const data = await browser.storage.local.get("collections");
  collections = data.collections || [];

  if (
    currentCollectionId &&
    !collections.some((c) => c.id === currentCollectionId)
  ) {
    currentCollectionId = null;
  }

  updateCollectionsCountBadge();
  syncVisibleView();

  if (activeMode === "collections") {
    if (currentCollectionId) {
      renderItems();
    } else {
      renderCollections();
    }
  }
}

async function saveCollectionsData() {
  await browser.storage.local.set({ collections });
}

async function renameCollection(id, rawName) {
  const trimmed = typeof rawName === "string" ? rawName.trim() : "";
  if (!trimmed) return false;

  const col = collections.find((c) => c.id === id);
  if (!col || col.name === trimmed) return false;

  col.name = trimmed;
  await saveCollectionsData();
  return true;
}

function resetDetailRenameUi() {
  isRenamingDetail = false;
  detailRenameInput.classList.add("hidden");
  currentTitle.classList.remove("hidden");
  detailRenameBtn.classList.remove("hidden");
  itemsCountBadge.classList.remove("hidden");
}

function startDetailRename() {
  const col = collections.find((c) => c.id === currentCollectionId);
  if (!col || isRenamingDetail) return;

  isRenamingDetail = true;
  detailRenameInput.value = col.name;
  currentTitle.classList.add("hidden");
  detailRenameBtn.classList.add("hidden");
  itemsCountBadge.classList.add("hidden");
  detailRenameInput.classList.remove("hidden");

  requestAnimationFrame(() => {
    detailRenameInput.focus();
    detailRenameInput.select();
  });
}

async function finishDetailRename(shouldSave) {
  if (!isRenamingDetail) return;
  const targetId = currentCollectionId;
  const nextName = detailRenameInput.value;
  resetDetailRenameUi();

  if (shouldSave && targetId) {
    const changed = await renameCollection(targetId, nextName);
    if (changed) {
      renderItems();
    }
  }
}

function updateCollectionsCountBadge() {
  if (collections.length > 0) {
    collectionsCountBadge.textContent = `${collections.length}`;
    collectionsCountBadge.classList.remove("hidden");
  } else {
    collectionsCountBadge.classList.add("hidden");
  }

  if (exportCollectionsBtn) {
    const isEmpty = collections.length === 0;
    exportCollectionsBtn.disabled = isEmpty;
    exportCollectionsBtn.title = isEmpty
      ? "暂无可导出的合集"
      : "将所有合集导出为 JSON 备份文件";
  }
}

function showToast(message, type = "info", duration = 3000) {
  if (!toastBanner) return;
  if (toastTimer !== null) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }

  toastBanner.textContent = message;
  toastBanner.classList.remove("hidden", "is-success", "is-error");
  if (type === "success") {
    toastBanner.classList.add("is-success");
  } else if (type === "error") {
    toastBanner.classList.add("is-error");
  }

  toastTimer = setTimeout(() => {
    toastBanner.classList.add("hidden");
    toastTimer = null;
  }, duration);
}

function generateUniqueId(usedIds) {
  let candidate;
  do {
    uniqueIdSeq += 1;
    candidate = `${Date.now()}-${uniqueIdSeq}`;
  } while (usedIds.has(candidate));
  usedIds.add(candidate);
  return candidate;
}

function isValidHexColor(value) {
  return (
    typeof value === "string" &&
    /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(
      value.trim()
    )
  );
}

function isSafeItemUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return !["javascript:", "vbscript:", "data:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function formatBackupFilename() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `collections-backup-${y}-${m}-${d}.json`;
}

function exportCollections() {
  if (collections.length === 0) {
    showToast("暂无可导出的合集", "info");
    return;
  }

  const payload = {
    app: "firefox-collections",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    collections
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = formatBackupFilename();
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  const totalItems = collections.reduce(
    (sum, col) => sum + (Array.isArray(col.items) ? col.items.length : 0),
    0
  );
  showToast(
    `已导出 ${collections.length} 个合集（共 ${totalItems} 个网页）`,
    "success"
  );
}

function normalizeImportedCollections(raw) {
  const rawList = Array.isArray(raw)
    ? raw
    : raw && Array.isArray(raw.collections)
      ? raw.collections
      : null;

  if (!rawList) return null;

  const usedColIds = new Set(collections.map((c) => String(c.id)));
  const usedItemIds = new Set();
  collections.forEach((c) => {
    (Array.isArray(c.items) ? c.items : []).forEach((item) => {
      usedItemIds.add(String(item.id));
    });
  });

  const normalized = [];
  rawList.forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const name = typeof entry.name === "string" ? entry.name.trim() : "";
    if (!name) return;

    const rawId =
      entry.id !== undefined && entry.id !== null ? String(entry.id).trim() : "";
    const id =
      rawId && !usedColIds.has(rawId)
        ? (usedColIds.add(rawId), rawId)
        : generateUniqueId(usedColIds);

    const color = isValidHexColor(entry.color)
      ? entry.color.trim()
      : COLLECTION_COLORS[index % COLLECTION_COLORS.length];

    const rawItems = Array.isArray(entry.items) ? entry.items : [];
    const items = [];
    const seenUrls = new Set();

    rawItems.forEach((item) => {
      if (!item || typeof item !== "object") return;
      if (!isSafeItemUrl(item.url)) return;
      const itemUrl = item.url.trim();
      if (seenUrls.has(itemUrl)) return;
      seenUrls.add(itemUrl);

      const rawItemId =
        item.id !== undefined && item.id !== null
          ? String(item.id).trim()
          : "";
      const itemId =
        rawItemId && !usedItemIds.has(rawItemId)
          ? (usedItemIds.add(rawItemId), rawItemId)
          : generateUniqueId(usedItemIds);

      const title =
        typeof item.title === "string" && item.title.trim()
          ? item.title.trim()
          : itemUrl;

      items.push({
        id: itemId,
        title,
        url: itemUrl,
        favIconUrl: isLoadableFavicon(item.favIconUrl) ? item.favIconUrl : ""
      });
    });

    normalized.push({ id, name, color, items });
  });

  return normalized;
}

async function importCollectionsFromFile(file) {
  if (!file) return;

  let text;
  try {
    text = await file.text();
  } catch {
    showToast("导入失败：无法读取文件", "error");
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    showToast("导入失败：不是有效的 JSON 文件", "error");
    return;
  }

  const imported = normalizeImportedCollections(parsed);
  if (!imported || imported.length === 0) {
    showToast("导入失败：未找到有效的合集数据", "error");
    return;
  }

  const existingByName = new Map(collections.map((c) => [c.name, c]));
  let addedCollections = 0;
  let mergedCollections = 0;
  let addedItems = 0;
  let skippedItems = 0;

  imported.forEach((incoming) => {
    const existing = existingByName.get(incoming.name);
    if (existing) {
      if (!Array.isArray(existing.items)) {
        existing.items = [];
      }
      const existingUrls = new Set(existing.items.map((item) => item.url));
      let addedToExisting = 0;

      incoming.items.forEach((item) => {
        if (existingUrls.has(item.url)) {
          skippedItems += 1;
          return;
        }
        existingUrls.add(item.url);
        existing.items.push(item);
        addedItems += 1;
        addedToExisting += 1;
      });

      if (addedToExisting > 0) {
        mergedCollections += 1;
      }
    } else {
      collections.push(incoming);
      existingByName.set(incoming.name, incoming);
      addedCollections += 1;
      addedItems += incoming.items.length;
    }
  });

  if (addedCollections > 0 || mergedCollections > 0) {
    await saveCollectionsData();
    renderCollections();
  }

  if (addedCollections > 0 && mergedCollections > 0) {
    showToast(
      `新增 ${addedCollections} 个合集，合并 ${mergedCollections} 个，共导入 ${addedItems} 个网页`,
      "success"
    );
  } else if (addedCollections > 0) {
    showToast(
      `已导入 ${addedCollections} 个合集（共 ${addedItems} 个网页）`,
      "success"
    );
  } else if (mergedCollections > 0) {
    const skipText = skippedItems > 0 ? `，跳过 ${skippedItems} 个重复` : "";
    showToast(
      `已合并 ${mergedCollections} 个合集，新增 ${addedItems} 个网页${skipText}`,
      "success"
    );
  } else if (skippedItems > 0) {
    showToast(`未发现新内容（已跳过 ${skippedItems} 个重复网页）`, "info");
  } else {
    showToast("未发现新内容（合集已存在）", "info");
  }
}

function renderCollections() {
  collectionsContainer.textContent = "";
  updateCollectionsCountBadge();

  if (collections.length === 0) {
    collectionsContainer.appendChild(
      createEmptyState(
        "folder",
        "还没有任何合集",
        "在上方输入名称创建一个合集，可点击左侧圆点挑选主题色"
      )
    );
    return;
  }

  collections.forEach((col, index) => {
    const colColor = getCollectionColor(col, index);
    const isEditing = editingCollectionId === col.id;

    const card = document.createElement("div");
    card.className = isEditing
      ? "card collection-card is-editing"
      : "card collection-card";
    card.style.setProperty("--col-color", colColor);
    if (!isEditing) {
      card.addEventListener("click", () => openCollection(col.id));
    }

    const iconBadge = document.createElement("button");
    iconBadge.type = "button";
    iconBadge.className = "collection-icon-badge";
    iconBadge.title = "点击切换合集颜色";
    iconBadge.appendChild(createSvgIcon("folder"));
    iconBadge.addEventListener("click", async (e) => {
      e.stopPropagation();
      const curIdx = COLLECTION_COLORS.indexOf(colColor);
      const nextColor =
        COLLECTION_COLORS[(curIdx + 1) % COLLECTION_COLORS.length];
      col.color = nextColor;
      await saveCollectionsData();
      renderCollections();
    });

    const info = document.createElement("div");
    info.className = "card-info";

    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = `${col.items.length} 个网页`;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    if (isEditing) {
      const renameInput = document.createElement("input");
      renameInput.type = "text";
      renameInput.className = "rename-input";
      renameInput.value = col.name;
      renameInput.autocomplete = "off";
      renameInput.setAttribute("aria-label", "重命名合集");

      let finished = false;
      const finishEdit = async (shouldSave) => {
        if (finished) return;
        finished = true;
        const nextName = renameInput.value;
        editingCollectionId = null;
        if (shouldSave) {
          await renameCollection(col.id, nextName);
        }
        renderCollections();
      };

      renameInput.addEventListener("click", (e) => e.stopPropagation());
      renameInput.addEventListener("keydown", (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === "Enter") {
          e.preventDefault();
          finishEdit(true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          finishEdit(false);
        }
      });
      renameInput.addEventListener("blur", () => {
        finishEdit(true);
      });

      info.append(renameInput, sub);

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "action-btn confirm";
      confirmBtn.title = "保存名称";
      confirmBtn.setAttribute("aria-label", "保存名称");
      confirmBtn.appendChild(createSvgIcon("check"));
      confirmBtn.addEventListener("mousedown", (e) => e.preventDefault());
      confirmBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        finishEdit(true);
      });

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "action-btn";
      cancelBtn.title = "取消重命名";
      cancelBtn.setAttribute("aria-label", "取消重命名");
      cancelBtn.appendChild(createSvgIcon("close"));
      cancelBtn.addEventListener("mousedown", (e) => e.preventDefault());
      cancelBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        finishEdit(false);
      });

      actions.append(confirmBtn, cancelBtn);
      card.append(iconBadge, info, actions);
      collectionsContainer.appendChild(card);

      requestAnimationFrame(() => {
        renameInput.focus();
        renameInput.select();
      });
      return;
    }

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = col.name;

    info.append(title, sub);

    const preview = document.createElement("div");
    preview.className = "collection-preview";

    const previewFavicons = [];
    for (const item of col.items) {
      if (
        isLoadableFavicon(item.favIconUrl) &&
        !previewFavicons.includes(item.favIconUrl)
      ) {
        previewFavicons.push(item.favIconUrl);
      }
      if (previewFavicons.length >= 3) break;
    }

    if (previewFavicons.length > 0) {
      const stack = document.createElement("div");
      stack.className = "favicon-stack";
      previewFavicons.forEach((src) => {
        const ring = document.createElement("span");
        ring.className = "mini-favicon-ring";
        const img = document.createElement("img");
        img.src = src;
        img.alt = "";
        img.addEventListener("error", () => ring.remove());
        ring.appendChild(img);
        stack.appendChild(ring);
      });
      preview.appendChild(stack);
    }
    preview.appendChild(createSvgIcon("chevronRight", "chevron-icon"));

    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "action-btn";
    renameBtn.title = "重命名合集";
    renameBtn.setAttribute("aria-label", "重命名合集");
    renameBtn.appendChild(createSvgIcon("edit"));
    renameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      editingCollectionId = col.id;
      renderCollections();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-btn danger";
    delBtn.title = "删除合集";
    delBtn.setAttribute("aria-label", "删除合集");
    delBtn.appendChild(createSvgIcon("trash"));
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      collections = collections.filter((c) => c.id !== col.id);
      await saveCollectionsData();
      renderCollections();
    });

    actions.append(renameBtn, delBtn);
    card.append(iconBadge, info, preview, actions);
    collectionsContainer.appendChild(card);
  });
}

function openCollection(id) {
  editingCollectionId = null;
  resetDetailRenameUi();
  currentCollectionId = id;
  activeMode = "collections";
  syncVisibleView();
  renderItems();
  playViewTransition(detailView, "view-enter-right");
}

function renderItems() {
  const colIndex = collections.findIndex((c) => c.id === currentCollectionId);
  const col = collections[colIndex];
  if (!col) return;

  const colColor = getCollectionColor(col, colIndex);
  currentTitle.textContent = col.name;
  detailColorDot.style.background = colColor;
  detailColorDot.style.setProperty("--detail-color", colColor);
  itemsCountBadge.textContent = `${col.items.length}`;
  itemsContainer.textContent = "";

  if (col.items.length === 0) {
    itemsContainer.appendChild(
      createEmptyState(
        "bookmarkPlus",
        "当前合集还是空的",
        "浏览网页时点击上方按钮，即可将当前标签页收入集锦"
      )
    );
    return;
  }

  col.items.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card item-card";
    card.title = `${item.title || "无标题网页"}\n${item.url}`;
    card.addEventListener("click", () => {
      browser.tabs.create({ url: item.url });
    });

    const favBox = document.createElement("div");
    favBox.className = "favicon-box";

    if (isLoadableFavicon(item.favIconUrl)) {
      const img = document.createElement("img");
      img.className = "favicon-img";
      img.src = item.favIconUrl;
      img.alt = "";
      img.addEventListener("error", () => {
        favBox.textContent = "";
        favBox.appendChild(createSvgIcon("globe", "favicon-fallback"));
      });
      favBox.appendChild(img);
    } else {
      favBox.appendChild(createSvgIcon("globe", "favicon-fallback"));
    }

    const info = document.createElement("div");
    info.className = "card-info";

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = item.title || item.url;

    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = formatDomain(item.url);

    info.append(title, sub);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "action-btn";
    copyBtn.title = "复制网页链接";
    copyBtn.setAttribute("aria-label", "复制网页链接");
    copyBtn.appendChild(createSvgIcon("copy"));
    copyBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(item.url);
        copyBtn.textContent = "";
        copyBtn.appendChild(createSvgIcon("check"));
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "";
          copyBtn.appendChild(createSvgIcon("copy"));
          copyBtn.classList.remove("copied");
        }, 1200);
      } catch {
        // 忽略剪贴板权限异常
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-btn danger";
    delBtn.title = "移除网页";
    delBtn.setAttribute("aria-label", "移除网页");
    delBtn.appendChild(createSvgIcon("trash"));
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      col.items = col.items.filter((i) => i.id !== item.id);
      await saveCollectionsData();
      renderItems();
    });

    actions.append(copyBtn, delBtn);
    card.append(favBox, info, actions);
    itemsContainer.appendChild(card);
  });
}

// ========================
// 所有标签页管理功能
// ========================

function getOrderedWindowIds(tabs) {
  const windowIds = [];
  const seen = new Set();

  if (
    currentWindowId !== null &&
    tabs.some((tab) => tab.windowId === currentWindowId)
  ) {
    windowIds.push(currentWindowId);
    seen.add(currentWindowId);
  }

  tabs.forEach((tab) => {
    if (!seen.has(tab.windowId)) {
      seen.add(tab.windowId);
      windowIds.push(tab.windowId);
    }
  });

  return windowIds;
}

function applyTabFilter() {
  const rawQuery = tabSearchInput.value.trim().toLowerCase();
  clearSearchBtn.classList.toggle("hidden", tabSearchInput.value.length === 0);

  if (!rawQuery) {
    filteredTabs = [...openTabs];
  } else {
    const keywords = rawQuery.split(/\s+/).filter(Boolean);
    filteredTabs = openTabs.filter((tab) => {
      const haystack = `${tab.title || ""} ${tab.url || ""}`.toLowerCase();
      return keywords.every((kw) => haystack.includes(kw));
    });
  }

  if (filteredTabs.length === 0) {
    selectedTabId = null;
    return;
  }

  const stillExists = filteredTabs.some((tab) => tab.id === selectedTabId);
  if (!stillExists) {
    if (!hasInitializedTabSelection) {
      const activeTab =
        filteredTabs.find(
          (tab) => tab.windowId === currentWindowId && tab.active
        ) || filteredTabs.find((tab) => tab.active);
      selectedTabId = activeTab ? activeTab.id : filteredTabs[0].id;
    } else {
      selectedTabId = filteredTabs[0].id;
    }
  }
  hasInitializedTabSelection = true;
}

function updateTabsCountBadge() {
  tabsCountBadge.textContent = `${openTabs.length}`;
}

function createOpenTabCard(tab) {
  const isSelected = tab.id === selectedTabId;
  const isActiveInWindow = Boolean(tab.active);

  const card = document.createElement("div");
  card.className = "card item-card tab-card";
  card.dataset.tabId = String(tab.id);
  card.setAttribute("role", "option");
  card.setAttribute("aria-selected", isSelected ? "true" : "false");
  card.title = `${tab.title || "无标题标签页"}\n${tab.url || ""}`;

  if (isSelected) {
    card.classList.add("is-selected");
  }
  if (isActiveInWindow) {
    card.classList.add("is-active-tab");
  }

  card.addEventListener("click", () => {
    switchToTab(tab);
  });

  card.addEventListener("mousedown", (e) => {
    if (e.button === 1) {
      e.preventDefault();
    }
  });
  card.addEventListener("auxclick", (e) => {
    if (e.button === 1) {
      e.preventDefault();
      closeOpenTab(tab);
    }
  });

  const favBox = document.createElement("div");
  favBox.className = "favicon-box";

  if (isLoadableFavicon(tab.favIconUrl)) {
    const img = document.createElement("img");
    img.className = "favicon-img";
    img.src = tab.favIconUrl;
    img.alt = "";
    img.addEventListener("error", () => {
      favBox.textContent = "";
      favBox.appendChild(createSvgIcon("globe", "favicon-fallback"));
    });
    favBox.appendChild(img);
  } else {
    favBox.appendChild(createSvgIcon("globe", "favicon-fallback"));
  }

  const info = document.createElement("div");
  info.className = "card-info";

  const titleRow = document.createElement("div");
  titleRow.className = "tab-title-row";

  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = tab.title || tab.url || "无标题标签页";
  titleRow.appendChild(title);

  const badges = document.createElement("div");
  badges.className = "tab-badges";

  if (tab.pinned) {
    badges.appendChild(createSvgIcon("pin", "status-icon", "已固定标签页"));
  }

  if (tab.mutedInfo && tab.mutedInfo.muted) {
    badges.appendChild(createSvgIcon("volumeOff", "status-icon", "已静音"));
  } else if (tab.audible) {
    badges.appendChild(
      createSvgIcon("volume", "status-icon audible", "正在播放声音")
    );
  }

  if (tab.incognito) {
    const privBadge = document.createElement("span");
    privBadge.className = "status-pill private";
    privBadge.textContent = "隐私";
    badges.appendChild(privBadge);
  }

  if (isActiveInWindow) {
    const activeBadge = document.createElement("span");
    activeBadge.className = "status-pill active";
    activeBadge.textContent = "当前";
    badges.appendChild(activeBadge);
  }

  if (badges.childElementCount > 0) {
    titleRow.appendChild(badges);
  }

  const sub = document.createElement("div");
  sub.className = "card-sub";
  sub.textContent = formatTabSubtitle(tab.url);

  info.append(titleRow, sub);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "close-tab-btn";
  closeBtn.title = "关闭标签页";
  closeBtn.setAttribute("aria-label", `关闭 ${tab.title || "标签页"}`);
  closeBtn.appendChild(createSvgIcon("close"));
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeOpenTab(tab);
  });

  card.append(favBox, info, closeBtn);
  return card;
}

function renderOpenTabs({ scrollSelected = false } = {}) {
  applyTabFilter();
  updateTabsCountBadge();
  tabsContainer.textContent = "";

  if (openTabs.length === 0) {
    tabsContainer.appendChild(
      createEmptyState(
        "tabs",
        "当前没有打开的标签页",
        "打开任意网页后，这里会实时显示全部标签页"
      )
    );
    return;
  }

  if (filteredTabs.length === 0) {
    tabsContainer.appendChild(
      createEmptyState(
        "search",
        "没有找到匹配的标签页",
        "试试更换关键词，或按 Esc 清空当前搜索"
      )
    );
    return;
  }

  const allWindowIds = getOrderedWindowIds(openTabs);
  const visibleWindowIds = getOrderedWindowIds(filteredTabs);
  const showWindowHeaders = allWindowIds.length > 1;

  if (!showWindowHeaders) {
    filteredTabs.forEach((tab) => {
      tabsContainer.appendChild(createOpenTabCard(tab));
    });
  } else {
    visibleWindowIds.forEach((winId) => {
      const groupTabs = filteredTabs.filter((tab) => tab.windowId === winId);
      if (groupTabs.length === 0) return;

      const winNumber = allWindowIds.indexOf(winId) + 1;
      const group = document.createElement("section");
      group.className = "window-group";

      const header = document.createElement("div");
      header.className = "window-header";

      const headerTitle = document.createElement("div");
      headerTitle.className = "window-header-title";

      const dot = document.createElement("span");
      dot.className =
        winId === currentWindowId ? "window-dot current" : "window-dot";

      const label = document.createElement("span");
      const isPrivateWin = groupTabs.some((t) => t.incognito);
      if (winId === currentWindowId) {
        label.textContent = isPrivateWin ? "当前隐私窗口" : "当前窗口";
      } else {
        label.textContent = isPrivateWin
          ? `隐私窗口 ${winNumber}`
          : `窗口 ${winNumber}`;
      }

      headerTitle.append(dot, label);

      const countText = document.createElement("span");
      countText.textContent = `${groupTabs.length} 个`;

      header.append(headerTitle, countText);
      group.appendChild(header);

      groupTabs.forEach((tab) => {
        group.appendChild(createOpenTabCard(tab));
      });

      tabsContainer.appendChild(group);
    });
  }

  if (scrollSelected) {
    scrollSelectedTabIntoView();
  }
}

function updateTabSelectionClasses() {
  const cards = tabsContainer.querySelectorAll(".tab-card");
  cards.forEach((card) => {
    const isSelected = Number(card.dataset.tabId) === selectedTabId;
    card.classList.toggle("is-selected", isSelected);
    card.setAttribute("aria-selected", isSelected ? "true" : "false");
  });
}

function scrollSelectedTabIntoView() {
  if (selectedTabId === null) return;
  const el = tabsContainer.querySelector(
    `.tab-card[data-tab-id="${selectedTabId}"]`
  );
  if (el) {
    el.scrollIntoView({ block: "nearest" });
  }
}

function moveTabSelection(delta) {
  if (filteredTabs.length === 0) return;
  const currentIdx = filteredTabs.findIndex((tab) => tab.id === selectedTabId);
  let nextIdx;
  if (currentIdx === -1) {
    nextIdx = delta > 0 ? 0 : filteredTabs.length - 1;
  } else {
    nextIdx = (currentIdx + delta + filteredTabs.length) % filteredTabs.length;
  }
  selectedTabId = filteredTabs[nextIdx].id;
  updateTabSelectionClasses();
  scrollSelectedTabIntoView();
}

async function loadOpenTabs({ scrollSelected = false } = {}) {
  const tabs = await browser.tabs.query({});
  const windowOrder = getOrderedWindowIds(tabs);
  const windowRank = new Map(windowOrder.map((id, i) => [id, i]));

  tabs.sort((a, b) => {
    const rankDiff =
      (windowRank.get(a.windowId) ?? 999) - (windowRank.get(b.windowId) ?? 999);
    if (rankDiff !== 0) return rankDiff;
    return a.index - b.index;
  });

  openTabs = tabs;
  updateTabsCountBadge();

  if (activeMode === "tabs") {
    renderOpenTabs({ scrollSelected });
  }
}

function scheduleTabsRefresh() {
  if (tabsRefreshTimer !== null) {
    clearTimeout(tabsRefreshTimer);
  }
  tabsRefreshTimer = setTimeout(() => {
    tabsRefreshTimer = null;
    loadOpenTabs();
  }, 40);
}

async function switchToTab(tab) {
  selectedTabId = tab.id;
  try {
    await browser.tabs.update(tab.id, { active: true });
    if (tab.windowId !== currentWindowId) {
      await browser.windows.update(tab.windowId, { focused: true });
    }
  } catch {
    // 标签页可能已被关闭
  }
  await loadOpenTabs();
}

async function closeOpenTab(tab) {
  if (tab.id === selectedTabId) {
    const idx = filteredTabs.findIndex((t) => t.id === tab.id);
    if (idx !== -1) {
      const nextTab = filteredTabs[idx + 1] || filteredTabs[idx - 1] || null;
      selectedTabId = nextTab ? nextTab.id : null;
    }
  }

  try {
    await browser.tabs.remove(tab.id);
  } catch {
    // 标签页可能已被关闭
  }

  openTabs = openTabs.filter((t) => t.id !== tab.id);
  renderOpenTabs({ scrollSelected: true });
}

// ========================
// 事件绑定
// ========================

navCollectionsBtn.addEventListener("click", () => {
  if (activeMode === "collections" && currentCollectionId !== null) {
    resetDetailRenameUi();
    currentCollectionId = null;
    syncVisibleView();
    renderCollections();
    playViewTransition(listView, "view-enter-left");
    return;
  }
  switchMode("collections");
});

navTabsBtn.addEventListener("click", () => {
  switchMode("tabs", { focusSearch: true });
});

newColorBtn.addEventListener("click", () => {
  selectedColorIndex = (selectedColorIndex + 1) % COLLECTION_COLORS.length;
  updateSelectedColorDot();
  nameInput.focus();
});

newForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (!name) return;

  const color = COLLECTION_COLORS[selectedColorIndex];
  collections.unshift({
    id: Date.now().toString(),
    name,
    color,
    items: []
  });

  selectedColorIndex = (selectedColorIndex + 1) % COLLECTION_COLORS.length;
  updateSelectedColorDot();

  nameInput.value = "";
  await saveCollectionsData();
  renderCollections();
});

if (exportCollectionsBtn) {
  exportCollectionsBtn.addEventListener("click", () => {
    exportCollections();
  });
}

if (importCollectionsBtn && importFileInput) {
  importCollectionsBtn.addEventListener("click", () => {
    importFileInput.click();
  });

  importFileInput.addEventListener("change", async () => {
    const [file] = importFileInput.files || [];
    try {
      await importCollectionsFromFile(file);
    } finally {
      importFileInput.value = "";
    }
  });
}

addCurrentTabBtn.addEventListener("click", async () => {
  const col = collections.find((c) => c.id === currentCollectionId);
  if (!col) return;

  const [activeTab] = await browser.tabs.query({
    active: true,
    currentWindow: true
  });
  if (!activeTab || !activeTab.url) return;

  col.items.unshift({
    id: Date.now().toString(),
    title: activeTab.title || "无标题网页",
    url: activeTab.url,
    favIconUrl: isLoadableFavicon(activeTab.favIconUrl)
      ? activeTab.favIconUrl
      : ""
  });
  await saveCollectionsData();
  renderItems();
});

backBtn.addEventListener("click", () => {
  resetDetailRenameUi();
  currentCollectionId = null;
  syncVisibleView();
  renderCollections();
  playViewTransition(listView, "view-enter-left");
});

detailRenameBtn.addEventListener("click", () => {
  startDetailRename();
});

currentTitle.addEventListener("dblclick", () => {
  startDetailRename();
});

detailRenameInput.addEventListener("keydown", (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === "Enter") {
    e.preventDefault();
    finishDetailRename(true);
  } else if (e.key === "Escape") {
    e.preventDefault();
    finishDetailRename(false);
  }
});

detailRenameInput.addEventListener("blur", () => {
  finishDetailRename(true);
});

// 标签页搜索与键盘操作
tabSearchInput.addEventListener("input", () => {
  renderOpenTabs({ scrollSelected: true });
});

clearSearchBtn.addEventListener("click", () => {
  tabSearchInput.value = "";
  renderOpenTabs({ scrollSelected: true });
  tabSearchInput.focus();
});

document.addEventListener("keydown", (e) => {
  if (activeMode !== "tabs") return;
  if (e.isComposing || e.keyCode === 229) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    moveTabSelection(1);
    return;
  }

  if (e.key === "ArrowUp") {
    e.preventDefault();
    moveTabSelection(-1);
    return;
  }

  if (e.key === "Enter") {
    const target = filteredTabs.find((t) => t.id === selectedTabId);
    if (target) {
      e.preventDefault();
      switchToTab(target);
    }
    return;
  }

  if (
    (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyW") ||
    (e.shiftKey && e.key === "Delete")
  ) {
    const target = filteredTabs.find((t) => t.id === selectedTabId);
    if (target) {
      e.preventDefault();
      closeOpenTab(target);
    }
    return;
  }

  if (e.key === "Escape" && tabSearchInput.value.length > 0) {
    e.preventDefault();
    tabSearchInput.value = "";
    renderOpenTabs({ scrollSelected: true });
    tabSearchInput.focus();
    return;
  }

  if (
    document.activeElement !== tabSearchInput &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    e.key.length === 1
  ) {
    tabSearchInput.focus();
  }
});

// 监听来自 background.js 的快捷键直达消息
browser.runtime.onMessage.addListener((message) => {
  if (!message || message.type !== "switch-sidebar-view") return;
  if (
    message.windowId !== null &&
    message.windowId !== undefined &&
    currentWindowId !== null &&
    message.windowId !== currentWindowId
  ) {
    return;
  }

  getSessionStorage().remove(PENDING_VIEW_KEY).catch(() => {});
  if (message.view === "tabs") {
    switchMode("tabs", { focusSearch: true, animate: activeMode !== "tabs" });
  }
});

// 多窗口侧边栏集锦数据实时同步
if (browser.storage && browser.storage.onChanged) {
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.collections) {
      collections = changes.collections.newValue || [];
      if (
        currentCollectionId &&
        !collections.some((c) => c.id === currentCollectionId)
      ) {
        resetDetailRenameUi();
        currentCollectionId = null;
      }
      if (
        editingCollectionId &&
        !collections.some((c) => c.id === editingCollectionId)
      ) {
        editingCollectionId = null;
      }
      updateCollectionsCountBadge();
      if (activeMode === "collections") {
        syncVisibleView();
        if (currentCollectionId) {
          renderItems();
        } else {
          renderCollections();
        }
      }
    }
  });
}

// 实时监听标签页变化
function bindTabEvents() {
  browser.tabs.onCreated.addListener(() => scheduleTabsRefresh());
  browser.tabs.onRemoved.addListener(() => scheduleTabsRefresh());
  browser.tabs.onUpdated.addListener((_tabId, changeInfo) => {
    if (
      "title" in changeInfo ||
      "url" in changeInfo ||
      "favIconUrl" in changeInfo ||
      "pinned" in changeInfo ||
      "audible" in changeInfo ||
      "mutedInfo" in changeInfo
    ) {
      scheduleTabsRefresh();
    }
  });
  browser.tabs.onMoved.addListener(() => scheduleTabsRefresh());
  browser.tabs.onActivated.addListener(() => scheduleTabsRefresh());
  browser.tabs.onAttached.addListener(() => scheduleTabsRefresh());
  browser.tabs.onDetached.addListener(() => scheduleTabsRefresh());
  browser.windows.onRemoved.addListener(() => scheduleTabsRefresh());
}

// 在“标签页”切换按钮 tooltip 中动态显示当前配置的快捷键
async function initShortcutTooltip() {
  if (!browser.commands || !browser.commands.getAll) return;
  try {
    const commands = await browser.commands.getAll();
    const cmd = commands.find((c) => c.name === "open-tab-switcher");
    if (cmd && cmd.shortcut) {
      navTabsBtn.title = `所有标签页 (${cmd.shortcut})`;
    }
  } catch {
    // 忽略异常
  }
}

// 消费快捷键触发时写入的初始目标视图
async function consumePendingView() {
  try {
    const data = await getSessionStorage().get(PENDING_VIEW_KEY);
    const pending = data && data[PENDING_VIEW_KEY];
    if (!pending || pending.view !== "tabs") return false;

    const isFresh =
      typeof pending.ts === "number" && Date.now() - pending.ts < 5000;
    const isTargetWindow =
      pending.windowId === null ||
      pending.windowId === undefined ||
      currentWindowId === null ||
      pending.windowId === currentWindowId;

    if (isFresh && isTargetWindow) {
      await getSessionStorage().remove(PENDING_VIEW_KEY);
      return true;
    }
  } catch {
    // 忽略异常
  }
  return false;
}

// ========================
// 同步 Firefox 当前全局主题配色
// ========================

function applyTheme(theme) {
  const root = document.documentElement;
  const c = theme && theme.colors;

  const setOrReset = (prop, value) => {
    if (value) {
      root.style.setProperty(prop, value);
    } else {
      root.style.removeProperty(prop);
    }
  };

  if (!c) {
    [
      "--bg",
      "--card-bg",
      "--text",
      "--text-muted",
      "--border",
      "--accent",
      "--accent-hover",
      "--accent-text",
      "--btn-secondary",
      "--btn-secondary-hover"
    ].forEach((prop) => root.style.removeProperty(prop));
    return;
  }

  setOrReset("--bg", c.sidebar);
  setOrReset("--text", c.sidebar_text);
  setOrReset("--border", c.sidebar_border);

  if (c.sidebar && c.sidebar_text) {
    setOrReset("--card-bg", `color-mix(in srgb, ${c.sidebar} 92%, ${c.sidebar_text})`);
    setOrReset("--text-muted", `color-mix(in srgb, ${c.sidebar_text} 68%, ${c.sidebar})`);
    setOrReset("--btn-secondary", `color-mix(in srgb, ${c.sidebar} 85%, ${c.sidebar_text})`);
    setOrReset("--btn-secondary-hover", `color-mix(in srgb, ${c.sidebar} 78%, ${c.sidebar_text})`);
  } else {
    setOrReset("--card-bg", null);
    setOrReset("--text-muted", null);
    setOrReset("--btn-secondary", null);
    setOrReset("--btn-secondary-hover", null);
  }

  if (c.sidebar_highlight && c.sidebar_highlight_text) {
    setOrReset("--accent", c.sidebar_highlight);
    setOrReset("--accent-hover", `color-mix(in srgb, ${c.sidebar_highlight} 88%, ${c.sidebar_highlight_text})`);
    setOrReset("--accent-text", c.sidebar_highlight_text);
  } else {
    setOrReset("--accent", null);
    setOrReset("--accent-hover", null);
    setOrReset("--accent-text", null);
  }
}

async function initTheme() {
  if (!browser.theme) return;
  applyTheme(await browser.theme.getCurrent());
  browser.theme.onUpdated.addListener(async () => {
    applyTheme(await browser.theme.getCurrent());
  });
}

async function init() {
  updateSelectedColorDot();

  try {
    const win = await browser.windows.getCurrent();
    currentWindowId = win.id;
  } catch {
    currentWindowId = null;
  }

  const shouldOpenTabs = await consumePendingView();
  if (shouldOpenTabs) {
    activeMode = "tabs";
  }

  syncVisibleView();

  await Promise.all([
    initTheme(),
    initShortcutTooltip(),
    loadCollectionsData(),
    loadOpenTabs({ scrollSelected: shouldOpenTabs })
  ]);

  bindTabEvents();

  if (activeMode === "tabs") {
    requestAnimationFrame(() => {
      tabSearchInput.focus();
    });
  }
}

init();
