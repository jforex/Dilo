const searchInput = document.getElementById("searchInput");
const clearButton = document.getElementById("clearButton");
const exportButton = document.getElementById("exportButton");
const importButton = document.getElementById("importButton");
const importInput = document.getElementById("importInput");
const bookmarkedOnly = document.getElementById("bookmarkedOnly");
const results = document.getElementById("results");
const insights = document.getElementById("insights");

const getSearchableText = (item) => {
  return [
    item.title,
    item.url,
    item.mainText,
    item.summary,
    ...(item.images || []).map((image) => image.altText),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
};

const inferThemes = (items) => {
  const themeMap = new Map();
  const keywords = ["ai", "design", "startup", "crypto", "product", "code", "travel", "news", "image", "art", "finance", "health", "education", "tech"];

  items.forEach((item) => {
    const text = getSearchableText(item);
    keywords.forEach((keyword) => {
      if (text.includes(keyword)) {
        themeMap.set(keyword, (themeMap.get(keyword) || 0) + 1);
      }
    });
  });

  return [...themeMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([theme]) => theme);
};

const renderInsights = (items) => {
  const total = items.length;
  const bookmarked = items.filter((item) => item.bookmarked).length;
  const recent = items.slice(0, 3);
  const themes = inferThemes(items);

  insights.innerHTML = `
    <div class="insight-card"><strong>${total}</strong><span>Total memories</span></div>
    <div class="insight-card"><strong>${bookmarked}</strong><span>Bookmarked</span></div>
    <div class="insight-card"><strong>${recent.length}</strong><span>Recent captures</span></div>
    <div class="insight-card">
      <strong>${themes.length}</strong>
      <span>Inferred themes</span>
      <div class="themes">
        ${themes.length ? themes.map((theme) => `<span class="theme-chip">${theme}</span>`).join("") : '<span class="theme-chip">No themes yet</span>'}
      </div>
    </div>
  `;
};

const renderResults = (items) => {
  renderInsights(items);

  if (!items.length) {
    results.innerHTML = '<div class="empty">No memories found yet.</div>';
    return;
  }

  results.innerHTML = items
    .map((item) => {
      const title = item.title || "Untitled page";
      const url = item.url || "";
      const textSnippet = (item.mainText || "").slice(0, 180);
      const summary = item.summary || item.mainText || "No summary available.";
      const altText = (item.images || [])
        .map((image) => image.altText)
        .filter(Boolean)
        .slice(0, 3)
        .join(" • ");

      const bookmarked = item.bookmarked ? "bookmarked" : "";
      const bookmarkLabel = item.bookmarked ? "★" : "☆";

      return `
        <article class="card ${bookmarked}">
          <button class="bookmark-btn" data-id="${item.timestamp || Date.now()}" aria-label="Toggle bookmark">${bookmarkLabel}</button>
          <h3>${title}</h3>
          <a href="${url}" target="_blank" rel="noreferrer">${url}</a>
          <div class="meta">Captured ${new Date(item.timestamp || Date.now()).toLocaleString()}</div>
          <div class="summary">${summary.slice(0, 220)}</div>
          <div class="snippet">${textSnippet || "No visible text captured."}</div>
          ${altText ? `<div class="snippet"><strong>Alt text:</strong> ${altText}</div>` : ""}
        </article>
      `;
    })
    .join("");
};

const loadCaptures = async () => {
  const { captures = [] } = await chrome.storage.local.get(["captures"]);
  const applyFilters = () => {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = captures.filter((item) => {
      const matchesQuery = getSearchableText(item).includes(query);
      const matchesBookmark = !bookmarkedOnly.checked || item.bookmarked;
      return matchesQuery && matchesBookmark;
    });

    renderResults(filtered);
  };

  renderResults(captures);

  searchInput.addEventListener("input", applyFilters);
  bookmarkedOnly.addEventListener("change", applyFilters);

  results.addEventListener("click", async (event) => {
    const button = event.target.closest(".bookmark-btn");
    if (!button) {
      return;
    }

    const id = button.getAttribute("data-id");
    const updatedCaptures = captures.map((item) => {
      const itemId = item.timestamp || Date.now();
      if (itemId === id) {
        return { ...item, bookmarked: !item.bookmarked };
      }
      return item;
    });

    await chrome.storage.local.set({ captures: updatedCaptures });
    renderResults(updatedCaptures.filter((item) => {
      const query = searchInput.value.trim().toLowerCase();
      const matchesQuery = getSearchableText(item).includes(query);
      const matchesBookmark = !bookmarkedOnly.checked || item.bookmarked;
      return matchesQuery && matchesBookmark;
    }));
  });
};

clearButton.addEventListener("click", () => {
  searchInput.value = "";
  bookmarkedOnly.checked = false;
  chrome.storage.local.get(["captures"]).then(({ captures = [] }) => renderResults(captures));
});

exportButton.addEventListener("click", async () => {
  const { captures = [] } = await chrome.storage.local.get(["captures"]);
  const blob = new Blob([JSON.stringify(captures, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "memorytrace-captures.json";
  link.click();
  URL.revokeObjectURL(url);
});

importButton.addEventListener("click", () => importInput.click());

importInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  try {
    const text = await file.text();
    const imported = JSON.parse(text);
    if (!Array.isArray(imported)) {
      throw new Error("Imported file must contain an array of captures.");
    }

    const { captures = [] } = await chrome.storage.local.get(["captures"]);
    const merged = [...imported, ...captures].slice(0, 100);
    await chrome.storage.local.set({ captures: merged, latestCapture: merged[0] || null });
    window.location.reload();
  } catch (error) {
    alert(`Import failed: ${error.message}`);
  }
});

loadCaptures();
