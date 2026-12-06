"use strict";

const root = document.documentElement;
const themeSamples = document.querySelectorAll("[data-theme-sample]");
const themeCaptions = document.querySelectorAll("[data-theme-caption]");
const status = document.querySelector("#preview-status");
const themeColor = document.querySelector('meta[name="theme-color"]');
const themeChoices = [...document.querySelectorAll("[data-theme-choice]")];
const english = root.lang === "en";
const tr = (zh, en) => english ? en : zh;
const touchInput = window.matchMedia("(hover: none)");
const themeNames = english
  ? { zhibai: "White Space", qinghe: "Green Grain", moxu: "Ink Ledger" }
  : { zhibai: "知白", qinghe: "青禾", moxu: "墨序" };
const themeColors = { zhibai: "#f6f3ea", qinghe: "#edf4e9", moxu: "#19282e" };
const themeKey = "resume-one-site-theme";
let selectedTheme = root.dataset.siteTheme;
let requestedTheme = selectedTheme;
let displayedTheme;
let restoreTimer;
let previewTimer;
const themeSample = document.querySelector("#theme-sample");
const sampleCaption = document.querySelector("#theme-sample-caption");
const motionImage = document.querySelector("#theme-motion-image");
const motionCaption = document.querySelector("#theme-motion-caption");
const motionToggle = document.querySelector("#theme-motion-toggle");
const stillImage = motionImage.getAttribute("src");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const decodedSamples = new Map();
for (const theme of Object.keys(themeNames)) {
  const images = [...document.querySelectorAll(`[data-sheet="${theme}"]`)];
  const decoding = Promise.all(images.map(image => image.decode())).then(() => true, () => false);
  decodedSamples.set(theme, decoding);
}

function showThemeMotion(play) {
  if (play === !motionImage.hidden) return;
  motionImage.src = play ? motionImage.dataset.animation : stillImage;
  motionImage.hidden = !play;
  themeSample.hidden = play;
  motionCaption.hidden = !play;
  sampleCaption.hidden = play;
  motionToggle.setAttribute("aria-expanded", String(play));
  motionToggle.textContent = play ? tr("返回主题样张", "Back to theme samples") : tr("播放切换演示", "Play theme walkthrough");
}

motionToggle.hidden = false;
motionToggle.addEventListener("click", () => showThemeMotion(motionImage.hidden));
reduceMotion.addEventListener("change", ({ matches }) => {
  if (matches) showThemeMotion(false);
});

async function showTheme(theme) {
  clearTimeout(previewTimer);
  clearTimeout(restoreTimer);
  requestedTheme = theme;
  if (!await decodedSamples.get(theme) || requestedTheme !== theme || displayedTheme === theme) return;
  if (displayedTheme && (displayedTheme === "moxu") !== (theme === "moxu")) {
    root.classList.add("palette-instant");
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("palette-instant")));
  }
  displayedTheme = theme;
  root.dataset.siteTheme = theme;
  themeColor.content = themeColors[theme];
  for (const sheet of themeSamples) {
    sheet.dataset.visibleTheme = theme;
    sheet.setAttribute("aria-label", tr(`林清和的示例简历，${themeNames[theme]}主题的 PDF 首页节选`,
      `Alex Morgan’s sample résumé, from the first PDF page in the ${themeNames[theme]} theme`));
  }
  for (const caption of themeCaptions) caption.textContent = themeNames[theme];
}

function syncThemeChoices() {
  for (const button of themeChoices) {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === selectedTheme));
  }
}

for (const button of themeChoices) {
  const theme = button.dataset.themeChoice;
  button.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(restoreTimer);
    clearTimeout(previewTimer);
    // Filter a passing pointer without delaying a deliberate preview. Keep the
    // decoded sheets mounted so a fast change never exposes an empty image.
    previewTimer = setTimeout(() => showTheme(theme), 40);
  });
  button.addEventListener("pointerleave", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(previewTimer);
    // Keep the preview while the pointer crosses a gap between choices.
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(() => showTheme(selectedTheme), 120);
  });
  button.addEventListener("click", () => {
    selectedTheme = theme;
    syncThemeChoices();
    showThemeMotion(false);
    showTheme(theme);
    status.textContent = tr(`已选择${themeNames[theme]}主题`, `${themeNames[theme]} applied`);
    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // The choice remains active for the current page.
    }
  });
}
syncThemeChoices();
showTheme(selectedTheme);
window.addEventListener("pageshow", () => showTheme(selectedTheme));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && requestedTheme !== selectedTheme) showTheme(selectedTheme);
});

const editor = document.querySelector(".demo-window");
const paper = editor.querySelector("#demo-paper");
const jsonView = editor.querySelector("#demo-json");
const source = editor.querySelector("#demo-source");
const highlight = editor.querySelector("#demo-highlight");
const guide = document.querySelector(".demo-guide");
const note = document.querySelector("#demo-guide-note");
const modeButtons = [...editor.querySelectorAll("[data-demo-mode]")];
const steps = [...guide.querySelectorAll("[data-demo-step]")];
const themeRail = editor.querySelector(".demo-theme-rail");
const experience = editor.querySelector("#demo-experience");
const toggle = editor.querySelector("#demo-edit-toggle");
const form = editor.querySelector("#demo-form");
const job = editor.querySelector("#demo-job");
const company = editor.querySelector("#demo-company");
const state = editor.querySelector("#demo-state");
let resume = JSON.parse(source.value);

function markActive(buttons, selectedButton) {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button === selectedButton));
}

function displayForm(open) {
  open = open && !state.hasAttribute("data-invalid");
  form.inert = !open;
  toggle.setAttribute("aria-expanded", String(open));
}

function displayMode(mode) {
  const sourceMode = mode === "source";
  editor.dataset.mode = mode;
  markActive(modeButtons, modeButtons.find(button => button.dataset.demoMode === mode));
  themeRail.inert = sourceMode;
  paper.hidden = sourceMode;
  jsonView.hidden = !sourceMode;
  displayForm(false);
  if (sourceMode) {
    highlight.scrollTop = source.scrollTop;
    if (!touchInput.matches) source.focus({ preventScroll: true });
  }
}

function paintSource() {
  const fragment = document.createDocumentFragment();
  const tokens = /"(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  let offset = 0;
  for (const match of source.value.matchAll(tokens)) {
    fragment.append(source.value.slice(offset, match.index));
    const token = document.createElement("span");
    token.className = match[0].startsWith('"')
      ? (match[0].endsWith(":") ? "demo-key" : "demo-string")
      : "demo-literal";
    token.textContent = match[0];
    fragment.append(token);
    offset = match.index + match[0].length;
  }
  fragment.append(source.value.slice(offset), "\n");
  highlight.replaceChildren(fragment);
  highlight.scrollTop = source.scrollTop;
}

function paintPaper() {
  const basics = resume.basics;
  const work = resume.work?.[0];
  const skill = resume.skills?.[0];
  const text = value => typeof value === "string" ? value : "";
  const join = (values, separator) => values.map(text).filter(Boolean).join(separator);
  const fields = {
    ...basics,
    location: join([basics?.location?.city, basics?.location?.countryCode], ", "),
    position: work?.position,
    company: work?.name,
    range: join([work?.startDate, work?.endDate], " – "),
    workSummary: work?.summary,
    skillName: skill?.name,
    skillKeywords: Array.isArray(skill?.keywords) ? join(skill.keywords, " · ") : "",
  };
  for (const field of paper.querySelectorAll("[data-resume-field]")) {
    field.textContent = text(fields[field.dataset.resumeField]);
  }
  job.value = text(fields.position);
  company.value = text(fields.company);
}

function readSource() {
  paintSource();
  try {
    const next = JSON.parse(source.value);
    if (!next || typeof next !== "object" || Array.isArray(next)) throw new Error("Object required");
    resume = next;
    state.removeAttribute("data-invalid");
    toggle.disabled = false;
    state.textContent = tr("网页演示 · 修改仅保存在本页", "Web demo · Changes stay on this page");
    paintPaper();
  } catch {
    state.dataset.invalid = "";
    toggle.disabled = true;
    displayForm(false);
    state.textContent = tr("JSON 格式有误 · 保留上一次有效预览", "Invalid JSON · Showing the last valid preview");
  }
}

function writeWork(key, value) {
  if (!Array.isArray(resume.work)) resume.work = [];
  if (!resume.work[0] || typeof resume.work[0] !== "object" || Array.isArray(resume.work[0])) resume.work[0] = {};
  resume.work[0][key] = value;
  source.value = JSON.stringify(resume, null, 2);
  readSource();
}

const notes = {
  source: tr("编辑姓名、职位或机构，再切回预览看变化。桌面版使用 ⌘ / 或 Ctrl /，也支持 JSON Resume Schema 校验。", "Edit the name, position or company, then switch back to preview. The desktop app supports ⌘ / or Ctrl / and validates against JSON Resume Schema."),
  paper: tr("点击工作经历打开表单。点击框外收起，修改会保留。", "Click Experience to open the form. Click outside to close it and keep your edits."),
  themes: tr("把鼠标移到知白、青禾或墨序上。移开恢复已选主题，点击后才应用。", "Hover over White Space, Green Grain or Ink Ledger. Move away to restore the selected theme, or click to keep it."),
};

const touchNotes = {
  source: tr("改一个名字或职位，再点预览查看效果。", "Change a name or job title, then tap Preview to see the result."),
  paper: tr("在工作经历的表单里修改职位，纸面会立即更新。", "Change the job title in the Experience form to see the page update."),
  themes: tr("轻点知白、青禾或墨序，样张和页面配色会一起改变。", "Tap White Space, Green Grain or Ink Ledger to change the layout and page colors."),
};

function showDemoNote(step) {
  note.textContent = (touchInput.matches ? touchNotes : notes)[step];
}

showDemoNote("paper");
for (const button of steps) {
  button.addEventListener("click", () => {
    const step = button.dataset.demoStep;
    markActive(steps, button);
    showDemoNote(step);
    displayMode(step === "source" ? "source" : "paper");
    if (step === "themes") {
      themeRail.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    }
  });
}
for (const button of modeButtons) {
  button.addEventListener("click", () => {
    const mode = button.dataset.demoMode;
    const step = mode === "source" ? "source" : "paper";
    markActive(steps, steps.find(choice => choice.dataset.demoStep === step));
    showDemoNote(step);
    displayMode(mode);
  });
}
document.addEventListener("click", event => {
  if (!form.inert) {
    if (!form.contains(event.target)) displayForm(false);
  } else if (!paper.hidden && experience.contains(event.target)) {
    displayForm(true);
  }
});
editor.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key === "/") {
    event.preventDefault();
    const to = editor.dataset.mode === "source" ? "paper" : "source";
    const button = modeButtons.find(choice => choice.dataset.demoMode === to);
    button.click();
    if (to === "paper") button.focus({ preventScroll: true });
  } else if (event.key === "Escape" && !form.inert) {
    displayForm(false);
    toggle.focus({ preventScroll: true });
  }
});
job.addEventListener("input", () => writeWork("position", job.value));
company.addEventListener("input", () => writeWork("name", company.value));
source.addEventListener("input", readSource);
source.addEventListener("scroll", () => { highlight.scrollTop = source.scrollTop; });
readSource();

const masthead = document.querySelector(".masthead");
const mastheadInner = masthead.querySelector(".masthead-inner");
const navigation = masthead.querySelector("nav");
const mobileMenu = masthead.querySelector(".mobile-menu");
const mobileMenuPanel = mobileMenu.querySelector(".mobile-menu-panel");
const languagePicker = document.querySelector(".language-picker");
const footer = languagePicker.parentElement;
const workspace = editor.querySelector(".demo-workspace");
const moduleRail = editor.querySelector(".demo-module-rail");
const mobileModules = editor.querySelector(".demo-mobile-modules");
const library = document.querySelector(".theme-library");
const themePicker = library.querySelector(".site-theme-choices");
const themeFigure = document.querySelector(".theme-motion");
const heroDemo = document.querySelector(".hero-demo-link");
const heroActions = heroDemo.parentElement;
const compact = window.matchMedia("(max-width: 38rem)");
const singleColumnThemes = window.matchMedia("(max-width: 49rem)");

function syncCompactLayout() {
  mobileMenu.open = mobileModules.open = false;
  mobileMenu.hidden = mobileModules.hidden = !compact.matches;
  if (compact.matches) {
    mobileMenuPanel.append(navigation, languagePicker);
    mobileModules.append(moduleRail);
    heroActions.prepend(heroDemo);
  } else {
    mastheadInner.append(navigation);
    footer.append(languagePicker);
    workspace.append(moduleRail);
    heroActions.append(heroDemo);
  }
}

function positionThemePicker() {
  (singleColumnThemes.matches ? themeFigure : library).prepend(themePicker);
}

compact.addEventListener("change", syncCompactLayout);
singleColumnThemes.addEventListener("change", positionThemePicker);
syncCompactLayout();
positionThemePicker();

heroDemo.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.hash !== heroDemo.hash) history.pushState(null, "", heroDemo.hash);
  steps.find(button => button.dataset.demoStep === "paper").click();
  document.querySelector(heroDemo.hash).scrollIntoView();
  if (!touchInput.matches) requestAnimationFrame(async () => {
    await Promise.allSettled(form.getAnimations().map(animation => animation.finished));
    if (!form.inert && document.activeElement === heroDemo) job.focus({ preventScroll: true });
  });
});

navigation.addEventListener("click", event => {
  if (event.target.closest("a")) mobileMenu.open = false;
});
const disclosures = [mobileMenu, mobileModules];
document.addEventListener("pointerdown", event => {
  for (const disclosure of disclosures) {
    if (disclosure.open && !disclosure.contains(event.target)) disclosure.open = false;
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const disclosure = disclosures.find(item => item.open);
  if (!disclosure) return;
  disclosure.open = false;
  disclosure.querySelector("summary").focus({ preventScroll: true });
});

const progressBar = masthead.querySelector(".reading-progress");
const chapters = [...masthead.querySelectorAll('nav a[href^="#"], #nav-download')].map(link => ({
  link,
  section: document.querySelector(link.id === "nav-download" ? "#download" : link.hash),
}));
let activeChapter;
let scrollFrame = 0;

function updateChapter() {
  scrollFrame = 0;
  const headerHeight = masthead.offsetHeight;
  const threshold = Math.max(headerHeight + 48, Math.min(window.innerHeight * 0.3, headerHeight + 180));
  const distance = root.scrollHeight - root.clientHeight;
  let nextChapter;
  for (const { link, section } of chapters) {
    if (section.getBoundingClientRect().top <= threshold) nextChapter = link;
  }
  if (distance > 0 && distance - window.scrollY < 8) nextChapter = chapters.at(-1).link;
  if (nextChapter !== activeChapter) {
    activeChapter?.removeAttribute("aria-current");
    nextChapter?.setAttribute("aria-current", "location");
    activeChapter = nextChapter;
  }
  const fraction = distance > 0 ? window.scrollY / distance : 0;
  progressBar.style.transform = `scaleX(${Math.max(0, Math.min(1, fraction))})`;
}

function scheduleChapterUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateChapter);
}

window.addEventListener("scroll", scheduleChapterUpdate, { passive: true });
window.addEventListener("resize", scheduleChapterUpdate);
window.addEventListener("pageshow", scheduleChapterUpdate);
scheduleChapterUpdate();

if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("reveal-pending");
      target.classList.add("revealed");
      reveal.unobserve(target);
    }
  }, { rootMargin: "0px 0px -4% 0px", threshold: 0.02 });
  for (const block of document.querySelectorAll("[data-reveal]")) {
    // Content already on screen must not jump back to an animation's first
    // frame when JS loads, or when returning to a scrolled page from history.
    if (block.getBoundingClientRect().top < window.innerHeight) continue;
    block.classList.add("reveal-pending");
    reveal.observe(block);
  }
  reduceMotion.addEventListener("change", ({ matches }) => {
    if (!matches) return;
    reveal.disconnect();
    for (const block of document.querySelectorAll(".reveal-pending")) block.classList.remove("reveal-pending");
  });
}
