// popup.js — Google Scholar Link Extractor

let allPapers = [];
let filteredPapers = [];
let scholarTabId = null;

// DOM refs
const keywordInput  = document.getElementById('keywordInput');
const btnSearch     = document.getElementById('btnSearch');
const btnExtract    = document.getElementById('btnExtract');
const btnCopyAll    = document.getElementById('btnCopyAll');
const btnCopySel    = document.getElementById('btnCopySel');
const btnClear      = document.getElementById('btnClear');
const chkAll        = document.getElementById('chkAll');
const countBadge    = document.getElementById('countBadge');
const filterWrap    = document.getElementById('filterWrap');
const filterInput   = document.getElementById('filterInput');
const listWrap      = document.getElementById('listWrap');
const toolbar       = document.getElementById('toolbar');
const pageHint      = document.getElementById('pageHint');
const nextPageLink  = document.getElementById('nextPageLink');
const footerLeft    = document.getElementById('footerLeft');
const footerRight   = document.getElementById('footerRight');
const toast         = document.getElementById('toast');
const errorMsg      = document.getElementById('errorMsg');

// ── Utilities ──────────────────────────────────────────

function esc(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function showToast(msg, duration = 2200) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

function setBadge(n) {
  countBadge.textContent = `${n} paper${n !== 1 ? 's' : ''}`;
  countBadge.classList.toggle('has-count', n > 0);
}

function showState(id) {
  ['stateIdle','stateOnScholar','stateLoading','stateEmpty','stateError'].forEach(s => {
    document.getElementById(s).style.display = s === id ? 'flex' : 'none';
  });
  const showing = id === null;
  listWrap.classList.toggle('visible', showing);
  filterWrap.classList.toggle('visible', showing);
  toolbar.style.display = showing ? 'flex' : 'none';
}

function updateFooter(shown, total) {
  footerRight.textContent = shown === total ? `${total} results` : `${shown} of ${total} shown`;
}

// ── Check if active tab is Scholar ─────────────────────

async function checkActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.url && tab.url.includes('scholar.google.com/scholar')) {
    scholarTabId = tab.id;
    showState('stateOnScholar');
    footerLeft.textContent = 'On Google Scholar — ready to extract';
  }
}

// ── Search → open Scholar ──────────────────────────────

btnSearch.addEventListener('click', async () => {
  const kw = keywordInput.value.trim();
  if (!kw) { keywordInput.focus(); return; }
  const url = `https://scholar.google.com/scholar?q=${encodeURIComponent(kw)}`;
  const tab = await chrome.tabs.create({ url });
  scholarTabId = tab.id;
  showState('stateOnScholar');
  footerLeft.textContent = 'Google Scholar opened — click Extract';
});

keywordInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') btnSearch.click();
});

// ── Extract from Scholar page ──────────────────────────

async function doExtract(tabId) {
  showState('stateLoading');

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const papers = [];
        const items = document.querySelectorAll('.gs_r.gs_or');

        items.forEach((item, idx) => {
          // Title & link
          const titleEl = item.querySelector('.gs_rt a, .gs_rt');
          const title = titleEl ? titleEl.textContent.trim() : `Paper ${idx + 1}`;
          let url = '';
          if (titleEl && titleEl.tagName === 'A') url = titleEl.href;
          else {
            const aTag = item.querySelector('.gs_rt a');
            if (aTag) url = aTag.href;
          }

          // Skip if no link (book previews etc.)
          if (!url) {
            // Try PDF link
            const pdfLink = item.querySelector('.gs_or_ggsm a');
            if (pdfLink) url = pdfLink.href;
          }
          if (!url) return;

          // Author / journal / year
          const metaEl  = item.querySelector('.gs_a');
          const metaText = metaEl ? metaEl.textContent.trim() : '';

          // Parse year (4-digit number between 1900-2099)
          const yearMatch = metaText.match(/\b(19|20)\d{2}\b/);
          const year = yearMatch ? yearMatch[0] : '';

          // Authors = text before first ' - '
          const parts = metaText.split(' - ');
          const authors = parts[0] ? parts[0].trim() : '';
          const journal = parts[1] ? parts[1].trim() : '';

          // Citation count
          const citeEl   = item.querySelector('.gs_fl a');
          let citations  = '';
          if (citeEl) {
            const citeMatch = citeEl.textContent.match(/Cited by (\d+)/i);
            if (citeMatch) citations = citeMatch[1];
          }

          // Snippet
          const snippetEl = item.querySelector('.gs_rs');
          const snippet = snippetEl ? snippetEl.textContent.trim().slice(0, 120) : '';

          papers.push({ title, url, authors, journal, year, citations, snippet });
        });

        // Also get next page URL
        const nextBtn = document.querySelector('#gs_n td.b a, .gs_ico_nav_next');
        const nextUrl = nextBtn ? nextBtn.href : null;

        return { papers, nextUrl };
      }
    });

    const data = results[0]?.result;
    if (!data || !data.papers || data.papers.length === 0) {
      showState('stateEmpty');
      setBadge(0);
      return;
    }

    allPapers = data.papers;
    filteredPapers = [...allPapers];

    showState(null);
    renderList(filteredPapers);
    setBadge(allPapers.length);
    btnCopyAll.disabled = false;
    updateFooter(allPapers.length, allPapers.length);

    // Pagination hint
    if (data.nextUrl) {
      pageHint.classList.add('visible');
      nextPageLink.onclick = () => {
        chrome.tabs.update(tabId, { url: data.nextUrl });
        pageHint.classList.remove('visible');
        showToast('Loading next page…');
        setTimeout(() => showState('stateOnScholar'), 1500);
      };
    }

  } catch (err) {
    showState('stateError');
    errorMsg.textContent = err.message || 'Could not read the Scholar page.';
  }
}

btnExtract.addEventListener('click', async () => {
  if (!scholarTabId) {
    // Try active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && tab.url.includes('scholar.google.com')) {
      scholarTabId = tab.id;
    } else {
      showState('stateError');
      errorMsg.textContent = 'Please open Google Scholar first using the search bar above.';
      return;
    }
  }
  doExtract(scholarTabId);
});

// ── Render list ────────────────────────────────────────

function renderList(papers) {
  listWrap.innerHTML = '';
  papers.forEach((p, i) => {
    const item = document.createElement('div');
    item.className = 'paper-item';

    const metaParts = [];
    if (p.authors) metaParts.push(p.authors.length > 50 ? p.authors.slice(0, 50) + '…' : p.authors);
    if (p.year)    metaParts.push(`<span class="year">${esc(p.year)}</span>`);
    if (p.journal) metaParts.push(p.journal.length > 35 ? p.journal.slice(0, 35) + '…' : p.journal);
    if (p.citations) metaParts.push(`<span class="cites">Cited: ${esc(p.citations)}</span>`);

    item.innerHTML = `
      <input type="checkbox" class="item-cb" data-idx="${i}" />
      <span class="item-num">${i + 1}</span>
      <div class="paper-info">
        <div class="paper-title" title="${esc(p.title)}">${esc(p.title)}</div>
        ${metaParts.length ? `<div class="paper-meta">${metaParts.join(' · ')}</div>` : ''}
        <div class="paper-url">${esc(p.url)}</div>
      </div>
      <div class="item-actions">
        <button class="icon-btn" title="Open paper" data-action="open" data-url="${esc(p.url)}">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"/>
          </svg>
        </button>
        <button class="icon-btn" title="Copy link" data-action="copy" data-url="${esc(p.url)}">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/>
          </svg>
        </button>
      </div>
    `;
    listWrap.appendChild(item);
  });
}

// ── Click delegation ───────────────────────────────────

listWrap.addEventListener('click', e => {
  const btn = e.target.closest('.icon-btn');
  if (!btn) return;
  const { action, url } = btn.dataset;
  if (action === 'open') chrome.tabs.create({ url });
  if (action === 'copy') navigator.clipboard.writeText(url).then(() => showToast('✓ Link copied!'));
});

// Checkbox change
listWrap.addEventListener('change', e => {
  if (e.target.classList.contains('item-cb')) {
    const anyChecked = !!listWrap.querySelector('.item-cb:checked');
    btnCopySel.disabled = !anyChecked;
    // Sync select-all
    const all = listWrap.querySelectorAll('.item-cb');
    const checked = listWrap.querySelectorAll('.item-cb:checked');
    chkAll.checked = all.length > 0 && checked.length === all.length;
    chkAll.indeterminate = checked.length > 0 && checked.length < all.length;
  }
});

// Select all checkbox
chkAll.addEventListener('change', () => {
  listWrap.querySelectorAll('.item-cb').forEach(cb => cb.checked = chkAll.checked);
  btnCopySel.disabled = !chkAll.checked;
});

// ── Copy buttons ───────────────────────────────────────

btnCopyAll.addEventListener('click', () => {
  const text = filteredPapers.map(p => p.url).join('\n');
  navigator.clipboard.writeText(text).then(() => showToast(`✓ ${filteredPapers.length} links copied!`));
});

btnCopySel.addEventListener('click', () => {
  const checked = [...listWrap.querySelectorAll('.item-cb:checked')];
  const indices = checked.map(cb => parseInt(cb.dataset.idx));
  const selected = indices.map(i => filteredPapers[i]).filter(Boolean);
  const text = selected.map(p => p.url).join('\n');
  navigator.clipboard.writeText(text).then(() => showToast(`✓ ${selected.length} links copied!`));
});

// ── Clear ──────────────────────────────────────────────

btnClear.addEventListener('click', () => {
  allPapers = [];
  filteredPapers = [];
  listWrap.innerHTML = '';
  filterInput.value = '';
  keywordInput.value = '';
  scholarTabId = null;
  setBadge(0);
  btnCopyAll.disabled = true;
  btnCopySel.disabled = true;
  chkAll.checked = false;
  pageHint.classList.remove('visible');
  footerRight.textContent = '';
  footerLeft.textContent = 'Scholar Link Extractor v1.0';
  showState('stateIdle');
});

// ── Filter ─────────────────────────────────────────────

filterInput.addEventListener('input', () => {
  const q = filterInput.value.trim().toLowerCase();
  filteredPapers = q
    ? allPapers.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q) ||
        p.year.includes(q) ||
        p.journal.toLowerCase().includes(q)
      )
    : [...allPapers];
  renderList(filteredPapers);
  updateFooter(filteredPapers.length, allPapers.length);
  btnCopyAll.disabled = filteredPapers.length === 0;
  btnCopySel.disabled = true;
  chkAll.checked = false;
});

// ── Init ───────────────────────────────────────────────
checkActiveTab();
