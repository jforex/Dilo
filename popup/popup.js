document.addEventListener("DOMContentLoaded", () => {
  const captureButton = document.getElementById("captureButton");
  const historyButton = document.getElementById("historyButton");
  const searchButton = document.getElementById("searchButton");
  const memoryQuery = document.getElementById("memoryQuery");
  const assistantButton = document.getElementById("assistantButton");
  const assistantQuery = document.getElementById("assistantQuery");
  const assistantAnswer = document.getElementById("assistantAnswer");
  const memorySummary = document.getElementById("memorySummary");
  const recentCaptures = document.getElementById("recentCaptures");
  const memoryResults = document.getElementById("memoryResults");
  const status = document.getElementById("status");
  const output = document.getElementById("output");

  const renderLastCapture = async () => {
    const { latestCapture } = await chrome.storage.local.get(["latestCapture"]);
    if (latestCapture) {
      output.textContent = JSON.stringify(latestCapture, null, 2);
      status.textContent = "Loaded the most recent capture.";
    }
  };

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

  const renderMemorySummary = (captures) => {
    if (!captures.length) {
      memorySummary.innerHTML = '<div>No memories stored yet.</div>';
      return;
    }

    const total = captures.length;
    const bookmarked = captures.filter((item) => item.bookmarked).length;
    const latest = captures[0];
    const latestTitle = latest?.title || "Untitled page";

    memorySummary.innerHTML = `
      <div><strong>${total}</strong> memories captured</div>
      <div><strong>${bookmarked}</strong> bookmarked</div>
      <div>Latest: ${latestTitle}</div>
    `;
  };

  const renderRecentCaptures = (captures) => {
    if (!captures.length) {
      recentCaptures.innerHTML = '<div class="recent-item"><strong>No recent captures</strong><span>Capture a page to see it here.</span></div>';
      return;
    }

    const latest = captures.slice(0, 3);
    recentCaptures.innerHTML = latest
      .map((item) => {
        const title = item.title || "Untitled page";
        const snippet = (item.mainText || item.summary || "").slice(0, 70);
        return `
          <button class="recent-item" type="button" data-url="${item.url || ""}">
            <strong>${title}</strong>
            <span>${snippet || "No preview available"}</span>
          </button>
        `;
      })
      .join("");

    recentCaptures.querySelectorAll("[data-url]").forEach((button) => {
      button.addEventListener("click", () => {
        const url = button.getAttribute("data-url");
        if (url) {
          chrome.tabs.create({ url });
        }
      });
    });
  };

  const renderMemoryResults = (captures, query = "") => {
    renderMemorySummary(captures);
    renderRecentCaptures(captures);

    if (!captures.length) {
      memoryResults.innerHTML = '<div class="memory-card"><strong>No memories yet.</strong><span>Capture a page to start building your memory.</span></div>';
      return;
    }

    const normalizedQuery = query.trim().toLowerCase();
    const filtered = normalizedQuery
      ? captures.filter((item) => {
              const haystack = getSearchableText(item);
          return haystack.includes(normalizedQuery);
        })
      : captures;

    if (!filtered.length) {
      memoryResults.innerHTML = '<div class="memory-card"><strong>No matches.</strong><span>Try a different keyword or capture another page.</span></div>';
      return;
    }

    memoryResults.innerHTML = filtered
      .slice(0, 8)
      .map((item) => {
        const title = item.title || "Untitled page";
        const snippet = (item.mainText || item.summary || "").slice(0, 90);
        return `
          <button class="memory-card" type="button" data-url="${item.url || ""}">
            <strong>${title}</strong>
            <span>${snippet || "No preview available"}</span>
          </button>
        `;
      })
      .join("");

    memoryResults.querySelectorAll("[data-url]").forEach((button) => {
      button.addEventListener("click", () => {
        const url = button.getAttribute("data-url");
        if (url) {
          chrome.tabs.create({ url });
        }
      });
    });
  };

  const findBestMatches = (captures, question) => {
    const normalizedQuestion = question.trim().toLowerCase();
    if (!normalizedQuestion) {
      return [];
    }

    const stopWords = new Set(["where", "did", "i", "the", "a", "an", "to", "for", "my", "me", "and", "or", "see", "saw", "seen", "remember", "remind", "this", "that", "it", "of", "in", "on", "with", "about"]);
    const tokens = normalizedQuestion
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .filter((token) => !stopWords.has(token));

    if (!tokens.length) {
      return [];
    }

    return captures
      .map((item) => {
        const haystack = getSearchableText(item);
        let score = 0;

        tokens.forEach((token) => {
          const titleMatches = (item.title || "").toLowerCase().includes(token) ? 3 : 0;
          const textMatches = haystack.includes(token) ? 2 : 0;
          score += titleMatches + textMatches;
        });

        if (/(image|photo|picture|alt)/.test(normalizedQuestion) && (item.images || []).length) {
          score += 4;
        }

        if (/(where|remember|remind|find|saw|seen|see)/.test(normalizedQuestion)) {
          score += 1;
        }

        return { item, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ item }) => item);
  };

  const renderAssistantAnswer = (captures, question) => {
    if (!question.trim()) {
      assistantAnswer.innerHTML = '<div>Type a memory question to find a saved page.</div>';
      return;
    }

    const matches = findBestMatches(captures, question);

    if (!matches.length) {
      assistantAnswer.innerHTML = '<div>No strong matches found yet. Capture more pages and try again.</div>';
      return;
    }

    const topMatch = matches[0];
    const topTitle = topMatch.title || "Untitled page";
    const topSummary = (topMatch.summary || topMatch.mainText || "").slice(0, 110);
    const answerText = `Best match: ${topTitle}. ${topSummary || "This memory was captured earlier and may still be relevant to your question."}`;

    assistantAnswer.innerHTML = `
      <div class="assistant-summary">${answerText}</div>
      <div><strong>Other possible matches</strong></div>
      ${matches
        .slice(1)
        .map((item) => {
          const title = item.title || "Untitled page";
          const summary = (item.summary || item.mainText || "").slice(0, 110);
          return `<div style="margin-top:6px"><button class="memory-card" type="button" data-url="${item.url || ""}"><strong>${title}</strong><span>${summary || "No preview available"}</span></button></div>`;
        })
        .join("")}
    `;

    assistantAnswer.querySelectorAll("[data-url]").forEach((button) => {
      button.addEventListener("click", () => {
        const url = button.getAttribute("data-url");
        if (url) {
          chrome.tabs.create({ url });
        }
      });
    });
  };

  const loadMemories = async () => {
    const { captures = [] } = await chrome.storage.local.get(["captures"]);
    renderMemoryResults(captures);
    return captures;
  };

  captureButton.addEventListener("click", async () => {
    status.textContent = "Capturing the current page...";
    output.textContent = "";

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        throw new Error("No active tab was found.");
      }

      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const root = document.body || document.documentElement;
          const rawText = (root.innerText || "").replace(/\s+/g, " ").trim();
          const mainText = rawText.slice(0, 2000);
          const images = Array.from(document.querySelectorAll("img"))
            .map((img) => ({
              altText: img.getAttribute("alt")?.trim() || "",
              src: img.getAttribute("src") || "",
            }))
            .filter((img) => img.altText || img.src);

          const summary = `Captured page "${document.title}" with ${images.length} image${images.length === 1 ? "" : "s"}. ${images.length ? `Image alt text: ${images.slice(0, 5).map((img) => img.altText || "[no alt text]").join("; ")}.` : "No image alt text was found."} Main text preview: ${mainText.slice(0, 180) || "No readable text found."}`;

          return {
            title: document.title,
            url: window.location.href,
            mainText,
            images,
            timestamp: new Date().toISOString(),
            summary,
          };
        },
      });

      const captureData = {
        ...result,
        source: "Silo",
      };

      const { captures = [] } = await chrome.storage.local.get(["captures"]);
      const updatedCaptures = [captureData, ...captures].slice(0, 100);

      await chrome.storage.local.set({
        latestCapture: captureData,
        captures: updatedCaptures,
      });

      output.textContent = JSON.stringify(captureData, null, 2);
      status.textContent = "Capture saved successfully.";
      const captures = await chrome.storage.local.get(["captures"]);
      renderMemoryResults(captures.captures || [], memoryQuery.value);
    } catch (error) {
      status.textContent = `Capture failed: ${error.message}`;
      output.textContent = error.message;
    }
  });

  searchButton.addEventListener("click", async () => {
    const { captures = [] } = await chrome.storage.local.get(["captures"]);
    renderMemoryResults(captures, memoryQuery.value);
  });

  assistantButton.addEventListener("click", async () => {
    const { captures = [] } = await chrome.storage.local.get(["captures"]);
    renderAssistantAnswer(captures, assistantQuery.value);
  });

  memoryQuery.addEventListener("keydown", async (event) => {
    if (event.key === "Enter") {
      const { captures = [] } = await chrome.storage.local.get(["captures"]);
      renderMemoryResults(captures, memoryQuery.value);
    }
  });

  assistantQuery.addEventListener("keydown", async (event) => {
    if (event.key === "Enter") {
      const { captures = [] } = await chrome.storage.local.get(["captures"]);
      renderAssistantAnswer(captures, assistantQuery.value);
    }
  });

  historyButton.addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("history/history.html") });
  });

  renderLastCapture();
  loadMemories();
});
