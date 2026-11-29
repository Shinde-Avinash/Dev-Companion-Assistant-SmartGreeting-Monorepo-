const vscode = require('vscode');

// --- Revamped Compact Greetings ---
const GREETINGS = {
  Morning: {
    headline: "Morning, {Name}",
    sub: "Clean slate. Fresh mind. Let's ship something great.",
    icon: "☀️"
  },
  Afternoon: {
    headline: "Afternoon, {Name}",
    sub: "Peak flow hours. Keep the momentum rolling.",
    icon: "🌤️"
  },
  Evening: {
    headline: "Evening, {Name}",
    sub: "Wrap up clean and leave tomorrow easy.",
    icon: "🌆"
  },
  LateNight: {
    headline: "Still up, {Name}?",
    sub: "Quiet hours, deep focus. Don't forget to rest.",
    icon: "🌙"
  },
  Weekend: {
    headline: "Weekend mode, {Name}",
    sub: "No standups—just pure craft and curiosity.",
    icon: "✨"
  }
};

// --- Curated Card Themes ---
const THEMES = {
  aurora: {
    label: "Aurora",
    dot: "#34d399",
    bg: "#090d16",
    cardBg: "rgba(15, 23, 42, 0.84)",
    surface: "rgba(255, 255, 255, 0.05)",
    border: "rgba(148, 163, 184, 0.18)",
    text: "#f8fafc",
    muted: "#94a3b8",
    accent: "#34d399",
    accent2: "#818cf8",
    btnText: "#06120e",
    orb1: "rgba(52, 211, 153, 0.28)",
    orb2: "rgba(129, 140, 248, 0.26)"
  },
  cyber: {
    label: "Cyber",
    dot: "#00f0ff",
    bg: "#06070c",
    cardBg: "rgba(12, 14, 24, 0.88)",
    surface: "rgba(0, 240, 255, 0.05)",
    border: "rgba(0, 240, 255, 0.25)",
    text: "#f0fdff",
    muted: "#8be9fd",
    accent: "#00f0ff",
    accent2: "#ff2a85",
    btnText: "#05070c",
    orb1: "rgba(0, 240, 255, 0.25)",
    orb2: "rgba(255, 42, 133, 0.24)"
  },
  sunset: {
    label: "Sunset",
    dot: "#fb923c",
    bg: "#130b14",
    cardBg: "rgba(28, 16, 30, 0.86)",
    surface: "rgba(251, 146, 60, 0.07)",
    border: "rgba(251, 146, 60, 0.22)",
    text: "#fff7ed",
    muted: "#d6b4c8",
    accent: "#fb923c",
    accent2: "#f43f5e",
    btnText: "#1a0c05",
    orb1: "rgba(251, 146, 60, 0.28)",
    orb2: "rgba(244, 63, 94, 0.25)"
  },
  frost: {
    label: "Frost",
    dot: "#3b82f6",
    bg: "#e9eff7",
    cardBg: "rgba(255, 255, 255, 0.88)",
    surface: "rgba(15, 23, 42, 0.045)",
    border: "rgba(15, 23, 42, 0.12)",
    text: "#0f172a",
    muted: "#475569",
    accent: "#2563eb",
    accent2: "#0ea5e9",
    btnText: "#ffffff",
    orb1: "rgba(37, 99, 235, 0.18)",
    orb2: "rgba(14, 165, 233, 0.2)"
  },
  zen: {
    label: "Matcha",
    dot: "#4ade80",
    bg: "#08120e",
    cardBg: "rgba(13, 28, 22, 0.86)",
    surface: "rgba(74, 222, 128, 0.06)",
    border: "rgba(74, 222, 128, 0.2)",
    text: "#ecfdf5",
    muted: "#99c2b0",
    accent: "#4ade80",
    accent2: "#2dd4bf",
    btnText: "#04120b",
    orb1: "rgba(74, 222, 128, 0.25)",
    orb2: "rgba(45, 212, 191, 0.22)"
  },
  midnight: {
    label: "Midnight",
    dot: "#fbbf24",
    bg: "#09090b",
    cardBg: "rgba(20, 20, 24, 0.9)",
    surface: "rgba(251, 191, 36, 0.06)",
    border: "rgba(251, 191, 36, 0.22)",
    text: "#fafafa",
    muted: "#a1a1aa",
    accent: "#fbbf24",
    accent2: "#f59e0b",
    btnText: "#140e02",
    orb1: "rgba(251, 191, 36, 0.22)",
    orb2: "rgba(245, 158, 11, 0.16)"
  }
};

const THEME_KEYS = Object.keys(THEMES);

let globalExtensionContext = null;
let activeModalPanel = null;
let statusBarItem = null;
let shownInThisSession = false;

let lastWaterReminderTime = Date.now();
let lastCoffeeReminderTime = Date.now();
let lastPostureReminderTime = Date.now();
let lastLunchNotifiedDate = "";
let lastEodNotifiedDate = "";
let dndUntilTime = 0;
let focusEndTime = 0;
let focusTickTimer = null;
let windowBlurredAt = 0;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTimeContext() {
  const now = new Date();
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  const day = now.getDay();

  let period = "LateNight";
  if (totalMinutes >= 5 * 60 && totalMinutes < 12 * 60) period = "Morning";
  else if (totalMinutes >= 12 * 60 && totalMinutes < 17 * 60) period = "Afternoon";
  else if (totalMinutes >= 17 * 60 && totalMinutes < 21 * 60) period = "Evening";

  const isWeekend = day === 0 || day === 6;
  const greetingKey = isWeekend ? "Weekend" : period;

  return {
    now,
    period,
    greetingKey,
    timeText: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
}

function pickInitialTheme(config, timeCtx) {
  const configured = config.get('theme', 'auto');
  if (configured && configured !== 'auto' && THEMES[configured]) {
    return configured;
  }
  if (globalExtensionContext) {
    const saved = globalExtensionContext.globalState.get('devCompanion.savedTheme');
    if (saved && THEMES[saved]) return saved;
  }
  const timeMap = {
    Morning: 'frost',
    Afternoon: 'aurora',
    Evening: 'sunset',
    LateNight: 'cyber',
    Weekend: 'zen'
  };
  return timeMap[timeCtx && timeCtx.greetingKey] || 'aurora';
}

function getWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${weekNo}`;
}

function getWeeklyStats() {
  const key = getWeekKey();
  if (!globalExtensionContext) return { weekKey: key, water: 0, breaks: 0 };
  const stored = globalExtensionContext.globalState.get('devCompanion.weeklyStats');
  if (!stored || stored.weekKey !== key) {
    const fresh = { weekKey: key, water: 0, breaks: 0 };
    globalExtensionContext.globalState.update('devCompanion.weeklyStats', fresh);
    return fresh;
  }
  return stored;
}

function bumpWeeklyStat(field) {
  if (!globalExtensionContext) return;
  const stats = getWeeklyStats();
  stats[field] = (stats[field] || 0) + 1;
  globalExtensionContext.globalState.update('devCompanion.weeklyStats', stats);
}

function getWaterStreak() {
  if (!globalExtensionContext) return 0;
  return globalExtensionContext.globalState.get('devCompanion.waterStreak', 0);
}

function getWaterCount() {
  if (!globalExtensionContext) return 0;
  const today = new Date().toDateString();
  const storedDate = globalExtensionContext.globalState.get('devCompanion.waterDate');
  if (storedDate !== today) {
    globalExtensionContext.globalState.update('devCompanion.waterDate', today);
    globalExtensionContext.globalState.update('devCompanion.waterCount', 0);
    return 0;
  }
  return globalExtensionContext.globalState.get('devCompanion.waterCount', 0);
}

function incrementWaterCount() {
  if (!globalExtensionContext) return { count: 1, streak: 0, justHitGoal: false };
  const config = vscode.workspace.getConfiguration('smartGreeting');
  const goal = config.get('waterDailyGoal', 8);
  const today = new Date().toDateString();
  globalExtensionContext.globalState.update('devCompanion.waterDate', today);
  const updated = getWaterCount() + 1;
  globalExtensionContext.globalState.update('devCompanion.waterCount', updated);
  bumpWeeklyStat('water');

  let streak = getWaterStreak();
  let justHitGoal = false;
  const lastGoalDate = globalExtensionContext.globalState.get('devCompanion.lastGoalHitDate');
  if (updated >= goal && lastGoalDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    streak = (lastGoalDate === yesterday) ? streak + 1 : 1;
    globalExtensionContext.globalState.update('devCompanion.waterStreak', streak);
    globalExtensionContext.globalState.update('devCompanion.lastGoalHitDate', today);
    justHitGoal = true;
  }

  lastWaterReminderTime = Date.now();
  updateStatusBar();
  return { count: updated, streak, justHitGoal };
}

function stopFocusTimer() {
  focusEndTime = 0;
  if (focusTickTimer) {
    clearInterval(focusTickTimer);
    focusTickTimer = null;
  }
  updateStatusBar();
}

function startFocusTimer(minutes = 25) {
  stopFocusTimer();
  focusEndTime = Date.now() + minutes * 60 * 1000;
  updateStatusBar();
  focusTickTimer = setInterval(() => {
    if (Date.now() >= focusEndTime) {
      stopFocusTimer();
      bumpWeeklyStat('breaks');
      bumpDailyActivity('focus');
      const config = vscode.workspace.getConfiguration('smartGreeting');
      const displayStyle = config.get('displayStyle', 'floatingCard');
      if (displayStyle === 'floatingCard' || displayStyle === 'both') {
        showModalCard('coffee');
      } else {
        vscode.window.showInformationMessage('🎯 25m Focus sprint complete! Take a quick 5m break.');
      }
      return;
    }
    updateStatusBar();
  }, 15000);
}

function getDailyActivity() {
  const today = new Date().toDateString();
  if (!globalExtensionContext) return { date: today, focus: 0, breaks: 0 };
  const stored = globalExtensionContext.globalState.get('devCompanion.dailyActivity');
  if (!stored || stored.date !== today) {
    const fresh = { date: today, focus: 0, breaks: 0 };
    globalExtensionContext.globalState.update('devCompanion.dailyActivity', fresh);
    return fresh;
  }
  return stored;
}

function bumpDailyActivity(field) {
  if (!globalExtensionContext) return;
  const act = getDailyActivity();
  act[field] = (act[field] || 0) + 1;
  globalExtensionContext.globalState.update('devCompanion.dailyActivity', act);
}

function getDailyGoal() {
  if (!globalExtensionContext) return '';
  const today = new Date().toDateString();
  const storedDate = globalExtensionContext.globalState.get('devCompanion.dailyGoalDate');
  if (storedDate !== today) return '';
  return globalExtensionContext.globalState.get('devCompanion.dailyGoalText', '');
}

async function promptForDailyGoal() {
  if (!globalExtensionContext) return;
  const current = getDailyGoal();
  const val = await vscode.window.showInputBox({
    title: "📌 Today's #1 Priority",
    prompt: "Set one clear goal to anchor your day (leave empty to clear):",
    placeHolder: "e.g. Ship auth refactor, Fix checkout bug...",
    value: current,
    ignoreFocusOut: true
  });
  if (val !== undefined) {
    const today = new Date().toDateString();
    await globalExtensionContext.globalState.update('devCompanion.dailyGoalDate', today);
    await globalExtensionContext.globalState.update('devCompanion.dailyGoalText', val.trim());
    showModalCard('greeting');
  }
}

function getWorkspaceContext() {
  const folders = vscode.workspace.workspaceFolders;
  const folderName = folders && folders.length > 0 ? folders[0].name : '';
  let branch = '';
  let dirtyCount = 0;
  try {
    const gitExt = vscode.extensions.getExtension('vscode.git');
    if (gitExt && gitExt.isActive) {
      const api = gitExt.exports.getAPI(1);
      if (api && api.repositories && api.repositories.length > 0) {
        const repo = api.repositories[0];
        branch = (repo.state && repo.state.HEAD && repo.state.HEAD.name) ? repo.state.HEAD.name : '';
        const wt = (repo.state && repo.state.workingTreeChanges) ? repo.state.workingTreeChanges.length : 0;
        const idx = (repo.state && repo.state.indexChanges) ? repo.state.indexChanges.length : 0;
        dirtyCount = wt + idx;
      }
    }
  } catch (e) { }
  return { folderName, branch, dirtyCount };
}

function getSmartNudge({ timeCtx, waterCount, waterGoal, workday, dndActive, workspaceCtx, defaultSub }) {
  if (dndActive) return "Do Not Disturb active — wellness popups paused.";
  const hour = timeCtx.now.getHours();
  const day = timeCtx.now.getDay();
  if (workday.pct >= 85 && workspaceCtx && workspaceCtx.dirtyCount > 0) {
    return `${workspaceCtx.dirtyCount} uncommitted change${workspaceCtx.dirtyCount > 1 ? 's' : ''} — commit before wrapping up.`;
  }
  if (hour >= 22 || hour < 5) return "Late hours — wrap up your last commit soon.";
  if (hour >= 15 && waterCount < Math.ceil(waterGoal / 2)) {
    return `Only ${waterCount}/${waterGoal} glasses so far — grab a quick refill.`;
  }
  if (day === 5 && hour >= 16) return "Friday wrap-up — avoid late deploys and enjoy your weekend.";
  if (waterCount >= waterGoal) return `Hydration goal hit (${waterCount}/${waterGoal}) — great consistency!`;
  if (workday.pct >= 80 && workday.pct < 100) return `Final stretch (${workday.pct}%) — finish clean.`;
  return defaultSub;
}

function updateStatusBar() {
  if (!statusBarItem) return;
  const timeCtx = getTimeContext();
  const config = vscode.workspace.getConfiguration('smartGreeting');
  const name = config.get('name', 'Developer') || 'Developer';
  const waterCount = getWaterCount();
  const dailyGoal = config.get('waterDailyGoal', 8);

  const coffeeInterval = config.get('coffeeIntervalMinutes', 90);
  const elapsedCoffeeMins = Math.floor((Date.now() - lastCoffeeReminderTime) / 60000);
  const nextCoffeeMins = Math.max(1, coffeeInterval - elapsedCoffeeMins);

  const icon = timeCtx.period === 'Morning' ? '☀️' : timeCtx.period === 'Afternoon' ? '🌤️' : timeCtx.period === 'Evening' ? '🌆' : '🌙';
  const dndActive = Date.now() < dndUntilTime;
  const focusLeftMins = focusEndTime > Date.now() ? Math.max(1, Math.ceil((focusEndTime - Date.now()) / 60000)) : 0;

  let parts = [`${icon} ${waterCount}/${dailyGoal}💧`];
  if (focusLeftMins > 0) parts.push(`🎯 ${focusLeftMins}m`);
  else parts.push(`${nextCoffeeMins}m☕`);
  if (dndActive) parts.push('🔕');

  statusBarItem.text = parts.join(' · ');
  statusBarItem.tooltip = new vscode.MarkdownString(
    `**DevCompanion** — Hi, **${name}**\n\n` +
    `💧 Water: ${waterCount}/${dailyGoal} glasses\n\n` +
    (focusLeftMins > 0 ? `🎯 Focus Sprint: ${focusLeftMins}m left\n\n` : `☕ Next break: ~${nextCoffeeMins}m\n\n`) +
    (dndActive ? `🔕 Reminders paused\n\n` : '') +
    `*Click to open card*`
  );
}

// --- Prompt User for Name ---
async function promptForUserName(context, isFirstTime = false) {
  const config = vscode.workspace.getConfiguration('smartGreeting');
  const currentName = config.get('name', '');

  const enteredName = await vscode.window.showInputBox({
    title: isFirstTime ? "👋 Welcome to DevCompanion" : "✏️ Update Your Name",
    prompt: isFirstTime
      ? "What should DevCompanion call you?"
      : "Enter your name for personalized greetings:",
    placeHolder: "e.g. Avi, Alex, Sam...",
    value: isFirstTime ? "" : currentName,
    ignoreFocusOut: true
  });

  if (isFirstTime) {
    await context.globalState.update('devCompanion.hasPromptedName', true);
  }

  if (enteredName !== undefined) {
    const finalName = enteredName.trim() || (isFirstTime ? "Developer" : currentName || "Developer");
    await config.update('name', finalName, vscode.ConfigurationTarget.Global);
    updateStatusBar();
    if (isFirstTime) {
      triggerGreeting(context, false);
    } else {
      showModalCard('greeting');
    }
    return finalName;
  } else if (isFirstTime) {
    triggerGreeting(context, false);
  }
  return null;
}

function parseHHmm(str, fallbackMins) {
  const parts = String(str || '').split(':').map(Number);
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return fallbackMins;
}

function getWorkdayProgress(config, timeCtx) {
  const startStr = config.get('workingHoursStart', '09:00');
  const endStr = config.get('workingHoursEnd', '18:00');
  const startMins = parseHHmm(startStr, 9 * 60);
  const endMins = parseHHmm(endStr, 18 * 60);
  const nowMins = timeCtx.now.getHours() * 60 + timeCtx.now.getMinutes();
  const day = timeCtx.now.getDay();

  if (day === 0 || day === 6) {
    return { pct: 100, status: 'Weekend', start: startStr, end: endStr };
  }
  if (endMins <= startMins) {
    return { pct: 0, status: 'Active', start: startStr, end: endStr };
  }
  if (nowMins < startMins) {
    return { pct: 0, status: 'Pre-shift', start: startStr, end: endStr };
  }
  if (nowMins >= endMins) {
    return { pct: 100, status: 'Wrapped', start: startStr, end: endStr };
  }
  const pct = Math.round(((nowMins - startMins) / (endMins - startMins)) * 100);
  return { pct, status: `${pct}%`, start: startStr, end: endStr };
}

// --- Compact Display-Based Card ---
function showModalCard(mode = 'greeting') {
  const config = vscode.workspace.getConfiguration('smartGreeting');
  const autoCloseSeconds = config.get('autoCloseSeconds', 45);
  const rawName = config.get('name', '');
  const name = (!rawName || !rawName.trim()) ? "Developer" : rawName.trim();
  const timeCtx = getTimeContext();

  const waterCount = getWaterCount();
  const waterGoal = config.get('waterDailyGoal', 8);
  const waterStreak = getWaterStreak();
  const lunchTime = config.get('lunchTime', '13:00');
  const coffeeInterval = config.get('coffeeIntervalMinutes', 90);
  const postureInterval = config.get('postureIntervalMinutes', 30);
  const nextCoffeeMins = Math.max(1, coffeeInterval - Math.floor((Date.now() - lastCoffeeReminderTime) / 60000));
  const nextPostureMins = Math.max(1, postureInterval - Math.floor((Date.now() - lastPostureReminderTime) / 60000));
  const workday = getWorkdayProgress(config, timeCtx);
  const initialTheme = pickInitialTheme(config, timeCtx);
  const dndActive = Date.now() < dndUntilTime;
  const focusLeftMins = focusEndTime > Date.now() ? Math.max(1, Math.ceil((focusEndTime - Date.now()) / 60000)) : 0;
  const weeklyStats = getWeeklyStats();
  const dailyActivity = getDailyActivity();
  const dailyGoal = getDailyGoal();
  const workspaceCtx = getWorkspaceContext();
  const dayOfWeek = timeCtx.now.getDay();
  const showWeekly = dayOfWeek === 1 || dayOfWeek === 5;

  const greetingConfig = GREETINGS[timeCtx.greetingKey] || GREETINGS.Morning;
  const smartNudge = getSmartNudge({
    timeCtx,
    waterCount,
    waterGoal,
    workday,
    dndActive,
    workspaceCtx,
    defaultSub: greetingConfig.sub
  });

  if (activeModalPanel) {
    try { activeModalPanel.dispose(); } catch (e) { }
  }

  const titles = {
    greeting: `DevCompanion — ${name}`,
    water: `💧 Hydrate`,
    coffee: `☕ Break Time`,
    lunch: `🍱 Lunch Break`,
    posture: `🧘 Quick Reset`,
    eod: `🌙 Shift Complete`
  };

  const panel = vscode.window.createWebviewPanel(
    'devCompanionModal',
    titles[mode] || 'DevCompanion',
    { viewColumn: vscode.ViewColumn.Active, preserveFocus: false },
    { enableScripts: true, retainContextWhenHidden: true }
  );

  activeModalPanel = panel;
  panel.onDidDispose(() => {
    if (activeModalPanel === panel) activeModalPanel = null;
  });

  panel.webview.onDidReceiveMessage(msg => {
    if (msg.command === 'close') {
      try { panel.dispose(); } catch (e) { }
    } else if (msg.command === 'logWater') {
      const res = incrementWaterCount();
      panel.webview.postMessage({
        type: 'waterUpdated',
        count: res.count,
        goal: waterGoal,
        streak: res.streak,
        justHitGoal: res.justHitGoal
      });
    } else if (msg.command === 'takeBreak') {
      lastCoffeeReminderTime = Date.now();
      bumpWeeklyStat('breaks');
      bumpDailyActivity('breaks');
      updateStatusBar();
      try { panel.dispose(); } catch (e) { }
      vscode.window.showInformationMessage(`☕ Enjoy your break! Step away and refresh.`);
    } else if (msg.command === 'snoozeWater') {
      lastWaterReminderTime = Date.now() - (config.get('waterIntervalMinutes', 45) - 10) * 60 * 1000;
      try { panel.dispose(); } catch (e) { }
    } else if (msg.command === 'snoozeCoffee') {
      lastCoffeeReminderTime = Date.now() - (config.get('coffeeIntervalMinutes', 90) - 15) * 60 * 1000;
      try { panel.dispose(); } catch (e) { }
    } else if (msg.command === 'snoozeLunch') {
      lastLunchNotifiedDate = "";
      try { panel.dispose(); } catch (e) { }
    } else if (msg.command === 'snoozePosture') {
      lastPostureReminderTime = Date.now() - (config.get('postureIntervalMinutes', 30) - 10) * 60 * 1000;
      try { panel.dispose(); } catch (e) { }
    } else if (msg.command === 'setTheme' && msg.theme && THEMES[msg.theme]) {
      if (globalExtensionContext) {
        globalExtensionContext.globalState.update('devCompanion.savedTheme', msg.theme);
      }
    } else if (msg.command === 'toggleDnd') {
      dndUntilTime = (Date.now() < dndUntilTime) ? 0 : Date.now() + 60 * 60 * 1000;
      const active = Date.now() < dndUntilTime;
      updateStatusBar();
      panel.webview.postMessage({ type: 'dndUpdated', active });
    } else if (msg.command === 'toggleFocus') {
      if (focusEndTime > Date.now()) {
        stopFocusTimer();
        panel.webview.postMessage({ type: 'focusUpdated', active: false, mins: 0 });
      } else {
        startFocusTimer(25);
        panel.webview.postMessage({ type: 'focusUpdated', active: true, mins: 25 });
      }
    } else if (msg.command === 'setDailyGoal') {
      promptForDailyGoal();
    } else if (msg.command === 'switchMode' && msg.mode) {
      showModalCard(msg.mode);
    } else if (msg.command === 'updateName') {
      promptForUserName(globalExtensionContext, false);
    } else if (msg.command === 'openSettings') {
      vscode.commands.executeCommand('workbench.action.openSettings', 'smartGreeting');
    }
  });

  panel.webview.html = getCardHtml({
    mode,
    name: escapeHtml(name),
    timeCtx,
    greetingConfig,
    smartNudge,
    waterCount,
    waterGoal,
    waterStreak,
    lunchTime,
    nextCoffeeMins,
    nextPostureMins,
    workday,
    dndActive,
    focusLeftMins,
    weeklyStats,
    dailyActivity,
    dailyGoal,
    workspaceCtx,
    showWeekly,
    autoCloseSeconds,
    initialTheme
  });
}

function getCardHtml(data) {
  const {
    mode,
    name,
    timeCtx,
    greetingConfig,
    smartNudge,
    waterCount,
    waterGoal,
    waterStreak,
    lunchTime,
    nextCoffeeMins,
    nextPostureMins,
    workday,
    dndActive,
    focusLeftMins,
    weeklyStats,
    dailyActivity,
    dailyGoal,
    workspaceCtx,
    showWeekly,
    autoCloseSeconds,
    initialTheme
  } = data;

  const t = THEMES[initialTheme] || THEMES.aurora;

  const modeMeta = {
    greeting: { tag: "Greeting", icon: greetingConfig.icon },
    water: { tag: "Hydration", icon: "💧" },
    coffee: { tag: "Break", icon: "☕" },
    lunch: { tag: "Lunch", icon: "🍱" },
    posture: { tag: "Reset", icon: "🧘" },
    eod: { tag: "Wrap-Up", icon: "🌙" }
  };
  const currentMeta = modeMeta[mode] || modeMeta.greeting;

  const themeDotsHtml = THEME_KEYS.map(key => {
    const th = THEMES[key];
    return `<button class="theme-dot ${key === initialTheme ? 'active' : ''}" data-theme="${key}" title="${th.label} theme" style="--dot:${th.dot}"></button>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DevCompanion</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: ${t.bg};
      --card-bg: ${t.cardBg};
      --surface: ${t.surface};
      --border: ${t.border};
      --text: ${t.text};
      --muted: ${t.muted};
      --accent: ${t.accent};
      --accent-2: ${t.accent2};
      --btn-text: ${t.btnText};
      --orb-1: ${t.orb1};
      --orb-2: ${t.orb2};
      --ease-spring: cubic-bezier(0.22, 1, 0.36, 1);
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      overflow: hidden;
      transition: background 0.55s var(--ease-spring), color 0.4s ease;
    }

    /* Animated Ambient Orbs */
    .ambient-layer {
      position: fixed;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 0;
    }
    .orb {
      position: absolute;
      border-radius: 50%;
      filter: blur(72px);
      transition: background 0.6s ease;
      will-change: transform;
    }
    .orb-1 {
      width: 380px;
      height: 380px;
      background: var(--orb-1);
      top: -80px;
      left: 12%;
      animation: orbDrift1 11s ease-in-out infinite alternate;
    }
    .orb-2 {
      width: 340px;
      height: 340px;
      background: var(--orb-2);
      bottom: -90px;
      right: 12%;
      animation: orbDrift2 13s ease-in-out infinite alternate;
    }

    @keyframes orbDrift1 {
      0% { transform: translate(0, 0) scale(1); }
      50% { transform: translate(60px, 40px) scale(1.22); }
      100% { transform: translate(-25px, 60px) scale(1.08); }
    }
    @keyframes orbDrift2 {
      0% { transform: translate(0, 0) scale(1); }
      50% { transform: translate(-60px, -35px) scale(1.24); }
      100% { transform: translate(30px, -50px) scale(1.1); }
    }

    /* Animated Ambient Grid */
    .ambient-grid {
      position: fixed;
      inset: -40px;
      background-image:
        linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
      background-size: 36px 36px;
      mask-image: radial-gradient(circle at center, black 25%, transparent 75%);
      -webkit-mask-image: radial-gradient(circle at center, black 25%, transparent 75%);
      animation: gridPan 16s linear infinite;
      pointer-events: none;
      z-index: 0;
    }
    @keyframes gridPan {
      0% { transform: translate(0, 0); }
      100% { transform: translate(36px, 36px); }
    }

    /* Compact Card Shell with 3D Tilt + Cursor Spotlight + Rotating Glow Border */
    .card-outer {
      position: relative;
      z-index: 1;
      width: min(510px, 94vw);
      padding: 1.5px;
      border-radius: 25px;
      background: linear-gradient(125deg, var(--accent), transparent 40%, var(--accent-2), transparent 80%, var(--accent));
      background-size: 300% 300%;
      animation: cardEnter 0.55s var(--ease-spring) both, borderFlow 6s ease infinite;
      box-shadow: 0 28px 75px rgba(0, 0, 0, 0.55), 0 0 36px var(--orb-1);
      transform-style: preserve-3d;
      transition: transform 0.18s ease-out, box-shadow 0.4s ease;
    }
    @keyframes borderFlow {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }

    .card {
      position: relative;
      width: 100%;
      background: var(--card-bg);
      backdrop-filter: blur(28px) saturate(160%);
      -webkit-backdrop-filter: blur(28px) saturate(160%);
      border-radius: 23.5px;
      padding: 20px 22px 18px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      overflow: hidden;
      transition: background 0.5s var(--ease-spring);
    }

    /* Dynamic Cursor Spotlight inside Card */
    .card::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 23.5px;
      background: radial-gradient(320px circle at var(--mx, 50%) var(--my, 30%), rgba(255, 255, 255, 0.08), transparent 70%);
      pointer-events: none;
      z-index: 1;
      transition: opacity 0.3s ease;
    }

    /* Subtle top shimmer line */
    .card::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 60%;
      height: 2px;
      background: linear-gradient(90deg, transparent, var(--accent), var(--accent-2), transparent);
      animation: topSheen 5.5s ease-in-out infinite;
    }

    @keyframes topSheen {
      0%, 20% { left: -60%; opacity: 0; }
      45% { opacity: 0.9; }
      75%, 100% { left: 120%; opacity: 0; }
    }

    @keyframes cardEnter {
      0% { opacity: 0; transform: translateY(22px) scale(0.94); filter: blur(6px); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
    }

    .card.theme-pulse {
      animation: themeMorph 0.4s var(--ease-spring);
    }
    @keyframes themeMorph {
      0% { transform: scale(0.985); }
      50% { transform: scale(1.012); }
      100% { transform: scale(1); }
    }

    /* Floating Sparkle Particles inside card */
    .particles {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .particle {
      position: absolute;
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: var(--accent);
      opacity: 0;
      animation: floatParticle var(--dur, 7s) ease-in-out infinite;
      animation-delay: var(--delay, 0s);
    }
    @keyframes floatParticle {
      0% { transform: translateY(20px) scale(0.6); opacity: 0; }
      30% { opacity: 0.45; }
      70% { opacity: 0.25; }
      100% { transform: translateY(-45px) scale(1.1); opacity: 0; }
    }

    /* Staggered Entrance */
    .stagger-1 { animation: staggerUp 0.45s var(--ease-spring) 0.05s both; }
    .stagger-2 { animation: staggerUp 0.45s var(--ease-spring) 0.12s both; }
    .stagger-3 { animation: staggerUp 0.45s var(--ease-spring) 0.19s both; }
    .stagger-4 { animation: staggerUp 0.45s var(--ease-spring) 0.26s both; }

    @keyframes staggerUp {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* Header Bar */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      position: relative;
      z-index: 2;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .mode-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.3px;
      color: var(--accent);
      white-space: nowrap;
      transition: all 0.35s ease;
    }
    .time-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Theme Switcher Dots */
    .theme-switcher {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 4px 7px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
    }
    .theme-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      border: none;
      background: var(--dot);
      cursor: pointer;
      opacity: 0.55;
      transition: transform 0.22s var(--ease-spring), opacity 0.2s ease, box-shadow 0.2s ease;
    }
    .theme-dot:hover {
      opacity: 1;
      transform: scale(1.28);
    }
    .theme-dot.active {
      opacity: 1;
      transform: scale(1.22);
      box-shadow: 0 0 0 2px var(--card-bg), 0 0 0 3.5px var(--dot);
    }

    .timer-pill {
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
      min-width: 26px;
      text-align: right;
    }

    .icon-btn {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      font-size: 13px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.22s var(--ease-spring);
    }
    .icon-btn:hover {
      color: var(--text);
      border-color: var(--accent);
      transform: scale(1.08);
    }

    /* Hero Section */
    .hero {
      display: flex;
      align-items: center;
      gap: 14px;
      position: relative;
      z-index: 2;
    }
    .hero-icon-wrap {
      position: relative;
      width: 52px;
      height: 52px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 26px;
    }
    .hero-icon-wrap::before {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 16px;
      border: 1.5px solid var(--accent);
      opacity: 0;
      animation: sonarRing 2.6s cubic-bezier(0.16, 1, 0.3, 1) infinite;
    }
    @keyframes sonarRing {
      0% { transform: scale(1); opacity: 0.65; }
      100% { transform: scale(1.42); opacity: 0; }
    }
    .hero-icon-wrap::after {
      content: '';
      position: absolute;
      inset: -6px;
      border-radius: 20px;
      background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
      opacity: 0.3;
      z-index: -1;
      animation: haloPulse 2.4s ease-in-out infinite;
    }
    .hero-icon {
      display: inline-block;
      animation: iconFloat 2.8s ease-in-out infinite;
    }

    @keyframes iconFloat {
      0%, 100% { transform: translateY(0) rotate(0deg) scale(1); }
      50% { transform: translateY(-5px) rotate(5deg) scale(1.06); }
    }
    @keyframes haloPulse {
      0%, 100% { transform: scale(0.95); opacity: 0.18; }
      50% { transform: scale(1.12); opacity: 0.36; }
    }

    .hero-text {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }
    .hero-title {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.4px;
      line-height: 1.2;
      color: var(--text);
    }
    .name-link {
      background: linear-gradient(90deg, var(--accent), var(--accent-2), var(--accent));
      background-size: 200% auto;
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      cursor: pointer;
      border-bottom: 1.5px dashed transparent;
      animation: textShimmer 4s linear infinite;
      transition: border-color 0.2s ease, opacity 0.2s ease;
    }
    @keyframes textShimmer {
      0% { background-position: 0% center; }
      100% { background-position: 200% center; }
    }
    .name-link:hover {
      border-bottom-color: var(--accent);
      opacity: 0.88;
    }
    .hero-sub {
      font-size: 13.5px;
      line-height: 1.45;
      color: var(--muted);
    }

    /* Display Content Box */
    .display-box {
      position: relative;
      z-index: 2;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: background 0.4s ease, border-color 0.4s ease;
    }

    /* Workday Progress + Wellness Rhythm Grid */
    .workday-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .workday-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--muted);
    }
    .workday-pct {
      color: var(--accent);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .workday-track {
      height: 5px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }
    .workday-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--accent), var(--accent-2), var(--accent));
      background-size: 200% 100%;
      animation: barFlow 3s linear infinite;
      transition: width 0.8s var(--ease-spring);
    }
    @keyframes barFlow {
      0% { background-position: 0% 50%; }
      100% { background-position: 200% 50%; }
    }

    .rhythm-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }
    .rhythm-tile {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border);
      cursor: pointer;
      text-align: left;
      color: var(--text);
      transition: transform 0.22s var(--ease-spring), border-color 0.22s ease, background 0.22s ease;
    }
    .rhythm-tile:hover {
      transform: translateY(-2px);
      border-color: var(--accent);
      background: rgba(255, 255, 255, 0.06);
    }
    .rhythm-tile:active {
      transform: scale(0.97);
    }
    .tile-left {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }
    .tile-icon {
      font-size: 17px;
      line-height: 1;
      display: inline-block;
      animation: tileBob 3.2s ease-in-out infinite;
    }
    .rhythm-tile:nth-child(2) .tile-icon { animation-delay: 0.4s; }
    .rhythm-tile:nth-child(3) .tile-icon { animation-delay: 0.8s; }
    .rhythm-tile:nth-child(4) .tile-icon { animation-delay: 1.2s; }
    @keyframes tileBob {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(-2.5px) scale(1.08); }
    }
    .tile-info {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .tile-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
    }
    .tile-val {
      font-size: 13px;
      font-weight: 750;
      color: var(--text);
      font-variant-numeric: tabular-nums;
    }
    .tile-plus {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--accent);
      font-size: 11.5px;
      font-weight: 800;
      padding: 4px 8px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s var(--ease-spring);
    }
    .tile-plus:hover {
      background: var(--accent);
      color: var(--btn-text);
      border-color: var(--accent);
      transform: scale(1.08);
    }
    .tile-arrow {
      font-size: 12px;
      color: var(--muted);
      transition: transform 0.2s ease, color 0.2s ease;
    }
    .rhythm-tile:hover .tile-arrow {
      transform: translateX(2px);
      color: var(--accent);
    }
    .tile-pop {
      animation: glassPop 0.42s var(--ease-spring);
    }

    .icon-btn.dnd-active {
      background: var(--accent);
      color: var(--btn-text);
      border-color: var(--accent);
    }
    .streak-pill {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--accent);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 2px 6px;
      border-radius: 999px;
      margin-left: 4px;
    }
    .weekly-pill {
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 6px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .weekly-pill strong {
      color: var(--text);
    }

    /* Guided 20s Eye Rest Ring */
    .eye-timer-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border);
    }
    .eye-timer-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .eye-ring-wrap {
      position: relative;
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .eye-ring-svg {
      transform: rotate(-90deg);
    }
    .eye-ring-bg {
      fill: none;
      stroke: var(--border);
      stroke-width: 3;
    }
    .eye-ring-fg {
      fill: none;
      stroke: var(--accent);
      stroke-width: 3;
      stroke-linecap: round;
      stroke-dasharray: 88;
      stroke-dashoffset: 0;
      transition: stroke-dashoffset 0.9s linear;
    }
    .eye-ring-num {
      position: absolute;
      font-size: 10.5px;
      font-weight: 800;
      color: var(--text);
      font-variant-numeric: tabular-nums;
    }

    /* Confetti Burst */
    .confetti-piece {
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 2px;
      pointer-events: none;
      z-index: 20;
      animation: confettiFly 0.95s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes confettiFly {
      0% { transform: translate(0, 0) scale(1) rotate(0deg); opacity: 1; }
      100% { transform: translate(var(--tx), var(--ty)) scale(0.4) rotate(var(--rot)); opacity: 0; }
    }

    /* Workspace & Daily Goal Pin */
    .goal-pin {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px dashed var(--border);
      color: var(--muted);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      width: 100%;
      text-align: left;
      transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
    }
    .goal-pin:hover {
      border-color: var(--accent);
      color: var(--text);
      background: rgba(255, 255, 255, 0.05);
    }
    .goal-pin-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--text);
    }
    .ws-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 4px 8px;
      border-radius: 8px;
      max-width: 155px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex-shrink: 1;
    }

    /* Guided Box Breathing Orb */
    .breathe-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border);
    }
    .breathe-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .breathe-orb {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: radial-gradient(circle, var(--accent), var(--accent-2));
      box-shadow: 0 0 16px var(--orb-1);
      transform: scale(0.8);
      transition: transform 3.8s ease-in-out, box-shadow 3.8s ease-in-out;
    }
    .breathe-orb.inhale {
      transform: scale(1.28);
      box-shadow: 0 0 28px var(--orb-1);
    }
    .breathe-orb.exhale {
      transform: scale(0.72);
      box-shadow: 0 0 10px var(--orb-1);
    }

    /* Interactive Stretch Check-Off */
    .reset-chip {
      cursor: pointer;
      position: relative;
    }
    .reset-chip.checked {
      border-color: var(--accent);
      background: var(--surface);
      animation: glassPop 0.36s var(--ease-spring);
    }
    .reset-chip.checked .chip-title {
      color: var(--accent);
    }

    /* EOD Summary Grid */
    .eod-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .eod-stat {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 8px;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .eod-num {
      font-size: 16px;
      font-weight: 800;
      color: var(--accent);
    }
    .eod-lbl {
      font-size: 11px;
      color: var(--muted);
      font-weight: 600;
    }

    /* Water Glasses */
    .water-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 700;
    }
    .water-count-label {
      color: var(--accent);
    }
    .glasses-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .glass-dot {
      width: 30px;
      height: 30px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.03);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      transition: all 0.3s var(--ease-spring);
    }
    .glass-dot.filled {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--btn-text);
      box-shadow: 0 4px 12px var(--orb-1);
    }
    .glass-dot.pop {
      animation: glassPop 0.45s var(--ease-spring);
    }
    @keyframes glassPop {
      0% { transform: scale(0.7); }
      50% { transform: scale(1.25); }
      100% { transform: scale(1); }
    }

    /* Posture Micro-Chips */
    .reset-chips {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .reset-chip {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 8px;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 4px;
      transition: transform 0.25s var(--ease-spring), border-color 0.25s ease;
    }
    .reset-chip:hover {
      transform: translateY(-2px);
      border-color: var(--accent);
    }
    .chip-emoji { font-size: 18px; }
    .chip-title { font-size: 12px; font-weight: 700; color: var(--text); }
    .chip-sub { font-size: 10.5px; color: var(--muted); }

    /* Break / Lunch Note */
    .note-line {
      font-size: 13.5px;
      line-height: 1.5;
      color: var(--text);
    }

    /* Footer */
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      position: relative;
      z-index: 2;
    }
    .footer-left {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex: 1;
    }
    .mini-stat {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      padding: 5px 9px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid var(--border);
    }
    .footer-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-ghost {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 12.5px;
      font-weight: 600;
      padding: 9px 13px;
      border-radius: 11px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: all 0.22s var(--ease-spring);
    }
    .btn-ghost:hover {
      border-color: var(--accent);
      transform: translateY(-2px);
    }
    .btn-ghost:active {
      transform: scale(0.96);
    }

    .btn-cta {
      position: relative;
      overflow: hidden;
      border: none;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      color: var(--btn-text);
      font-size: 13px;
      font-weight: 800;
      padding: 9px 17px;
      border-radius: 11px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      flex-shrink: 0;
      box-shadow: 0 6px 20px var(--orb-1);
      animation: ctaGlow 3s ease-in-out infinite;
      transition: transform 0.22s var(--ease-spring), box-shadow 0.22s ease;
    }
    @keyframes ctaGlow {
      0%, 100% { box-shadow: 0 5px 18px var(--orb-1); }
      50% { box-shadow: 0 8px 28px var(--orb-1), 0 0 14px var(--orb-2); }
    }
    .btn-cta::after {
      content: '';
      position: absolute;
      top: 0;
      left: -80%;
      width: 50%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
      transform: skewX(-20deg);
      animation: btnSheen 4.2s ease-in-out infinite;
    }
    @keyframes btnSheen {
      0%, 60% { left: -80%; }
      100% { left: 140%; }
    }
    .btn-cta:hover {
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 10px 26px var(--orb-1);
    }
    .btn-cta:active {
      transform: scale(0.96);
    }

    /* Compact Developer Attribution Strip */
    .dev-strip {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 10px;
      border-top: 1px solid var(--border);
      font-size: 11px;
      color: var(--muted);
    }
    .dev-name {
      font-weight: 600;
      opacity: 0.9;
    }
    .dev-links {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .dev-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: var(--muted);
      text-decoration: none;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--surface);
      border: 1px solid transparent;
      transition: color 0.2s ease, border-color 0.2s ease, transform 0.2s var(--ease-spring);
    }
    .dev-link:hover {
      color: var(--accent);
      border-color: var(--border);
      transform: translateY(-1px);
    }

    /* Bottom Auto-Close Progress */
    .progress-track {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: transparent;
    }
    .progress-fill {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, var(--accent), var(--accent-2), var(--accent));
      background-size: 200% 100%;
      animation: barFlow 2.5s linear infinite;
      transition: width 1s linear;
    }
  </style>
</head>
<body>
  <div class="ambient-layer">
    <div class="ambient-grid"></div>
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
  </div>

  <div class="card-outer" id="cardOuter">
  <div class="card" id="modalCard">
    <div class="particles">
      <span class="particle" style="left:10%; top:76%; --dur:5.5s; --delay:0.1s;"></span>
      <span class="particle" style="left:22%; top:84%; --dur:6.8s; --delay:0.9s;"></span>
      <span class="particle" style="left:35%; top:78%; --dur:7.2s; --delay:1.5s;"></span>
      <span class="particle" style="left:48%; top:88%; --dur:6.1s; --delay:0.4s;"></span>
      <span class="particle" style="left:60%; top:74%; --dur:6.5s; --delay:1.9s;"></span>
      <span class="particle" style="left:72%; top:82%; --dur:5.8s; --delay:0.7s;"></span>
      <span class="particle" style="left:84%; top:70%; --dur:7.0s; --delay:2.2s;"></span>
      <span class="particle" style="left:92%; top:85%; --dur:6.3s; --delay:1.2s;"></span>
    </div>

    <!-- Header -->
    <div class="header stagger-1">
      <div class="header-left">
        <span class="mode-pill" id="themeBadge">${currentMeta.icon} ${currentMeta.tag} · ${t.label}</span>
        <span class="time-label" id="liveClock">${timeCtx.timeText}</span>
      </div>
      <div class="header-right">
        <div class="theme-switcher" title="Switch card theme">
          ${themeDotsHtml}
        </div>
        <button class="icon-btn ${dndActive ? 'dnd-active' : ''}" id="dndBtn" title="${dndActive ? 'Resume reminders' : 'Pause reminders for 1h'}">${dndActive ? '🔕' : '🔔'}</button>
        ${autoCloseSeconds > 0 ? `<span class="timer-pill" id="timerText">${autoCloseSeconds}s</span>` : ''}
        <button class="icon-btn" id="closeBtn" title="Dismiss">✕</button>
      </div>
    </div>

    <!-- Hero -->
    <div class="hero stagger-2">
      <div class="hero-icon-wrap">
        <span class="hero-icon">${currentMeta.icon}</span>
      </div>
      <div class="hero-text">
        ${mode === 'greeting' ? `
          <h1 class="hero-title">${greetingConfig.headline.replace('{Name}', `<span class="name-link" id="editNameBtn" title="Click to change name">${name}</span>`)}</h1>
          <p class="hero-sub">${escapeHtml(smartNudge)}</p>
        ` : mode === 'water' ? `
          <h1 class="hero-title">Hydrate, <span class="name-link" id="editNameBtn">${name}</span></h1>
          <p class="hero-sub">Quick water break keeps your focus sharp.</p>
        ` : mode === 'coffee' ? `
          <h1 class="hero-title">Take 5, <span class="name-link" id="editNameBtn">${name}</span></h1>
          <p class="hero-sub">90 minutes of focus done. Time for a warm reset.</p>
        ` : mode === 'lunch' ? `
          <h1 class="hero-title">Lunch Time, <span class="name-link" id="editNameBtn">${name}</span></h1>
          <p class="hero-sub">Step away from the keyboard and refuel properly.</p>
        ` : mode === 'posture' ? `
          <h1 class="hero-title">Quick Reset, <span class="name-link" id="editNameBtn">${name}</span></h1>
          <p class="hero-sub">30 seconds to release eye &amp; shoulder tension.</p>
        ` : `
          <h1 class="hero-title">Shift Complete, <span class="name-link" id="editNameBtn">${name}</span></h1>
          <p class="hero-sub">${workspaceCtx && workspaceCtx.dirtyCount > 0 ? `${workspaceCtx.dirtyCount} uncommitted change${workspaceCtx.dirtyCount > 1 ? 's' : ''} left — wrap up clean.` : 'Great work today. Time to close the lid and recharge.'}</p>
        `}
      </div>
    </div>

    <!-- Mode-Specific Display Content -->
    ${mode === 'greeting' ? `
      <div class="display-box stagger-3">
        <div class="workday-row">
          <div class="workday-meta">
            <span>Workday · ${workday.start} – ${workday.end}</span>
            <span class="workday-pct">${workday.status}</span>
          </div>
          <div class="workday-track">
            <div class="workday-fill" style="width:${workday.pct}%"></div>
          </div>
        </div>

        <button class="goal-pin" id="dailyGoalBtn" title="Click to set today's #1 priority">
          <span>📌 <span class="goal-pin-text">${dailyGoal ? escapeHtml(dailyGoal) : 'Set today’s #1 priority...'}</span></span>
          <span>✏️</span>
        </button>

        <div class="rhythm-grid">
          <div class="rhythm-tile" data-mode="water" title="Open hydration tracker">
            <div class="tile-left">
              <span class="tile-icon">💧</span>
              <div class="tile-info">
                <span class="tile-label">Water${waterStreak > 0 ? `<span class="streak-pill" id="streakPill">🔥 ${waterStreak}d</span>` : `<span class="streak-pill" id="streakPill" style="display:none;"></span>`}</span>
                <span class="tile-val" id="greetingWaterVal">${waterCount}/${waterGoal}</span>
              </div>
            </div>
            <button class="tile-plus" id="quickWaterBtn" title="Log +1 glass">+1</button>
          </div>

          <button class="rhythm-tile" data-mode="coffee" title="Open coffee break">
            <div class="tile-left">
              <span class="tile-icon">☕</span>
              <div class="tile-info">
                <span class="tile-label">Break</span>
                <span class="tile-val">in ${nextCoffeeMins}m</span>
              </div>
            </div>
            <span class="tile-arrow">→</span>
          </button>

          <button class="rhythm-tile" data-mode="posture" title="Open posture &amp; eye reset">
            <div class="tile-left">
              <span class="tile-icon">🧘</span>
              <div class="tile-info">
                <span class="tile-label">Posture</span>
                <span class="tile-val">in ${nextPostureMins}m</span>
              </div>
            </div>
            <span class="tile-arrow">→</span>
          </button>

          <button class="rhythm-tile" data-mode="lunch" title="Open lunch reminder">
            <div class="tile-left">
              <span class="tile-icon">🍱</span>
              <div class="tile-info">
                <span class="tile-label">Lunch</span>
                <span class="tile-val">${lunchTime}</span>
              </div>
            </div>
            <span class="tile-arrow">→</span>
          </button>
        </div>
        ${showWeekly ? `
          <div class="weekly-pill">
            <span>📊 This week</span>
            <span><strong>${weeklyStats.water}</strong> 💧 · <strong>${weeklyStats.breaks}</strong> ☕</span>
          </div>
        ` : ''}
      </div>
    ` : mode === 'water' ? `
      <div class="display-box stagger-3">
        <div class="water-header">
          <span>Today's Hydration${waterStreak > 0 ? `<span class="streak-pill" id="streakPill">🔥 ${waterStreak}d streak</span>` : `<span class="streak-pill" id="streakPill" style="display:none;"></span>`}</span>
          <span class="water-count-label" id="waterStatText">${waterCount} / ${waterGoal} glasses (${waterCount * 250} ml)</span>
        </div>
        <div class="glasses-grid" id="glassesRow">
          ${Array.from({ length: waterGoal }, (_, i) => `<div class="glass-dot ${i < waterCount ? 'filled' : ''}">${i < waterCount ? '💧' : ''}</div>`).join('')}
        </div>
      </div>
    ` : mode === 'coffee' ? `
      <div class="display-box stagger-3">
        <div class="note-line">💡 <strong>Pro tip:</strong> Your best debugging breakthroughs happen when you step away for 5 minutes.</div>
        <div class="breathe-row">
          <div class="breathe-left">
            <div class="breathe-orb" id="breatheOrb"></div>
            <div class="tile-info">
              <span class="tile-val" id="breathePhase">Box Breathing</span>
              <span class="tile-label">4s inhale · 4s hold · 4s exhale</span>
            </div>
          </div>
          <button class="tile-plus" id="startBreatheBtn">🫧 Breathe</button>
        </div>
      </div>
    ` : mode === 'lunch' ? `
      <div class="display-box stagger-3">
        <div class="note-line">🥗 <strong>Zero-screen meal:</strong> Give your eyes and brain 20 real minutes offline. Your afternoon sprint will thank you.</div>
      </div>
    ` : mode === 'posture' ? `
      <div class="display-box stagger-3">
        <div class="reset-chips">
          <button class="reset-chip" data-stretch="eye">
            <span class="chip-emoji">👀</span>
            <span class="chip-title">20-20-20</span>
            <span class="chip-sub">Look 20ft away</span>
          </button>
          <button class="reset-chip" data-stretch="shoulders">
            <span class="chip-emoji">🧘</span>
            <span class="chip-title">Shoulders</span>
            <span class="chip-sub">Roll &amp; drop</span>
          </button>
          <button class="reset-chip" data-stretch="neck">
            <span class="chip-emoji">🔄</span>
            <span class="chip-title">Neck</span>
            <span class="chip-sub">Slow circles</span>
          </button>
        </div>
        <div class="eye-timer-row">
          <div class="eye-timer-left">
            <div class="eye-ring-wrap">
              <svg class="eye-ring-svg" width="34" height="34" viewBox="0 0 34 34">
                <circle class="eye-ring-bg" cx="17" cy="17" r="14"></circle>
                <circle class="eye-ring-fg" id="eyeRingFg" cx="17" cy="17" r="14"></circle>
              </svg>
              <span class="eye-ring-num" id="eyeRingNum">20</span>
            </div>
            <div class="tile-info">
              <span class="tile-val" id="eyeTimerLabel">20-20-20 Eye Rest</span>
              <span class="tile-label">Look 20ft away until done</span>
            </div>
          </div>
          <button class="tile-plus" id="startEyeTimerBtn">Start 20s</button>
        </div>
      </div>
    ` : `
      <div class="display-box stagger-3">
        <div class="eod-grid">
          <div class="eod-stat">
            <span class="eod-num">${waterCount}/${waterGoal}</span>
            <span class="eod-lbl">💧 Water</span>
          </div>
          <div class="eod-stat">
            <span class="eod-num">${dailyActivity.focus}</span>
            <span class="eod-lbl">🎯 Sprints</span>
          </div>
          <div class="eod-stat">
            <span class="eod-num">${dailyActivity.breaks}</span>
            <span class="eod-lbl">☕ Breaks</span>
          </div>
        </div>
      </div>
    `}

    <!-- Footer -->
    <div class="footer stagger-4">
      <div class="footer-left">
        <button class="icon-btn" id="settingsBtn" title="Settings">⚙️</button>
        ${mode !== 'greeting' ? `<button class="icon-btn" id="backHomeBtn" title="Back to Greeting">←</button>` : ''}
        ${workspaceCtx && workspaceCtx.folderName ? `<span class="ws-pill" title="Active workspace">📁 ${escapeHtml(workspaceCtx.folderName)}${workspaceCtx.branch ? ` · ${escapeHtml(workspaceCtx.branch)}` : ''}</span>` : ''}
      </div>
      <div class="footer-actions">
        ${mode === 'greeting' ? `
          <button class="btn-ghost" id="focusBtn">${focusLeftMins > 0 ? `🎯 ${focusLeftMins}m` : '🎯 25m Focus'}</button>
          <button class="btn-cta" id="startCodingBtn">Let's Code →</button>
        ` : mode === 'water' ? `
          <button class="btn-ghost" id="snoozeWaterBtn">Snooze 10m</button>
          <button class="btn-cta" id="drinkWaterBtn">+1 Glass 💧</button>
        ` : mode === 'coffee' ? `
          <button class="btn-ghost" id="snoozeCoffeeBtn">Snooze 15m</button>
          <button class="btn-cta" id="takeBreakBtn">Take Break ☕</button>
        ` : mode === 'lunch' ? `
          <button class="btn-ghost" id="snoozeLunchBtn">In 15m</button>
          <button class="btn-cta" id="startCodingBtn">Enjoy Lunch 🍱</button>
        ` : mode === 'posture' ? `
          <button class="btn-ghost" id="snoozePostureBtn">Snooze 10m</button>
          <button class="btn-cta" id="startCodingBtn">All Good ✨</button>
        ` : `
          <button class="btn-cta" id="startCodingBtn">Wrap Up 🌙</button>
        `}
      </div>
    </div>

    <!-- Developer Details -->
    <div class="dev-strip stagger-4">
      <span class="dev-name">by Avinash Shinde</span>
      <div class="dev-links">
        <a class="dev-link" href="https://github.com/Shinde-Avinash" target="_blank" title="https://github.com/Shinde-Avinash">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
          GitHub
        </a>
        <a class="dev-link" href="https://www.linkedin.com/in/avinash-shinde-7628b91a5/" target="_blank" title="https://www.linkedin.com/in/avinash-shinde-7628b91a5/">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854V1.146zm4.943 12.248V6.169H2.542v7.225h2.401zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248-.822 0-1.359.54-1.359 1.248 0 .694.521 1.248 1.327 1.248h.016zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016a5.54 5.54 0 0 1 .016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225h2.4z"/></svg>
          LinkedIn
        </a>
      </div>
    </div>

    ${autoCloseSeconds > 0 ? `<div class="progress-track"><div class="progress-fill" id="progressBar"></div></div>` : ''}
  </div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    const THEMES = ${JSON.stringify(THEMES)};
    const MODE_TAG = ${JSON.stringify(`${currentMeta.icon} ${currentMeta.tag}`)};

    // --- 3D Card Tilt & Cursor Spotlight ---
    const cardOuter = document.getElementById('cardOuter');
    const modalCard = document.getElementById('modalCard');

    if (cardOuter && modalCard) {
      cardOuter.addEventListener('mousemove', (e) => {
        const rect = cardOuter.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -5;
        const ry = ((x / rect.width) - 0.5) * 5;
        cardOuter.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
        modalCard.style.setProperty('--mx', ((x / rect.width) * 100).toFixed(1) + '%');
        modalCard.style.setProperty('--my', ((y / rect.height) * 100).toFixed(1) + '%');
      });
      cardOuter.addEventListener('mouseleave', () => {
        cardOuter.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      });
    }

    // --- Live Clock ---
    const liveClock = document.getElementById('liveClock');
    if (liveClock) {
      setInterval(() => {
        liveClock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }, 10000);
    }

    // --- Live Theme Switcher ---
    const root = document.documentElement;
    const themeBadge = document.getElementById('themeBadge');
    const themeDots = document.querySelectorAll('.theme-dot');

    function applyTheme(key) {
      const th = THEMES[key];
      if (!th) return;
      root.style.setProperty('--bg', th.bg);
      root.style.setProperty('--card-bg', th.cardBg);
      root.style.setProperty('--surface', th.surface);
      root.style.setProperty('--border', th.border);
      root.style.setProperty('--text', th.text);
      root.style.setProperty('--muted', th.muted);
      root.style.setProperty('--accent', th.accent);
      root.style.setProperty('--accent-2', th.accent2);
      root.style.setProperty('--btn-text', th.btnText);
      root.style.setProperty('--orb-1', th.orb1);
      root.style.setProperty('--orb-2', th.orb2);

      if (themeBadge) themeBadge.textContent = MODE_TAG + ' · ' + th.label;
      themeDots.forEach(d => d.classList.toggle('active', d.dataset.theme === key));

      if (modalCard) {
        modalCard.classList.remove('theme-pulse');
        void modalCard.offsetWidth;
        modalCard.classList.add('theme-pulse');
      }
    }

    themeDots.forEach(dot => {
      dot.addEventListener('click', () => {
        const key = dot.dataset.theme;
        applyTheme(key);
        vscode.postMessage({ command: 'setTheme', theme: key });
      });
    });

    // --- Wellness Rhythm Tiles ---
    const quickWaterBtn = document.getElementById('quickWaterBtn');
    if (quickWaterBtn) {
      quickWaterBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        vscode.postMessage({ command: 'logWater' });
      });
    }

    document.querySelectorAll('.rhythm-tile[data-mode]').forEach(tile => {
      tile.addEventListener('click', () => {
        vscode.postMessage({ command: 'switchMode', mode: tile.dataset.mode });
      });
    });

    const backHomeBtn = document.getElementById('backHomeBtn');
    if (backHomeBtn) {
      backHomeBtn.addEventListener('click', () => {
        vscode.postMessage({ command: 'switchMode', mode: 'greeting' });
      });
    }

    const dailyGoalBtn = document.getElementById('dailyGoalBtn');
    if (dailyGoalBtn) {
      dailyGoalBtn.addEventListener('click', () => {
        vscode.postMessage({ command: 'setDailyGoal' });
      });
    }

    // --- Interactive Stretch Check-Offs ---
    document.querySelectorAll('.reset-chip[data-stretch]').forEach(chip => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('checked');
        const title = chip.querySelector('.chip-title');
        if (title) {
          const base = title.dataset.base || title.textContent;
          title.dataset.base = base;
          title.textContent = chip.classList.contains('checked') ? ('✓ ' + base) : base;
        }
      });
    });

    // --- Guided Box Breathing Orb ---
    const startBreatheBtn = document.getElementById('startBreatheBtn');
    if (startBreatheBtn) {
      let breatheTimer = null;
      startBreatheBtn.addEventListener('click', () => {
        if (breatheTimer) {
          clearInterval(breatheTimer);
          breatheTimer = null;
          startBreatheBtn.textContent = '🫧 Breathe';
          const orb = document.getElementById('breatheOrb');
          const phase = document.getElementById('breathePhase');
          if (orb) orb.className = 'breathe-orb';
          if (phase) phase.textContent = 'Box Breathing';
          return;
        }
        const orb = document.getElementById('breatheOrb');
        const phase = document.getElementById('breathePhase');
        const steps = [
          { label: 'Inhale slowly...', cls: 'inhale' },
          { label: 'Hold...', cls: 'inhale' },
          { label: 'Exhale slowly...', cls: 'exhale' },
          { label: 'Hold...', cls: 'exhale' }
        ];
        let step = 0;
        let cycles = 0;
        const runStep = () => {
          const s = steps[step % 4];
          if (orb) orb.className = 'breathe-orb ' + s.cls;
          if (phase) phase.textContent = s.label;
          step++;
          if (step % 4 === 0) cycles++;
          if (cycles >= 3 && step % 4 === 0) {
            clearInterval(breatheTimer);
            breatheTimer = null;
            if (orb) orb.className = 'breathe-orb';
            if (phase) phase.textContent = 'Refreshed ✨';
            startBreatheBtn.textContent = '🫧 Again';
          }
        };
        startBreatheBtn.textContent = 'Stop';
        runStep();
        breatheTimer = setInterval(runStep, 4000);
      });
    }

    // --- Guided 20s Eye Rest Timer ---
    const startEyeTimerBtn = document.getElementById('startEyeTimerBtn');
    if (startEyeTimerBtn) {
      let eyeInterval = null;
      startEyeTimerBtn.addEventListener('click', () => {
        if (eyeInterval) return;
        let secs = 20;
        const ring = document.getElementById('eyeRingFg');
        const num = document.getElementById('eyeRingNum');
        const lbl = document.getElementById('eyeTimerLabel');
        startEyeTimerBtn.textContent = 'Resting...';
        startEyeTimerBtn.disabled = true;
        eyeInterval = setInterval(() => {
          secs--;
          if (num) num.textContent = secs;
          if (ring) ring.style.strokeDashoffset = String(88 * (1 - secs / 20));
          if (secs <= 0) {
            clearInterval(eyeInterval);
            eyeInterval = null;
            if (num) num.textContent = '✓';
            if (lbl) lbl.textContent = 'Eyes rested!';
            startEyeTimerBtn.textContent = 'Done ✨';
          }
        }, 1000);
      });
    }

    // --- Confetti Burst Helper ---
    function launchConfetti() {
      if (!modalCard) return;
      const colors = ['var(--accent)', 'var(--accent-2)', '#fde047', '#f472b6', '#38bdf8'];
      for (let i = 0; i < 22; i++) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        const angle = (Math.PI * 2 * i) / 22 + (Math.random() * 0.3);
        const dist = 60 + Math.random() * 110;
        piece.style.left = '50%';
        piece.style.top = '52%';
        piece.style.background = colors[i % colors.length];
        piece.style.setProperty('--tx', Math.cos(angle) * dist + 'px');
        piece.style.setProperty('--ty', Math.sin(angle) * dist - 20 + 'px');
        piece.style.setProperty('--rot', (Math.random() * 540 - 270) + 'deg');
        modalCard.appendChild(piece);
        setTimeout(() => piece.remove(), 1000);
      }
    }

    // --- Actions ---
    const bind = (id, cmd) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => vscode.postMessage({ command: cmd }));
    };

    bind('startCodingBtn', 'close');
    bind('closeBtn', 'close');
    bind('settingsBtn', 'openSettings');
    bind('editNameBtn', 'updateName');
    bind('dndBtn', 'toggleDnd');
    bind('focusBtn', 'toggleFocus');
    bind('drinkWaterBtn', 'logWater');
    bind('snoozeWaterBtn', 'snoozeWater');
    bind('takeBreakBtn', 'takeBreak');
    bind('snoozeCoffeeBtn', 'snoozeCoffee');
    bind('snoozeLunchBtn', 'snoozeLunch');
    bind('snoozePostureBtn', 'snoozePosture');

    // --- Live Updates (Water, DND, Focus) ---
    window.addEventListener('message', event => {
      const msg = event.data;
      if (msg.type === 'waterUpdated') {
        const greetingVal = document.getElementById('greetingWaterVal');
        if (greetingVal) {
          greetingVal.textContent = msg.count + '/' + msg.goal;
          greetingVal.classList.remove('tile-pop');
          void greetingVal.offsetWidth;
          greetingVal.classList.add('tile-pop');
        }
        const streakPill = document.getElementById('streakPill');
        if (streakPill && msg.streak > 0) {
          streakPill.style.display = 'inline-flex';
          streakPill.textContent = '🔥 ' + msg.streak + 'd';
        }
        if (msg.justHitGoal) launchConfetti();

        const stat = document.getElementById('waterStatText');
        const row = document.getElementById('glassesRow');
        if (stat) stat.textContent = msg.count + ' / ' + msg.goal + ' glasses (' + (msg.count * 250) + ' ml)';
        if (row) {
          row.innerHTML = '';
          for (let i = 0; i < msg.goal; i++) {
            const dot = document.createElement('div');
            const isFilled = i < msg.count;
            dot.className = 'glass-dot' + (isFilled ? ' filled' : '') + (i === msg.count - 1 ? ' pop' : '');
            dot.textContent = isFilled ? '💧' : '';
            row.appendChild(dot);
          }
        }
      } else if (msg.type === 'dndUpdated') {
        const dndBtn = document.getElementById('dndBtn');
        if (dndBtn) {
          dndBtn.classList.toggle('dnd-active', msg.active);
          dndBtn.textContent = msg.active ? '🔕' : '🔔';
          dndBtn.title = msg.active ? 'Resume reminders' : 'Pause reminders for 1h';
        }
      } else if (msg.type === 'focusUpdated') {
        const focusBtn = document.getElementById('focusBtn');
        if (focusBtn) {
          focusBtn.textContent = msg.active ? ('🎯 ' + msg.mins + 'm') : '🎯 25m Focus';
        }
      }
    });

    // --- Auto-Close Timer with Hover Pause ---
    const totalSecs = ${autoCloseSeconds};
    let remaining = totalSecs;
    let isHovered = false;

    if (totalSecs > 0) {
      const timerText = document.getElementById('timerText');
      const progressBar = document.getElementById('progressBar');

      modalCard.addEventListener('mouseenter', () => { isHovered = true; });
      modalCard.addEventListener('mouseleave', () => { isHovered = false; });

      const interval = setInterval(() => {
        if (isHovered) {
          if (timerText) timerText.textContent = '⏸';
          return;
        }
        remaining--;
        if (timerText) timerText.textContent = remaining + 's';
        if (progressBar) progressBar.style.width = Math.max(0, (remaining / totalSecs) * 100) + '%';

        if (remaining <= 0) {
          clearInterval(interval);
          vscode.postMessage({ command: 'close' });
        }
      }, 1000);
    }
  </script>
</body>
</html>`;
}

// --- Background Wellness Reminders Engine ---
function checkWellnessReminders() {
  const config = vscode.workspace.getConfiguration('smartGreeting');
  if (!config.get('enabled', true)) return;

  const now = Date.now();
  if (now < dndUntilTime) {
    updateStatusBar();
    return;
  }
  const nowDate = new Date();
  const todayStr = nowDate.toDateString();
  const displayStyle = config.get('displayStyle', 'floatingCard');

  // 1. Water / Hydration Reminder
  if (config.get('waterReminder', true)) {
    const waterIntervalMs = config.get('waterIntervalMinutes', 45) * 60 * 1000;
    if (now - lastWaterReminderTime >= waterIntervalMs) {
      lastWaterReminderTime = now;
      if (displayStyle === 'floatingCard' || displayStyle === 'both') {
        showModalCard('water');
      } else {
        const count = getWaterCount();
        const goal = config.get('waterDailyGoal', 8);
        vscode.window.showInformationMessage(
          `💧 Hydrate: ${count}/${goal} glasses today`,
          "Drank Water 💧", "Snooze 10m"
        ).then(sel => {
          if (sel === "Drank Water 💧") incrementWaterCount();
        });
      }
    }
  }

  // 2. Coffee & Tea Break
  if (config.get('coffeeReminder', true)) {
    const coffeeIntervalMs = config.get('coffeeIntervalMinutes', 90) * 60 * 1000;
    if (now - lastCoffeeReminderTime >= coffeeIntervalMs) {
      lastCoffeeReminderTime = now;
      if (displayStyle === 'floatingCard' || displayStyle === 'both') {
        showModalCard('coffee');
      } else {
        vscode.window.showInformationMessage(
          "☕ Take 5: 90 mins coded. Step away and recharge!",
          "Taking Break ☕", "Snooze 15m"
        );
      }
    }
  }

  // 3. Lunch Reminder
  if (config.get('lunchReminder', true)) {
    const lunchSetting = config.get('lunchTime', '13:00');
    const [lHour, lMin] = lunchSetting.split(':').map(Number);
    const curHour = nowDate.getHours();
    const curMin = nowDate.getMinutes();

    if (curHour === lHour && curMin >= lMin && curMin <= lMin + 10 && lastLunchNotifiedDate !== todayStr) {
      lastLunchNotifiedDate = todayStr;
      if (displayStyle === 'floatingCard' || displayStyle === 'both') {
        showModalCard('lunch');
      } else {
        vscode.window.showInformationMessage(
          "🍱 Lunch Break! Step away from your keyboard and eat.",
          "Going to Lunch 🍱", "Remind in 15m"
        );
      }
    }
  }

  // 4. Posture Check
  if (config.get('postureReminder', true)) {
    const postureIntervalMs = config.get('postureIntervalMinutes', 30) * 60 * 1000;
    if (now - lastPostureReminderTime >= postureIntervalMs) {
      lastPostureReminderTime = now;
      if (displayStyle === 'floatingCard' || displayStyle === 'both') {
        showModalCard('posture');
      } else {
        vscode.window.showInformationMessage(
          "🧘 Quick Reset: 20-20-20 eyes, roll shoulders, relax neck.",
          "Done ✨", "Snooze 10m"
        );
      }
    }
  }

  // 5. End-of-Day Wrap-Up Card (Weekdays at workingHoursEnd)
  const day = nowDate.getDay();
  if (day >= 1 && day <= 5 && lastEodNotifiedDate !== todayStr) {
    const endMins = parseHHmm(config.get('workingHoursEnd', '18:00'), 18 * 60);
    const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
    if (nowMins >= endMins && nowMins <= endMins + 15) {
      lastEodNotifiedDate = todayStr;
      if (displayStyle === 'floatingCard' || displayStyle === 'both') {
        showModalCard('eod');
      } else {
        const wc = getWaterCount();
        const wg = config.get('waterDailyGoal', 8);
        vscode.window.showInformationMessage(`🌙 Shift Complete! Water: ${wc}/${wg} glasses. Time to recharge.`);
      }
    }
  }

  updateStatusBar();
}

function triggerGreeting(contextState, isManual = false) {
  const config = vscode.workspace.getConfiguration('smartGreeting');

  if (!isManual) {
    if (!config.get('enabled', true)) return;
    if (!config.get('showOnStartup', true)) return;

    const frequency = config.get('frequency', 'oncePerSession');
    if (frequency === 'manualOnly') return;
    if (frequency === 'oncePerSession' && shownInThisSession) return;

    if (frequency === 'oncePerDay') {
      const lastShown = contextState.globalState.get('smartGreeting.lastShownDate');
      const today = new Date().toDateString();
      if (lastShown === today) return;
      contextState.globalState.update('smartGreeting.lastShownDate', today);
    }
  }

  shownInThisSession = true;
  showModalCard('greeting');
}

function activate(context) {
  globalExtensionContext = context;

  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = 'smartGreeting.showGreeting';
  updateStatusBar();
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);

  const timer = setInterval(() => {
    checkWellnessReminders();
  }, 60000);

  context.subscriptions.push({
    dispose: () => clearInterval(timer)
  });

  context.subscriptions.push(
    vscode.window.onDidChangeWindowState(state => {
      if (!state.focused) {
        windowBlurredAt = Date.now();
      } else if (windowBlurredAt > 0) {
        const awayMs = Date.now() - windowBlurredAt;
        windowBlurredAt = 0;
        if (awayMs >= 10 * 60 * 1000) {
          lastCoffeeReminderTime = Date.now();
          lastPostureReminderTime = Date.now();
          updateStatusBar();
        }
      }
    }),
    vscode.commands.registerCommand('smartGreeting.showGreeting', () => {
      triggerGreeting(context, true);
    }),
    vscode.commands.registerCommand('smartGreeting.quickLogWater', () => {
      const res = incrementWaterCount();
      const goal = vscode.workspace.getConfiguration('smartGreeting').get('waterDailyGoal', 8);
      if (activeModalPanel) {
        activeModalPanel.webview.postMessage({
          type: 'waterUpdated',
          count: res.count,
          goal,
          streak: res.streak,
          justHitGoal: res.justHitGoal
        });
      }
      vscode.window.showInformationMessage(`💧 Logged! ${res.count}/${goal} glasses today.`);
    }),
    vscode.commands.registerCommand('smartGreeting.toggleFocus', () => {
      if (focusEndTime > Date.now()) {
        stopFocusTimer();
        vscode.window.showInformationMessage('🎯 Focus sprint cancelled.');
      } else {
        startFocusTimer(25);
        vscode.window.showInformationMessage('🎯 25m Focus sprint started!');
      }
    }),
    vscode.commands.registerCommand('smartGreeting.updateName', () => {
      promptForUserName(context, false);
    }),
    vscode.commands.registerCommand('smartGreeting.logWater', () => {
      showModalCard('water');
    }),
    vscode.commands.registerCommand('smartGreeting.takeBreak', () => {
      showModalCard('coffee');
    }),
    vscode.commands.registerCommand('smartGreeting.showStretches', () => {
      showModalCard('posture');
    }),
    vscode.commands.registerCommand('smartGreeting.openSettings', () => {
      vscode.commands.executeCommand('workbench.action.openSettings', 'smartGreeting');
    }),
    vscode.commands.registerCommand('smartGreeting.showAbout', () => {
      vscode.window.showInformationMessage(
        "DevCompanion — Compact smart greetings & wellness reminders for VS Code.",
        "Change Name ✏️", "Settings"
      ).then(sel => {
        if (sel === "Change Name ✏️") {
          promptForUserName(context, false);
        } else if (sel === "Settings") {
          vscode.commands.executeCommand('workbench.action.openSettings', 'smartGreeting');
        }
      });
    })
  );

  const hasPrompted = context.globalState.get('devCompanion.hasPromptedName', false);
  const config = vscode.workspace.getConfiguration('smartGreeting');
  const currentName = config.get('name', '');

  if (!hasPrompted && (!currentName || currentName === 'Avi')) {
    setTimeout(async () => {
      await promptForUserName(context, true);
    }, 1000);
  } else {
    setTimeout(() => {
      triggerGreeting(context, false);
    }, 1200);
  }
}

function deactivate() {
  stopFocusTimer();
  if (activeModalPanel) {
    try { activeModalPanel.dispose(); } catch (e) { }
  }
}

module.exports = {
  activate,
  deactivate
};
