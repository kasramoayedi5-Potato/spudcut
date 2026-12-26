// راه‌اندازی برنامه: همه‌ی بخش‌ها اینجا به هم وصل می‌شن
import './compat/writeFallback.js';
import { VERSION } from './core/version.js';
import { createState, emptyProject } from './core/state.js';
import { projectLength } from './core/timeline.js';
import * as media from './core/mediaStore.js';
import { loadProject, startAutosave } from './core/autosave.js';
import { importMedia } from './core/importer.js';
import { createAssets } from './core/assets.js';
import { createPlayer } from './player/player.js';
import { createMixer } from './player/mixer.js';
import { createTextOverlay } from './player/textOverlay.js';
import { createStageView } from './player/stageView.js';
import { createTimeline } from './timeline/timelineView.js';
import { createControls } from './ui/controls.js';
import { createMediaPanel } from './ui/mediaPanel.js';
import { createInspector } from './ui/inspector.js';
import { createStatusBar } from './ui/statusBar.js';
import { createExportDialog } from './ui/exportDialog.js';
import { createRecorder } from './ui/recorder.js';
import { createSubtitleDialog } from './ui/subtitleDialog.js';
import { createTranslateDialog } from './ui/translateDialog.js';
import { createAiDialog } from './ui/aiDialog.js';
import { createFitDialog } from './ui/fitDialog.js';
import { isActive, isHold, isText, trackType } from './core/timeline.js';
import { cleanupExportTemp } from './export/runner.js';
import { createProxyManager } from './proxy/proxyManager.js';
import { createProxyStore } from './proxy/proxyStore.js';
import { startProxyBuild } from './proxy/proxyRunner.js';
import { createTempDialog } from './ui/tempDialog.js';
import { fmtTime } from './ui/format.js';
import { toast } from './ui/toast.js';
import { createNumberBoxes } from './ui/numberBoxes.js';
import { createTabs } from './ui/tabs.js';
import { createLayoutResize } from './ui/layoutResize.js';
import { createPermissionGate } from './ui/permissionGate.js';
import { createSectionHelp } from './ui/sectionHelp.js';
import { createTour } from './ui/tour.js';
import { createThemePicker } from './ui/themes.js';
import { createSettingsDialog } from './ui/settingsDialog.js';
import './ui/report.js';
import { startIcons } from './ui/icons.js';
import { showBench } from './ui/benchDialog.js';
import { askLanguage } from './ui/langGate.js';
import { createDonateDialog } from './ui/donateDialog.js';

const $ = (id) => document.getElementById(id);

async function start() {
  $('ver').textContent = VERSION;
  startIcons();
  createThemePicker($('themeSel'));
  await askLanguage(); // بقیه‌ی کارها بعد از انتخاب زبان
  const state = createState();
  const saved = await loadProject().catch(() => null);
  if (saved && (saved.v === 1 || saved.v === 2)) state.setProject(saved);
  const assets = createAssets({ media });
  // پروکسی: نسخه‌ی سبک ویدیو برای پیش‌نمایش روان (فقط وقتی لازمه)؛ اکسپورت همیشه از فایل اصلی
  const proxyStore = createProxyStore();
  const proxy = createProxyManager({ store: proxyStore, getFile: (info) => media.fileFor(info), build: (job) => startProxyBuild(job) });
  media.setProxyResolver((info) => proxy.urlFor(info.id));

  let gateOpen = () => {};
  let timeline;
  let controls;
  const statusBar = createStatusBar({
    media,
    onGrant: async () => { await media.grantAll(); assets.ensureAll(state.getProject().media); player.refresh(); }
  });
  const stageView = createStageView({ stage: $('stage'), bg: $('bgBlur') });
  const player = createPlayer({
    video: $('vid'),
    stageView,
    state,
    media,
    mixer: createMixer(),
    textOverlay: createTextOverlay($('textLayer'), $('stage')),
    onTime: (t) => {
      timeline.setTime(t);
      $('timeLabel').textContent = `${fmtTime(t)} / ${fmtTime(projectLength(state.getProject()))}`;
    },
    onState: () => controls.refreshButtons(),
    onError: (err) => { if (err.name === 'AbortError') return; if (err.code === 'PERMISSION') media.checkAll(state.getProject().media).then(() => gateOpen()); else toast(`❌ ${err.message}`); }
  });
  timeline = createTimeline({ root: $('timeline'), state, player, assets });
  const subtitles = createSubtitleDialog({ state, media, assets });
  createInspector({ state, timeline, player, assets, onSubtitles: subtitles.open, onTranslate: createTranslateDialog({ state }).open });
  createRecorder({ button: $('btnRec'), state, player, media, assets, onSaved: () => statusBar.updateSpace() });
  $('btnAi').onclick = createAiDialog({ state, assets, player }).open;
  const fitDialog = createFitDialog({ state });

  // کشیدن روی تصویر: جابه‌جایی کلیپ ویدیوی انتخاب‌شده (برای عکس‌توی‌عکس)
  stageView.enableDrag({
    target: $('stage'),
    getClip: () => {
      const id = timeline.getSelected();
      const p = state.getProject();
      const c = id && p.clips.find((x) => x.id === id);
      return c && !isText(c) && trackType(p, c) === 'video' && isActive(c, player.getTime()) ? c : null;
    },
    begin: () => { player.pause(); state.checkpoint(); },
    move: (id, pos) => state.setClipProps(id, pos),
    end: () => state.endEdit()
  });
  controls = createControls({
    state, player, timeline,
    onImport: async () => {
      await importMedia({ state, media, assets, input: $('fileInput'), onAdded: (item) => proxy.consider(item, true) });
      statusBar.updateSpace();
    },
    onNewProject: async () => {
      const ok = confirm('پروژه‌ی جدید؟ پروژه‌ی فعلی و ویدیوهایی که تو برنامه کپی شده پاک می‌شن (فایل‌های اصلی خودت دست‌نخورده می‌مونن).');
      if (!ok) return;
      player.pause();
      await media.clearAll();
      assets.clear();
      await cleanupExportTemp();
      await proxy.purgeAll();
      state.setProject(emptyProject());
      fitDialog.reset();
      statusBar.updateSpace();
    }
  });
  createMediaPanel({
    state, media,
    onRemove: async (info) => {
      player.pause();
      state.removeMedia(info.id);
      await proxy.drop(info.id);
      await media.remove(info);
      statusBar.updateSpace();
    }
  });
  createNumberBoxes($('props'));
  createTabs({ timeline, state });
  createLayoutResize();
  const tour = createTour();
  const exportDialog = createExportDialog({ state, media, onExported: () => proxy.afterExport() });
  const exportBytes = async () => {
    try {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('export');
      let total = 0;
      for await (const [, h] of dir.entries()) total += (await h.getFile()).size;
      return total;
    } catch { return 0; }
  };
  const tempDialog = createTempDialog({ state, proxy, store: proxyStore, exportBytes, cleanupExport: cleanupExportTemp });
  $('btnTemp').onclick = tempDialog.open;
  $('btnSettings').onclick = createSettingsDialog({ version: VERSION }).open;
  proxy.onChange((event, id) => {
    const st = proxy.status();
    $('proxyState').textContent = st.building ? `پروکسی: ${Math.round(st.ratio * 100)}٪` : '';
    if ((event === 'ready' || event === 'removed') && id) player.reloadMedia(id);
    if (event === 'ready' || event === 'removed') statusBar.updateSpace();
  });
  $('btnDonate').onclick = createDonateDialog().open;
  $('btnExport').onclick = exportDialog.open;
  cleanupExportTemp(); // جارو کردن فایل موقت اکسپورت دفعه‌ی قبل

  const applyProject = (p) => {
    $('stage').dataset.aspect = p.aspect;
    stageView.resizeBg();
    $('aspect').value = p.aspect;
    $('empty').hidden = p.clips.length > 0;
  };
  state.subscribe(applyProject);
  applyProject(state.getProject());

  await media.checkAll(state.getProject().media);
  const gate = createPermissionGate({
    state, media,
    onGranted: () => { assets.ensureAll(state.getProject().media); player.refresh(); }
  });
  media.setPermissionGate(gate.open);
  gateOpen = gate.open;
  proxy.init(state.getProject().media).catch(() => {}); // یتیم‌ها پاک می‌شن، پروکسی‌های لازم ساخته می‌شن
  assets.ensureAll(state.getProject().media); // شکل موج و تصاویر ریزِ نداشته، تو پس‌زمینه ساخته می‌شن
  startAutosave(state, statusBar.setSave);
  await player.refresh();
  fitDialog.check();
  statusBar.updateSpace();
  createSectionHelp();
  if (media.hasPermissionProblem()) gate.open().then(() => tour.firstRun()); else tour.firstRun();
  showBench(); // فقط اگه قبلاً تست نشده؛ زیر تور و پنجره‌ها می‌مونه
  if (window.innerHeight < 330 && !document.fullscreenElement) toast('جا کمه؛ دکمه‌ی ⛶ (تمام‌صفحه) بالا رو بزن');
}

start().catch((err) => toast(`❌ خطا تو راه‌اندازی: ${err.message}`, true));
