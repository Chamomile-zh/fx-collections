const COLLECTION_COLORS = [
  "#0060df", // 经典蓝
  "#7542e5", // 鸢尾紫
  "#ff6b35", // 珊瑚橙
  "#10b981", // 翡翠绿
  "#f59e0b", // 琥珀金
  "#ec4899"  // 玫瑰粉
];

let collections = [];
let currentCollectionId = null;
let selectedColorIndex = 0;

const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const newForm = document.getElementById("new-collection-form");
const nameInput = document.getElementById("collection-name-input");
const newColorBtn = document.getElementById("new-color-btn");
const collectionsCountBadge = document.getElementById("collections-count-badge");
const collectionsContainer = document.getElementById("collections-container");
const currentTitle = document.getElementById("current-collection-title");
const detailColorDot = document.getElementById("detail-color-dot");
const itemsCountBadge = document.getElementById("items-count-badge");
const itemsContainer = document.getElementById("items-container");
const backBtn = document.getElementById("back-btn");
const addCurrentTabBtn = document.getElementById("add-current-tab-btn");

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
  bookmarkPlus: [
    ["path", { d: "M19 21l-7-4.5L5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z" }],
    ["path", { d: "M12 8v6M9 11h6" }]
  ]
};

function createSvgIcon(name, extraClass = "svg-icon") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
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

// 读取本地存储
async function loadData() {
  const data = await browser.storage.local.get("collections");
  collections = data.collections || [];
  if (currentCollectionId) {
    const exists = collections.some((c) => c.id === currentCollectionId);
    if (exists) {
      renderItems();
      return;
    }
    currentCollectionId = null;
    detailView.classList.add("hidden");
    listView.classList.remove("hidden");
  }
  renderCollections();
}

// 保存到本地存储
async function saveData() {
  await browser.storage.local.set({ collections });
}

// 渲染合集列表
function renderCollections() {
  collectionsContainer.textContent = "";

  if (collections.length > 0) {
    collectionsCountBadge.textContent = `${collections.length}`;
    collectionsCountBadge.classList.remove("hidden");
  } else {
    collectionsCountBadge.classList.add("hidden");
  }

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

    const card = document.createElement("div");
    card.className = "card collection-card";
    card.style.setProperty("--col-color", colColor);
    card.addEventListener("click", () => openCollection(col.id));

    // 左侧主题色文件夹徽章（点击可快捷切换合集颜色）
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
      await saveData();
      renderCollections();
    });

    const info = document.createElement("div");
    info.className = "card-info";

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = col.name;

    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = `${col.items.length} 个网页`;

    info.append(title, sub);

    // 右侧前 3 个网页的 Favicon 微缩叠放预览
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

    // 悬停渐显操作栏
    const actions = document.createElement("div");
    actions.className = "card-actions";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-btn danger";
    delBtn.title = "删除合集";
    delBtn.setAttribute("aria-label", "删除合集");
    delBtn.appendChild(createSvgIcon("trash"));
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      collections = collections.filter((c) => c.id !== col.id);
      await saveData();
      renderCollections();
    });

    actions.appendChild(delBtn);
    card.append(iconBadge, info, preview, actions);
    collectionsContainer.appendChild(card);
  });
}

// 进入某个合集
function openCollection(id) {
  currentCollectionId = id;
  listView.classList.add("hidden");
  detailView.classList.remove("hidden");
  renderItems();
  playViewTransition(detailView, "view-enter-right");
}

// 渲染合集内的网页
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

    // 左侧网站图标容器（带失败回退地球图标）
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

    // 悬停渐显操作栏（复制链接 + 移除网页）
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
      await saveData();
      renderItems();
    });

    actions.append(copyBtn, delBtn);
    card.append(favBox, info, actions);
    itemsContainer.appendChild(card);
  });
}

// 切换新合集预设主题色
newColorBtn.addEventListener("click", () => {
  selectedColorIndex = (selectedColorIndex + 1) % COLLECTION_COLORS.length;
  updateSelectedColorDot();
  nameInput.focus();
});

// 新建合集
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
  await saveData();
  renderCollections();
});

// 添加当前激活标签页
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
  await saveData();
  renderItems();
});

// 返回列表
backBtn.addEventListener("click", () => {
  currentCollectionId = null;
  detailView.classList.add("hidden");
  listView.classList.remove("hidden");
  renderCollections();
  playViewTransition(listView, "view-enter-left");
});

// 多窗口侧边栏数据实时同步
if (browser.storage && browser.storage.onChanged) {
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.collections) {
      collections = changes.collections.newValue || [];
      if (currentCollectionId) {
        renderItems();
      } else {
        renderCollections();
      }
    }
  });
}

updateSelectedColorDot();
loadData();

// 同步 Firefox 当前全局主题配色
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

  // 根据主题背景与文字颜色自动混合出层次分明的卡片底色与次要文字色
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

  // 仅当主题同时提供高亮背景与高亮文字色时才覆盖主按钮，防止文字对比度异常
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

initTheme();
