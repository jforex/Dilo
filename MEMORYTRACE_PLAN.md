# MemoryTrace Chrome Extension Plan

## Product Vision
MemoryTrace is the “eye that never forgets.”
It captures what the user sees while browsing so they can later ask questions like:
- “Where did I see something like this?”
- “Where did I see that image?”
- “Remind me where I saw this page or visual concept.”

The app should be able to return:
- the page title
- the URL where it was seen
- a short summary of the page
- relevant image details, including alt text and source URLs
- enough context for the user to jump back to the original place

## Core Data Model
Each capture should store a structured object with:
- title
- URL
- main text
- timestamp
- images with alt text and src URLs
- a generated summary
- optional future fields for searchability such as keywords, embeddings, or OCR text

## Current Implementation
- The popup contains a Capture Current Page button.
- Clicking it captures the active tab’s title and URL.
- It also extracts page text and image alt text/source URLs.
- The captured object is stored in chrome.storage.local and displayed in the popup.

## Next Steps
1. Build a memory history view so users can browse previous captures.
2. Add search over captured records by title, text, and image alt text.
3. Support natural-language recall queries such as “where did I see this?”
4. Add image-aware recall so the system can find a page from image context, not just text.
5. Eventually add OCR and embedding-based retrieval for better matching.

## Recommended Direction
The first version should focus on reliable capture and retrieval from stored text and image metadata. The later version can add stronger memory intelligence with semantic search and image similarity.
