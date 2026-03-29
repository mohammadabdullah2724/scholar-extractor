# 📚 Scholar Link Extractor

A Chrome Extension to search Google Scholar by keyword and extract paper links with title, authors, year, journal, and citation count — all in one click.

---

## 📥 Installation

1. Download and extract the ZIP file
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (toggle at top-right)
4. Click **Load unpacked**
5. Select the extracted `scholar-extractor` folder
6. The extension icon will appear in your Chrome toolbar

> ✅ No account or API key needed. Works completely free.

---

## 🚀 How to Use

### Step 1 — Search
- Click the extension icon in the toolbar
- Type your research keyword in the search box
  - Example: `labour rights supply chain Bangladesh`
  - Example: `climate change food security South Asia`
- Press **Enter** or click **Search →**
- Google Scholar will open automatically in a new tab

### Step 2 — Extract
- After Scholar loads the results, come back to the extension popup
- Click **↓ Extract Papers**
- All papers from the current page will appear with full details

### Step 3 — Copy Links
- Click **⧉ Copy All** to copy all paper URLs to clipboard (one per line)
- Or select specific papers using checkboxes → click **⧉ Selected**
- Click any **open icon** to open a paper directly in a new tab
- Click any **copy icon** to copy a single paper link

---

## 🔍 Filter Results

After extracting, use the **filter bar** to narrow down results:
- Filter by **title** — e.g. `garment`
- Filter by **author** — e.g. `Rahman`
- Filter by **year** — e.g. `2023`
- Filter by **journal** — e.g. `Nature`

---

## ➡️ Load Next Page

At the bottom of results, a **Load next page →** link appears if more results exist on Scholar. Click it to automatically navigate to the next page, then click **↓ Extract Papers** again to add more results.

---

## 📋 What Gets Extracted

| Field | Description |
|---|---|
| Title | Full paper title |
| URL | Direct link to the paper |
| Authors | Author names |
| Year | Publication year |
| Journal | Journal or conference name |
| Citations | Number of times cited |

---

## ⚠️ Important Notes

- **Scroll down** on the Scholar page before extracting to ensure all results are loaded
- Each Scholar page shows **~10 results** — use next page to get more
- If Scholar shows a **CAPTCHA**, solve it first, then extract
- The extension only reads the **current Scholar page** — it does not scrape multiple pages automatically
- Works best on `scholar.google.com/scholar?q=...` search result pages

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| "Something went wrong" | Make sure you are on a Google Scholar results page |
| No papers found | Scroll down on Scholar to load results, then try again |
| Links not copying | Check that Chrome has clipboard permission for the extension |
| Extension not loading | Re-do Load Unpacked and make sure `manifest.json` is in the root folder |

---

## 📁 File Structure

```
scholar-extractor/
├── manifest.json       # Extension config
├── popup.html          # Extension UI
├── popup.js            # All logic
├── README.md           # This file
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🔄 Updating the Extension

If you download a new version:
1. Replace the old folder contents with the new files
2. Go to `chrome://extensions/`
3. Click the **reload ↺** button on the extension card
4. No need to reinstall from scratch

---

## 👤 Author

Built as a research productivity tool.  
For issues or suggestions, open a GitHub issue or edit the source files directly.
