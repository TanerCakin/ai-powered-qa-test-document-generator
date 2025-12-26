// State management
const STORAGE_KEY = 'rtpData';
// Backend base URL (Render.com)
// TODO: replace with your real Render URL when deployed
const API_BASE = "https://ai-powered-qa-test-document-generator.onrender.com";

const defaultData = {
  metadata: {
    version: '1.0',
    generatedOn: new Date().toISOString(),
    owner: 'QA Team'
  },
  common: {
    purposeScope: "Ensure recent changes (bug fixes, features, refactors, infra updates) do not break existing functionality.",
    assumptions: "Stable build; code freeze; deterministic test data; feature flags configured.",
    strategy: "Regression selection + prioritization; automated smoke + manual exploratory.",
    entryCriteria: "Build deployed; environment healthy; test data ready; impact analysis complete.",
    exitCriteria: "100% High priority pass; Medium ≥95%; no Sev-1/2; reports finalized.",
    envTools: "Chrome/Firefox/Safari/Edge; Playwright/Cypress/Selenium; Jenkins/GitHub Actions; Lighthouse/Axe; DevTools/Charles.",
    testData: "Guest, logged-in, first-time, returning; locales; valid/invalid emails; feature flags on/off.",
    risks: "CMS drift; 3rd-party flakiness; CDN cache; personalization variance.",
    perf: "FCP ≤ 2.0s; LCP ≤ 2.5s; CLS ≤ 0.1; INP/TBT within thresholds.",
    reporting: "Daily summary; pass/fail trend; defects; perf/accessibility deltas; final report + artifacts."
  },
  pages: [
    {
      name: "Home",
      automation: {
        automate: [
          "Header/navigation links resolve (200)",
          "Hero CTA flow",
          "Search query → results",
          "Cookie consent persistence",
          "Footer legal links",
          "Newsletter validations",
          "Analytics beacons",
          "Responsive checks"
        ],
        manual: [
          "Visual polish & content",
          "Carousel micro-interactions",
          "Personalization variants",
          "Accessibility spot checks"
        ]
      },
      cases: [
        {id:"HP-001", priority:"High", type:"Automated", title:"Home loads without critical errors", steps:["Open '/'","Verify 200","No Sev-1 in console"], expected:"Page renders; no critical errors"},
        {id:"HP-005", priority:"High", type:"Automated", title:"Primary hero CTA works", steps:["Locate hero CTA","Click","Wait navigation"], expected:"Target page loads"}
      ]
    },
    {
      name: "Plan",
      automation: {
        automate: [
          "Plan cards pricing & features",
          "Select plan CTA → sign-up",
          "Promo code validation",
          "Currency/locale switch",
          "Analytics events"
        ],
        manual: [
          "Compare-table readability",
          "Discount edge cases",
          "A/B variant visual QA"
        ]
      },
      cases: [
        {id:"PL-001", priority:"High", type:"Automated", title:"Plans render with metadata", steps:["Open '/plans'","Collect cards","Check name/price/features"], expected:"All visible plans have correct fields"}
      ]
    },
    {
      name: "Manage",
      automation: {
        automate: [
          "Dashboard loads (auth user)",
          "Update profile",
          "Change password validations",
          "Subscription status",
          "Logout flow"
        ],
        manual: [
          "Permissions-driven UI",
          "Partially onboarded accounts",
          "Verification UX"
        ]
      },
      cases: [
        {id:"MG-001", priority:"High", type:"Automated", title:"Dashboard renders for authenticated user", steps:["Login","Open '/manage'","Wait widgets"], expected:"Widgets visible; no auth errors"}
      ]
    }
  ]
};

let state = null;

// Initialize: load from localStorage or data.json fallback
async function init() {
  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      state = JSON.parse(local);
    } else {
      // attempt to fetch data.json (works under HTTP/HTTPS; file:// may block)
      const resp = await fetch('data.json').catch(() => null);
      if (resp && resp.ok) {
        state = await resp.json();
      } else {
        state = structuredClone(defaultData);
      }
      persist();
    }
  } catch (e) {
    console.warn('Failed to load state, using defaults', e);
    state = structuredClone(defaultData);
  }
  renderCommon();
  renderPagePicker();
  renderCurrentPage();
  wireEvents();
  enhancePlanSelector(); 
  updatePlanHeading(state?.metadata?.selectedPlan || "");
    // -------- Reset test plan selection on startup --------
  if (state?.metadata?.selectedPlan) {
    delete state.metadata.selectedPlan; // clear old remembered value
    persist();
  }
  resetPlanSelectorUI();    // reset dropdown & label text
  updatePlanHeading("");    // clear "for Regression Testing – X"
  renderBuildRef();
  wireBuildRef();
  renderSectionTitles();
  wireTitleEditing();



}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// -------- Common Notes --------
function renderCommon(){
  const c = state.common;
  document.getElementById('purposeScope').value = c.purposeScope || "";
  document.getElementById('assumptions').value = c.assumptions || "";
  document.getElementById('strategy').value = c.strategy || "";
  document.getElementById('entryCriteria').value = c.entryCriteria || "";
  document.getElementById('exitCriteria').value = c.exitCriteria || "";
  document.getElementById('envTools').value = c.envTools || "";
  document.getElementById('testData').value = c.testData || "";
  document.getElementById('risks').value = c.risks || "";
  document.getElementById('perf').value = c.perf || "";
  document.getElementById('reporting').value = c.reporting || "";
}

function saveCommon(){
  ensureLayout();
  state.layout.sections.forEach(sec => {
    const ta = document.getElementById('sec_' + sec.key);
    if (!ta) return;
    const val = ta.value.trim();
    if (sec.builtIn) state.common[sec.key] = val;
    else state.custom[sec.key] = val;
  });
  persist();
  alert('Plan saved.');
}
function wirePageEditors(page, editing){
  if (!editing) return;

  // Automate / Manual lists (one item per line)
  const autoTA = document.getElementById('mod_auto');
  const manualTA = document.getElementById('mod_manual');

  const toList = (v) => v.split('\n').map(s=>s.trim()).filter(Boolean);

  if (autoTA){
    autoTA.addEventListener('input', () => {
      page.automation.automate = toList(autoTA.value);
      persist();
    });
  }
  if (manualTA){
    manualTA.addEventListener('input', () => {
      page.automation.manual = toList(manualTA.value);
      persist();
    });
  }

  // Editable table cells
  const cells = document.querySelectorAll('#pageContent td[contenteditable="true"]');
  cells.forEach(td => {
    const idx = +td.dataset.idx;
    const field = td.dataset.field;

    td.addEventListener('blur', () => {
      const val = td.textContent.trim();
      const row = page.cases[idx];
      if (!row) return;

      if (field === 'id'){
        // prevent duplicate IDs in this page
        const dup = page.cases.some((c, i) => i!==idx && c.id.toLowerCase() === val.toLowerCase());
        if (dup){
          alert('A test case with this ID already exists on this page.');
          td.textContent = row.id; // revert
          return;
        }
        row.id = val;
      } else if (field === 'steps'){
        // allow " | " or "||" or newline
        const parts = val.split(/\n|\s*\|\|\s*|\s*\|\s*/).map(s=>s.trim()).filter(Boolean);
        row.steps = parts;
      } else {
        row[field] = val;
      }

      persist();
    });
  });
}


// -------- Pages --------
function currentPageName(){
  const sel = document.getElementById('pagePicker');
  return sel.value;
}

function renderPagePicker(){
  const sel = document.getElementById('pagePicker');
  sel.innerHTML = "";
  state.pages.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.name;
    opt.textContent = p.name;
    sel.appendChild(opt);
  });
  sel.value = state.pages[0]?.name || "";
  // Update modal page list
  const casePage = document.getElementById('casePage');
  casePage.innerHTML = "";
  state.pages.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.name;
    opt.textContent = p.name;
    casePage.appendChild(opt);
  });
}

function pageByName(name){
  return state.pages.find(p => p.name === name);
}

function renderCurrentPage(){
  const name = currentPageName();
  const page = pageByName(name);
  const wrap = document.getElementById('pageContent');
  if (!page){ wrap.innerHTML = "<p class='muted'>No page selected.</p>"; return; }

  const editing = document.getElementById('pages')?.classList.contains('edit-mode');

  const leftBlock = editing
    ? `
      <h2>${escapeHtml(page.name)} — Automated Test Coverage </h2>
      <textarea id="mod_auto" rows="8">${escapeHtml((page.automation.automate||[]).join('\n'))}</textarea>
    `
    : `
      <h2>${escapeHtml(page.name)} — Automated Test Coverage </h2>
      <ul>${(page.automation.automate||[]).map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
    `;

  const rightBlock = editing
    ? `
      <h2>${escapeHtml(page.name)} — Manual Test Coverage </h2>
      <textarea id="mod_manual" rows="8">${escapeHtml((page.automation.manual||[]).join('\n'))}</textarea>
    `
    : `
      <h2>${escapeHtml(page.name)} — Manual Test Coverage</h2>
      <ul>${(page.automation.manual||[]).map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
    `;

  wrap.innerHTML = `
    <div class="grid">
      <div class="panel">${leftBlock}</div>
      <div class="panel">${rightBlock}</div>
    </div>

    <div class="panel">
      <h2>${escapeHtml(page.name)} — Test Case Matrix</h2>
      <table>
        <thead>
          <tr><th>ID</th><th>Priority</th><th>Type</th><th>Title</th><th>Steps</th><th>Expected</th></tr>
        </thead>
        <tbody>
          ${(page.cases||[]).map((c, i) => `
            <tr>
              <td class="mono" ${editing?'contenteditable="true"':''} data-idx="${i}" data-field="id">${escapeHtml(c.id)}</td>
              <td ${editing?'contenteditable="true"':''} data-idx="${i}" data-field="priority">${escapeHtml(c.priority)}</td>
              <td ${editing?'contenteditable="true"':''} data-idx="${i}" data-field="type">${escapeHtml(c.type)}</td>
              <td ${editing?'contenteditable="true"':''} data-idx="${i}" data-field="title">${escapeHtml(c.title)}</td>
              <td ${editing?'contenteditable="true"':''} data-idx="${i}" data-field="steps">${escapeHtml((c.steps||[]).join(' | '))}</td>
              <td ${editing?'contenteditable="true"':''} data-idx="${i}" data-field="expected">${escapeHtml(c.expected)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  wirePageEditors(page, editing);
}


// -------- Add/Edit --------
function openPageModal(){
  const dlg = document.getElementById('pageModal');
  document.getElementById('pageName').value = "";
  dlg.showModal();
}
function savePageFromModal(e){
  e.preventDefault();
  const name = document.getElementById('pageName').value.trim();
  if (!name) return;
  if (state.pages.some(p => p.name.toLowerCase() === name.toLowerCase())){
    alert('Page already exists.');
    return;
  }
  state.pages.push({
    name,
    automation: { automate: [], manual: [] },
    cases: []
  });
  persist();
  renderPagePicker();
  document.getElementById('pageModal').close();
  alert('Page added: ' + name);
}

function openCaseModal(){
  const dlg = document.getElementById('caseModal');
  // default to current page
  document.getElementById('casePage').value = currentPageName();
  document.getElementById('caseId').value = "";
  document.getElementById('casePriority').value = "High";
  document.getElementById('caseType').value = "Automated";
  document.getElementById('caseTitle').value = "";
  document.getElementById('caseSteps').value = "";
  document.getElementById('caseExpected').value = "";
  dlg.showModal();
}
function saveCaseFromModal(e){
  e.preventDefault();
  const pageName = document.getElementById('casePage').value;
  const page = pageByName(pageName);
  const tc = {
    id: document.getElementById('caseId').value.trim(),
    priority: document.getElementById('casePriority').value,
    type: document.getElementById('caseType').value,
    title: document.getElementById('caseTitle').value.trim(),
    steps: document.getElementById('caseSteps').value.split('\n').map(s=>s.trim()).filter(Boolean),
    expected: document.getElementById('caseExpected').value.trim()
  };
  if (!tc.id || !tc.title){ alert('ID and Title are required.'); return; }
  // prevent duplicate IDs within a page
  if (page.cases.some(c => c.id.toLowerCase() === tc.id.toLowerCase())){
    alert('A test case with this ID already exists on ' + pageName);
    return;
  }
  page.cases.push(tc);
  persist();
  if (currentPageName() === pageName) renderCurrentPage();
  document.getElementById('caseModal').close();
  alert('Test case added to ' + pageName);
}

// -------- Export --------
function exportPlanCsv() {
  const rows = [];

  // Header row
  rows.push(["Field", "Value"]);

  const META_LABELS = {
    version: "Version",
    generatedOn: "Generated On",
    owner: "Owner",
    buildRef: "Build Reference"
  };

  // Metadata
  Object.entries(state.metadata).forEach(([key, val]) => {
    const label = META_LABELS[key] || capitalize(key);
    rows.push([label, val || ""]);
  });

  // Blank line between sections (optional)
  rows.push(["", ""]);

  // Common sections
  Object.entries(state.common).forEach(([key, val]) => {
    const label = DEFAULT_TITLES[key] || capitalize(key);
    rows.push([label, val || ""]);
  });

  const csv = rows
    .map(r => r.map(v => `"${String(v).replaceAll('"','""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  download(url, "test_plan.csv");
}

function capitalize(str = "") {
  return str
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, c => c.toUpperCase())
    .trim();
}


function exportCasesCsv() {
  const rows = [['Page','ID','Priority','Type','Title','Steps','Expected']];

  state.pages.forEach(p => {
    p.cases.forEach(c => {
      rows.push([
        p.name, c.id, c.priority, c.type,
        c.title, (c.steps || []).join(' || '), c.expected
      ]);
    });
  });

  const csv = rows.map(r =>
    r.map(v => `"${String(v).replaceAll('"','""')}"`).join(',')
  ).join('\n');

  const blob = new Blob([csv], { type:'text/csv' });
  const url = URL.createObjectURL(blob);
  download(url, 'test_cases.csv');
}


function download(url, filename){
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toggleEditModules(){
  const pagesCard = document.getElementById('pages');
  const on = !pagesCard.classList.contains('edit-mode');
  pagesCard.classList.toggle('edit-mode', on);

  const btn = document.getElementById('editModulesBtn');
  if (btn) btn.textContent = on ? "✅ Done Editing" : "✏️ Edit Modules";

  renderCurrentPage(); // <-- refresh to switch between view/edit UIs
}

// -------- Utils --------
function wireEvents(){
  document.getElementById('saveCommonBtn').addEventListener('click', saveCommon);
  document.getElementById('pagePicker').addEventListener('change', renderCurrentPage);

  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };

  // Module toolbar buttons
  bind('addPageBtn_modules', openPageModal);
  bind('addCaseBtn_modules', openCaseModal);
  bind('restoreModulesBtn', restoreHiddenBuiltIns); // optional restore action
  bind('editModulesBtn', toggleEditModules);
  bind('gotoTestSuiteBtn', scrollToTestSuite);
  bind('aiEditAllBtn', aiEditAllSections);


  // Topbar actions
  document.getElementById('exportPlanCsvBtn').addEventListener('click', exportPlanCsv);
  document.getElementById('exportCasesCsvBtn').addEventListener('click', exportCasesCsv);
  document.getElementById('printBtn').addEventListener('click', () => window.print());
  document.getElementById('editLayoutBtn').addEventListener('click', toggleEditLayout);
  document.getElementById('addSectionBtn').addEventListener('click', openAddSectionModal);
  document.getElementById('createSectionBtn').addEventListener('click', createSectionFromModal);
  document.getElementById('restoreBuiltInsBtn').addEventListener('click', restoreHiddenBuiltIns);

  document.getElementById('savePage').addEventListener('click', savePageFromModal);
  document.getElementById('saveCase').addEventListener('click', saveCaseFromModal);
}

function scrollToTestSuite() {
  const target =
    document.getElementById('testSuiteSection') ||
    document.getElementById('pages') ||
    document.getElementById('testSuite');

  if (!target) return;

  // how tall is the top header / navbar?
  const header = document.querySelector('.topbar');
  const headerHeight = header ? header.offsetHeight + 16 : 16; // +16px padding

  // element position relative to the document
  const targetTop = target.getBoundingClientRect().top + window.scrollY;

  // scroll so the section starts just under the header
  window.scrollTo({
    top: targetTop - headerHeight,
    behavior: 'smooth'
  });
}


// -------- Enhanced Plan Selector (nested dropdown) --------
function enhancePlanSelector(){
  const root = document.querySelector('.menu-select');
  if (!root) return;

  const trigger = root.querySelector('.menu-trigger');
  const current = root.querySelector('.menu-current');
  const hidden  = document.querySelector(root.dataset.targetInput);

  // open/close logic
  function open(){ root.setAttribute('aria-expanded','true'); trigger.setAttribute('aria-expanded','true'); }
  function close(){
    root.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-expanded','false');
    root.querySelectorAll('.has-submenu').forEach(n => n.setAttribute('aria-expanded','false'));
  }

  trigger.addEventListener('click', (e) => {
    const expanded = root.getAttribute('aria-expanded') === 'true';
    expanded ? close() : open();
  });

  // submenu toggling
  root.querySelectorAll('.has-submenu > .menu-link').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const parent = e.currentTarget.closest('.has-submenu');
      const isOpen = parent.getAttribute('aria-expanded') === 'true';
      root.querySelectorAll('.has-submenu').forEach(n => n.setAttribute('aria-expanded','false'));
      parent.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });
  });

  // picking a value
  root.querySelectorAll('[data-value]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const val = e.currentTarget.getAttribute('data-value');
      const label = e.currentTarget.getAttribute('data-label') || e.currentTarget.textContent.trim();
      hidden.value = val;
      current.textContent = label;
      close();

      // Save selected plan into state
      state.metadata.selectedPlan = val;
      persist();
      updatePlanHeading(val);     // ✅ update H1
    });
  });

  // click-away
  document.addEventListener('click', (e) => {
    if (!root.contains(e.target)) close();
  });

  // keyboard support
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { close(); trigger.focus(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target === trigger){
      e.preventDefault(); const expanded = root.getAttribute('aria-expanded') === 'true';
      expanded ? close() : open();
    }
  });
}

// -------- Editable section titles --------

// default titles (fallbacks)
const DEFAULT_TITLES = {
  purposeScope: "Purpose & Scope",
  assumptions: "Assumptions",
  strategy: "Strategy",
  entryCriteria: "Entry Criteria",
  exitCriteria: "Exit Criteria",
  envTools: "Environments & Tools",
  testData: "Test Data",
  risks: "Risks & Mitigations",
  perf: "Performance Baseline",
  reporting: "Reporting & Deliverables"
};

function renderSectionTitles(){
  // ensure container object exists
  state.commonTitles = state.commonTitles || {};
  document.querySelectorAll('.editable-title[data-key]').forEach(h => {
    const key = h.getAttribute('data-key');
    const label = state.commonTitles[key] || DEFAULT_TITLES[key] || h.textContent.trim();
    h.textContent = label;
  });
}

function wireTitleEditing(){
  document.querySelectorAll('.editable-title[data-key]').forEach(h => {
    h.addEventListener('dblclick', () => beginEdit(h));
    // small helper on Enter/Escape
    h.addEventListener('keydown', (e) => {
      if (h.getAttribute('contenteditable') !== 'true') return;
      if (e.key === 'Enter'){
        e.preventDefault();
        endEdit(h, /*save*/true);
      } else if (e.key === 'Escape'){
        e.preventDefault();
        endEdit(h, /*save*/false);
      }
    });
    h.addEventListener('blur', () => {
      if (h.getAttribute('contenteditable') === 'true') endEdit(h, /*save*/true);
    });
  });

  function beginEdit(el){
    el.setAttribute('contenteditable','true');
    // place caret at end
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges(); sel.addRange(range);
    el.focus();
  }

  function endEdit(el, save){
    const key = el.getAttribute('data-key');
    el.removeAttribute('contenteditable');
    const clean = el.textContent.trim().replace(/\s+/g,' ').slice(0, 120); // limit length
    if (save && clean){
      state.commonTitles[key] = clean;
      el.textContent = clean;
      persist();
    } else {
      // revert to last saved/default
      el.textContent = state.commonTitles[key] || DEFAULT_TITLES[key] || "";
    }
  }
}

// ---------- Layout helpers ----------
function ensureLayout(){
  state.layout = state.layout || { sections: [] };
  state.custom = state.custom || {};
  const have = new Set(state.layout.sections.map(s => s.key));
  // ensure built-ins exist once
  const defaults = [
    { key:"purposeScope", title:"Purpose & Scope", rows:4, builtIn:true, visible:true },
    { key:"assumptions",  title:"Assumptions", rows:4, builtIn:true, visible:true },
    { key:"strategy",     title:"Strategy", rows:3, builtIn:true, visible:true },
    { key:"entryCriteria",title:"Entry Criteria", rows:3, builtIn:true, visible:true },
    { key:"exitCriteria", title:"Exit Criteria", rows:3, builtIn:true, visible:true },
    { key:"envTools",     title:"Environments & Tools", rows:3, builtIn:true, visible:true },
    { key:"testData",     title:"Test Data", rows:3, builtIn:true, visible:true },
    { key:"risks",        title:"Risks & Mitigations", rows:3, builtIn:true, visible:true },
    { key:"perf",         title:"Performance Baseline", rows:2, builtIn:true, visible:true },
    { key:"reporting",    title:"Reporting & Deliverables", rows:2, builtIn:true, visible:true },
  ];
  defaults.forEach(d => { if (!have.has(d.key)) state.layout.sections.push(d); });
}

function renderCommon(){
  ensureLayout();
  const grid = document.getElementById('commonGrid');
  grid.innerHTML = "";

  const sections = state.layout.sections.filter(s => s.visible !== false);
  sections.forEach((sec, idx) => {
    const value = sec.builtIn ? (state.common[sec.key] || "") : (state.custom[sec.key] || "");
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.dataset.key = sec.key;

    panel.innerHTML = `
      <h2 class="editable-title" data-key="${escapeHtml(sec.key)}">${escapeHtml(sec.title)}</h2>
      <textarea id="sec_${escapeHtml(sec.key)}" rows="${sec.rows}">${escapeHtml(value)}</textarea>
      <div class="panel-tools">
        <button class="tool-btn tool-muted" data-act="up"    title="Move up">↑</button>
        <button class="tool-btn tool-muted" data-act="down"  title="Move down">↓</button>
        <button class="tool-btn"            data-act="rename" title="Rename">Rename</button>
        <button class="tool-btn"            data-act="rows"   title="Rows">Rows</button>
        <button class="tool-btn tool-danger" data-act="delete" title="${sec.builtIn ? 'Hide' : 'Delete'}">${sec.builtIn ? 'Hide' : 'Delete'}</button>
      </div>
    `;
    grid.appendChild(panel);

    // input change -> persist
    const ta = panel.querySelector('textarea');
    ta.addEventListener('input', () => {
      if (sec.builtIn) state.common[sec.key] = ta.value;
      else state.custom[sec.key] = ta.value;
      persist();
    });

    // tools
    panel.querySelector('.panel-tools').addEventListener('click', (e) => {
      const btn = e.target.closest('button'); if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'rename') {
        const name = prompt('Section title:', sec.title);
        if (name && name.trim()){
          sec.title = name.trim();
          persist(); renderCommon();
        }
      } else if (act === 'rows') {
        const r = parseInt(prompt('Rows (2-12):', String(sec.rows||3)), 10);
        if (!isNaN(r) && r >= 2 && r <= 12) {
          sec.rows = r; persist(); renderCommon();
        }
      } else if (act === 'delete') {
        if (sec.builtIn){
          sec.visible = false; // hide built-ins (non-destructive)
        } else {
          // delete custom: remove content and section
          delete state.custom[sec.key];
          state.layout.sections = state.layout.sections.filter(s => s.key !== sec.key);
        }
        persist(); renderCommon();
      } else if (act === 'up' || act === 'down') {
        const i = state.layout.sections.findIndex(s => s.key === sec.key);
        const j = act === 'up' ? i - 1 : i + 1;
        if (j >= 0 && j < state.layout.sections.length){
          const tmp = state.layout.sections[i];
          state.layout.sections[i] = state.layout.sections[j];
          state.layout.sections[j] = tmp;
          persist(); renderCommon();
        }
      }
    });
  });
}

function toggleEditLayout(){
  const card = document.getElementById('common');
  const on = !card.classList.contains('edit-mode');
  card.classList.toggle('edit-mode', on);
  // Optional tooltip
  document.getElementById('editLayoutBtn').textContent = on ? '✅ Done Editing' : '✏️ Edit Layout';
}

function openAddSectionModal(){
  document.getElementById('addSectionTitle').value = "";
  document.getElementById('addSectionRows').value = "3";
  document.getElementById('addSectionModal').showModal();
}

function createSectionFromModal(e){
  e.preventDefault();
  const title = document.getElementById('addSectionTitle').value.trim();
  const rows  = parseInt(document.getElementById('addSectionRows').value, 10) || 3;
  if (!title) return;
  const key = 'custom_' + Math.random().toString(36).slice(2,9);
  state.layout.sections.push({ key, title, rows, builtIn:false, visible:true });
  state.custom[key] = "";
  persist();
  document.getElementById('addSectionModal').close();
  renderCommon();
}


// -------- Plan heading helper --------
function updatePlanHeading(value){
  const el = document.getElementById('planHeading');
  if (!el) return;

  // If nothing is selected → show nothing (default)
  if (!value || value === "" || value === "default") {
    el.textContent = ""; // keeps heading as "Test Plan"
    return;
  }

  const PLAN_HEADING = {
    reg_unit: "Regression Testing – Unit",
    reg_partial: "Regression Testing – Partial",
    reg_full: "Regression Testing – Full",
    smoke_qa : "Smoke Testing – QA",
    smoke_stage : "Smoke Testing – Stage",
    smoke_uat : "Smoke Testing – UAT",
    smoke_live : "Smoke Testing – Live",
    unit_testing: "Unit Testing",
    integration_testing: "Integration Testing",
    performance_testing: "Performance Testing",
    component_testing: "Component Testing",
    smoke_testing: "Smoke Testing",
    uat: "UAT (User Acceptance Testing)",
    db_testing: "DB Testing",
    api_testing: "API Testing"
  };

  const label = PLAN_HEADING[value];
  el.textContent = label ? `for ${label}` : "";
}

function resetPlanSelectorUI(){
  // hidden input (if you’re using it)
  const hidden = document.getElementById('testPlanValue');
  if (hidden) hidden.value = "";

  // custom nested menu label
  const current = document.querySelector('.menu-select .menu-current');
  if (current) current.textContent = "Select Your Test Plan";

  // native <select> fallback
  const native = document.getElementById('testPlanSelect');
  if (native) native.selectedIndex = 0; // first option: "Select Your Test Plan"
}
// -------- AI: Edit all sections with one click --------
async function aiEditAllSections() {
  const btn = document.getElementById('aiEditAllBtn');
  if (!btn) return;

  ensureLayout();

  const planType = document.getElementById('testPlanValue')?.value || "";
  const buildRef = document.getElementById('buildRef')?.value || "";

  const sections = state.layout.sections.filter(s => s.visible !== false);
  if (!sections.length) {
    alert('No sections to edit.');
    return;
  }

  const confirmRun = confirm(
    'All visible sections in the Test Plan will be updated by AI.\n\n' +
    'Existing text will be rewritten or expanded by AI.\n' +
    'Do you want to continue?'
  );
  if (!confirmRun) return;

  btn.disabled = true;
  btn.classList.add('is-busy');
  const originalLabel = btn.textContent;
  btn.textContent = 'Editing with AI…';

  try {
    for (const sec of sections) {
      const textarea = document.getElementById('sec_' + sec.key);
      if (!textarea) continue;

      const originalText = textarea.value;
      const sectionLabel = sec.title || DEFAULT_TITLES[sec.key] || sec.key;

      textarea.dataset.originalText = originalText;
      textarea.value = originalText
        ? originalText + '\n\n[AI is improving this section…]'
        : '[AI is generating this section…]';

      try {
        const res = await fetch(`${API_BASE}/api/ai-edit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            section: sectionLabel,
            planType,
            text: originalText || ""
          })
        });

        const data = await res.json();
        if (data && data.improved) {
          textarea.value = data.improved;
          if (sec.builtIn) state.common[sec.key] = data.improved;
          else state.custom[sec.key] = data.improved;
        } else {
          textarea.value = originalText;
        }
      } catch (err) {
        console.error('AI error for section', sec.key, err);
        textarea.value = originalText;
      }
    }

    persist();
    alert('All visible sections have been updated by AI (where possible).');
  } finally {
    btn.disabled = false;
    btn.classList.remove('is-busy');
    btn.textContent = originalLabel;
  }
}


// -------- Render Build Ref helper --------
function renderBuildRef(){
  const el = document.getElementById('buildRef');
  if (!el) return;
  el.value = state?.metadata?.buildRef || "";
}

function wireBuildRef(){
  const el = document.getElementById('buildRef');
  if (!el) return;
  el.addEventListener('input', () => {
    state.metadata.buildRef = el.value.trim();
    persist();
  });
}
// -------- Restore Hidden BuiltIns Helper --------
function restoreHiddenBuiltIns(){
  ensureLayout();
  state.layout.sections.forEach(s => { if (s.builtIn) s.visible = true; });
  persist();
  renderCommon();
}

// simple escaping
function escapeHtml(str=''){
  return String(str)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#39;');
}

init();
