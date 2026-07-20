# MemoryTrace

MemoryTrace is a lightweight Chrome/Edge extension that turns browsing into a personal memory system. It captures the pages you visit, stores useful context about them, and helps you later search for or revisit the pages you saw.

## What it does

The extension can:
- capture the current tab’s title and URL
- extract visible page text and image metadata
- save image alt text and image source URLs
- generate a short summary for each capture
- store memories locally in the browser
- search saved memories from the popup
- ask memory-style questions to surface likely matches
- browse and manage captures through a dedicated history page

## Project structure

- popup/ — popup UI and capture/search logic
- history/ — history view for browsing saved memories
- manifest.json — extension manifest for Chrome/Edge
- MEMORYTRACE_PLAN.md — product vision and roadmap

## Getting started

1. Clone or download this repository.
2. Open Chrome or Edge and navigate to the extensions page:
   - Chrome: chrome://extensions
   - Edge: edge://extensions
3. Enable Developer mode.
4. Click Load unpacked.
5. Select the project folder.
6. Click the MemoryTrace extension icon to start capturing pages.

## How to use it

- Click Capture Current Page to save the active tab.
- Use the search box in the popup to find previously captured pages.
- Use the memory question box to ask for likely matches.
- Open Memory History to browse, filter, and manage stored memories.

## Notes

- Memories are stored locally using the browser’s extension storage.
- This is a local-first prototype and does not require a backend.

## Roadmap

Future improvements may include:
- stronger semantic search
- image-based recall
- OCR for scanned content
- richer memory organization and insights
