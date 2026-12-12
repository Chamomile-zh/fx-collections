let collections = [];
let currentCollectionId = null;

const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const newForm = document.getElementById("new-collection-form");
const nameInput = document.getElementById("collection-name-input");
const collectionsContainer = document.getElementById("collections-container");
const currentTitle = document.getElementById("current-collection-title");
const itemsContainer = document.getElementById("items-container");
const backBtn = document.getElementById("back-btn");
const addCurrentTabBtn = document.getElementById("add-current-tab-btn");

// 读取本地存储
async function loadData() {
  const data = await browser.storage.local.get("collections");
  collections = data.collections || [];
  renderCollections();
}

// 保存到本地存储
async function saveData() {
  await browser.storage.local.set({ collections });
}

// 渲染合集列表
function renderCollections() {
  collectionsContainer.textContent = "";

  if (collections.length === 0) {
    const tip = document.createElement("div");
    tip.className = "empty-tip";
    tip.textContent = "还没有合集，在上方新建一个吧";
    collectionsContainer.appendChild(tip);
    return;
  }

  collections.forEach((col) => {
    const card = document.createElement("div");
    card.className = "card";
    card.addEventListener("click", () => openCollection(col.id));

    const info = document.createElement("div");
    info.className = "card-info";

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = col.name;

    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = `${col.items.length} 个网页`;

    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "×";
    delBtn.title = "删除合集";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      collections = collections.filter((c) => c.id !== col.id);
      await saveData();
      renderCollections();
    });

    info.append(title, sub);
    card.append(info, delBtn);
    collectionsContainer.appendChild(card);
  });
}

// 进入某个合集
function openCollection(id) {
  currentCollectionId = id;
  listView.classList.add("hidden");
  detailView.classList.remove("hidden");
  renderItems();
}

// 渲染合集内的网页
function renderItems() {
  const col = collections.find((c) => c.id === currentCollectionId);
  if (!col) return;

  currentTitle.textContent = col.name;
  itemsContainer.textContent = "";

  if (col.items.length === 0) {
    const tip = document.createElement("div");
    tip.className = "empty-tip";
    tip.textContent = "合集为空，点击上方按钮收藏当前网页";
    itemsContainer.appendChild(tip);
    return;
  }

  col.items.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card";
    card.addEventListener("click", () => {
      browser.tabs.create({ url: item.url });
    });

    const info = document.createElement("div");
    info.className = "card-info";

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = item.title || item.url;

    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = item.url;

    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "×";
    delBtn.title = "移除网页";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      col.items = col.items.filter((i) => i.id !== item.id);
      await saveData();
      renderItems();
    });

    info.append(title, sub);
    card.append(info, delBtn);
    itemsContainer.appendChild(card);
  });
}

// 新建合集
newForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (!name) return;

  collections.unshift({
    id: Date.now().toString(),
    name,
    items: []
  });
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
    url: activeTab.url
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
});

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
