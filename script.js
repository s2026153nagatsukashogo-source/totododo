// ========================================
// 共通設定・HTML要素
// ========================================
const STORAGE_KEY = "class-todo-items-v1";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const dateInput = document.getElementById("todo-date");
const list = document.getElementById("todo-list");
const emptyMessage = document.getElementById("empty-message");

let todos = loadTodos();

// 日付を YYYY-MM-DD 形式にする
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createId() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadTodos() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

    if (!Array.isArray(stored)) return [];

    return stored.map(todo => ({
      id: todo.id || createId(),
      text: String(todo.text || ""),
      completed: Boolean(todo.completed),
      dueDate: todo.dueDate || ""
    })).filter(todo => todo.text.trim() !== "");
  } catch {
    return [];
  }
}

function saveAndRender() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    console.error("ToDoの保存に失敗しました。", error);
  }

  render();
  renderProgress();
  renderCalendar();
}

// ========================================
// タブ切り替え
// ========================================
const tabButtons = document.querySelectorAll(".tab-button");
const tabPanels = document.querySelectorAll(".tab-panel");

function switchTab(tabName) {
  tabButtons.forEach(button => {
    const active = button.dataset.tab === tabName;

    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });

  tabPanels.forEach(panel => {
    const active = panel.id === `panel-${tabName}`;

    panel.classList.toggle("active", active);
    panel.hidden = !active;
  });

  if (tabName === "calendar") {
    renderCalendar();
  }
}

tabButtons.forEach(button => {
  button.addEventListener("click", () => {
    const tabName = button.dataset.tab;

    if (tabName) {
      switchTab(tabName);
    }
  });
});

// ========================================
// ToDoの追加
// ========================================
form.addEventListener("submit", event => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  todos.push({
    id: createId(),
    text,
    completed: false,
    dueDate: dateInput.value || ""
  });

  input.value = "";
  dateInput.value = "";

  saveAndRender();
  input.focus();
});

// ========================================
// ToDo一覧の表示
// ========================================
function render() {
  list.replaceChildren();

  const today = formatDate(new Date());

  todos.forEach(todo => {
    const item = document.createElement("li");
    item.className = "todo-item";

    if (todo.completed) {
      item.classList.add("completed");
    }

    // 完了チェック
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = todo.completed;
    check.setAttribute("aria-label", `${todo.text}を完了にする`);

    check.addEventListener("change", () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    // ToDoの文字と期限
    const textArea = document.createElement("div");
    textArea.className = "todo-text";

    const text = document.createElement("span");
    text.textContent = todo.text;

    textArea.append(text);

    if (todo.dueDate) {
      const date = document.createElement("small");
      date.className = "todo-date";

      const isOverdue = todo.dueDate < today && !todo.completed;

      if (isOverdue) {
        date.classList.add("overdue");
        date.textContent = `期限切れ：${todo.dueDate}`;
      } else {
        date.textContent = `期限：${todo.dueDate}`;
      }

      textArea.append(date);
    }

    // 削除ボタン
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "削除";
    deleteButton.setAttribute("aria-label", `${todo.text}を削除`);

    deleteButton.addEventListener("click", () => {
      todos = todos.filter(item => item.id !== todo.id);
      saveAndRender();
    });

    item.append(check, textArea, deleteButton);
    list.append(item);
  });

  emptyMessage.hidden = todos.length > 0;

  document.getElementById("list-count").textContent =
    `${todos.length}件`;
}

// ========================================
// 達成度メーター
// ========================================
function renderProgress() {
  const total = todos.length;
  const completed = todos.filter(todo => todo.completed).length;
  const remaining = total - completed;

  const percent = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  document.getElementById("progress-percent").textContent = percent;
  document.getElementById("progress-fill").style.width = `${percent}%`;

  document.getElementById("completed-count").textContent = completed;
  document.getElementById("total-count").textContent = total;
  document.getElementById("remaining-count").textContent = remaining;

  const caption = document.getElementById("progress-caption");

  if (total === 0) {
    caption.textContent = "まずはToDoを追加してみよう！";
  } else if (percent === 100) {
    caption.textContent = "全タスク達成！すばらしい！";
  } else if (percent >= 70) {
    caption.textContent = "あと少し！ゴールが見えてきた！";
  } else if (percent >= 30) {
    caption.textContent = "いい調子！そのまま進もう！";
  } else {
    caption.textContent = "一歩ずつ進めていこう！";
  }
}

// ========================================
// 今日の日付
// ========================================
function renderToday() {
  const today = new Date();

  document.getElementById("today-label").textContent =
    today.toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "short"
    });
}

// ========================================
// カレンダー
// ========================================
const calendarMonth = document.getElementById("calendar-month");
const calendarDays = document.getElementById("calendar-days");
const selectedDateTitle = document.getElementById("selected-date-title");
const calendarTodos = document.getElementById("calendar-todos");
const calendarEmpty = document.getElementById("calendar-empty");

const now = new Date();

let calendarYear = now.getFullYear();
let calendarMonthIndex = now.getMonth();
let selectedDate = formatDate(now);

document.getElementById("prev-month").addEventListener("click", () => {
  calendarMonthIndex--;

  if (calendarMonthIndex < 0) {
    calendarMonthIndex = 11;
    calendarYear--;
  }

  renderCalendar();
});

document.getElementById("next-month").addEventListener("click", () => {
  calendarMonthIndex++;

  if (calendarMonthIndex > 11) {
    calendarMonthIndex = 0;
    calendarYear++;
  }

  renderCalendar();
});

function renderCalendar() {
  if (!calendarDays) return;

  calendarMonth.textContent =
    `${calendarYear}年 ${calendarMonthIndex + 1}月`;

  calendarDays.replaceChildren();

  const firstDay = new Date(calendarYear, calendarMonthIndex, 1);
  const lastDate = new Date(calendarYear, calendarMonthIndex + 1, 0);

  const startDay = firstDay.getDay();
  const daysInMonth = lastDate.getDate();

  const previousMonthLastDate =
    new Date(calendarYear, calendarMonthIndex, 0).getDate();

  const todayString = formatDate(new Date());

  // 6週間分の日付を表示
  for (let i = 0; i < 42; i++) {
    let dayNumber;
    let dateObject;
    let isCurrentMonth = true;

    if (i < startDay) {
      dayNumber = previousMonthLastDate - startDay + i + 1;
      dateObject = new Date(
        calendarYear,
        calendarMonthIndex - 1,
        dayNumber
      );
      isCurrentMonth = false;
    } else if (i >= startDay + daysInMonth) {
      dayNumber = i - startDay - daysInMonth + 1;
      dateObject = new Date(
        calendarYear,
        calendarMonthIndex + 1,
        dayNumber
      );
      isCurrentMonth = false;
    } else {
      dayNumber = i - startDay + 1;
      dateObject = new Date(
        calendarYear,
        calendarMonthIndex,
        dayNumber
      );
    }

    const dateString = formatDate(dateObject);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = dayNumber;

    if (!isCurrentMonth) {
      button.classList.add("other-month");
    }

    if (dateString === todayString) {
      button.classList.add("today");
    }

    if (dateString === selectedDate) {
      button.classList.add("selected");
    }

    const hasTodo = todos.some(todo =>
      todo.dueDate === dateString
    );

    if (hasTodo) {
      button.classList.add("has-todo");
    }

    button.setAttribute(
      "aria-label",
      `${dateObject.getFullYear()}年${dateObject.getMonth() + 1}月${dayNumber}日`
    );

    button.addEventListener("click", () => {
      selectedDate = dateString;

      // 前後の月の日付を選択した場合は表示月も変更
      calendarYear = dateObject.getFullYear();
      calendarMonthIndex = dateObject.getMonth();

      renderCalendar();
    });

    calendarDays.append(button);
  }

  renderCalendarTodos();
}

function renderCalendarTodos() {
  calendarTodos.replaceChildren();

  selectedDateTitle.textContent =
    `${selectedDate.replaceAll("-", "/")} のToDo`;

  const matchingTodos = todos.filter(todo =>
    todo.dueDate === selectedDate
  );

  matchingTodos.forEach(todo => {
    const item = document.createElement("li");
    item.className = "calendar-todo-item";

    item.textContent =
      `${todo.completed ? "✓ " : "○ "}${todo.text}`;

    calendarTodos.append(item);
  });

  calendarEmpty.hidden = matchingTodos.length > 0;
}

// ========================================
// 集中タイマー
// ========================================
const timerDisplay = document.getElementById("timer-display");
const timerStatus = document.getElementById("timer-status");
const timerStartButton = document.getElementById("timer-start");
const timerResetButton = document.getElementById("timer-reset");

let timerDuration = 25 * 60;
let timerRemaining = timerDuration;
let timerInterval = null;
let timerEndTime = null;

function updateTimerDisplay() {
  const minutes = Math.floor(timerRemaining / 60);
  const seconds = timerRemaining % 60;

  timerDisplay.textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function finishTimer() {
  stopTimer();
  timerRemaining = 0;
  updateTimerDisplay();

  timerStartButton.textContent = "スタート";
  timerStatus.textContent = "時間終了！おつかれさま！";

  // ブラウザが対応していれば通知音を鳴らす
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (AudioContextClass) {
      const audioContext = new AudioContextClass();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.frequency.value = 660;
      gain.gain.value = 0.08;

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.35);
    }
  } catch (error) {
    console.log("音声を再生できませんでした。");
  }
}

function startTimer() {
  if (timerInterval !== null) {
    stopTimer();
    timerStartButton.textContent = "再開";
    timerStatus.textContent = "一時停止中";
    return;
  }

  if (timerRemaining <= 0) {
    timerRemaining = timerDuration;
  }

  timerEndTime = Date.now() + timerRemaining * 1000;

  timerStartButton.textContent = "一時停止";
  timerStatus.textContent = "集中タイム中！";

  timerInterval = setInterval(() => {
    timerRemaining = Math.max(
      0,
      Math.ceil((timerEndTime - Date.now()) / 1000)
    );

    updateTimerDisplay();

    if (timerRemaining <= 0) {
      finishTimer();
    }
  }, 200);
}

timerStartButton.addEventListener("click", startTimer);

timerResetButton.addEventListener("click", () => {
  stopTimer();

  timerRemaining = timerDuration;
  updateTimerDisplay();

  timerStartButton.textContent = "スタート";
  timerStatus.textContent = "準備できたらスタート！";
});

document.querySelectorAll(".preset-button").forEach(button => {
  button.addEventListener("click", () => {
    stopTimer();

    const minutes = Number(button.dataset.minutes);

    timerDuration = minutes * 60;
    timerRemaining = timerDuration;

    document.querySelectorAll(".preset-button").forEach(preset => {
      preset.classList.toggle("active", preset === button);
    });

    timerStartButton.textContent = "スタート";
    timerStatus.textContent = `${minutes}分に設定しました。`;

    updateTimerDisplay();
  });
});

// ========================================
// バッティングゲーム
// ========================================
const pitchButton = document.getElementById("pitch-button");
const swingButton = document.getElementById("swing-button");
const gameResetButton = document.getElementById("game-reset");

const gameBall = document.getElementById("game-ball");
const gameMessage = document.getElementById("game-message");
const gameInstruction = document.getElementById("game-instruction");

const scoreDisplay = document.getElementById("game-score");
const hitsDisplay = document.getElementById("game-hits");
const missesDisplay = document.getElementById("game-misses");

let gameScore = 0;
let gameHits = 0;
let gameMisses = 0;

let pitchTimeout = null;
let pitchActive = false;
let pitchStartTime = 0;
let pitchFinished = false;

function updateGameScore() {
  scoreDisplay.textContent = gameScore;
  hitsDisplay.textContent = gameHits;
  missesDisplay.textContent = gameMisses;
}

function clearPitchTimer() {
  if (pitchTimeout !== null) {
    clearTimeout(pitchTimeout);
    pitchTimeout = null;
  }
}

function resetBallAnimation() {
  gameBall.classList.remove("pitching", "hit");
  gameBall.style.opacity = "0";

  // アニメーションを再スタートできるようにする
  void gameBall.offsetWidth;
}

function endPitchAsMiss() {
  if (!pitchActive || pitchFinished) return;

  pitchActive = false;
  pitchFinished = true;

  clearPitchTimer();
  gameMisses++;

  updateGameScore();

  gameMessage.textContent = "ストライク！";
  gameInstruction.textContent = "空振り！もう一度チャレンジしよう。";

  swingButton.disabled = true;
  pitchButton.disabled = false;

  setTimeout(resetBallAnimation, 500);
}

function startPitch() {
  if (pitchActive) return;

  clearPitchTimer();
  resetBallAnimation();

  pitchActive = true;
  pitchFinished = false;
  pitchStartTime = Date.now();

  gameMessage.textContent = "ボールが来る！";
  gameInstruction.textContent = "ボールのタイミングを見てスイング！";

  pitchButton.disabled = true;
  swingButton.disabled = false;

  gameBall.style.opacity = "1";
  gameBall.classList.add("pitching");

  // 投球開始から約800ミリ秒でボールが届く
  pitchTimeout = setTimeout(() => {
    endPitchAsMiss();
  }, 800);
}

function swingBat() {
  if (!pitchActive || pitchFinished) return;

  const elapsed = Date.now() - pitchStartTime;

  pitchActive = false;
  pitchFinished = true;

  clearPitchTimer();

  swingButton.disabled = true;
  pitchButton.disabled = false;

  gameBall.classList.remove("pitching");

  // ボールが近づくタイミングに合わせて判定
  if (elapsed >= 430 && elapsed <= 720) {
    gameHits++;

    let points = 1;
    let message = "ヒット！";

    if (elapsed >= 520 && elapsed <= 620) {
      points = 3;
      message = "ナイスバッティング！";
    }

    gameScore += points;

    gameMessage.textContent = message;
    gameInstruction.textContent = `成功！ ${points}点ゲット！`;

    gameBall.classList.add("hit");
  } else if (elapsed < 430) {
    gameMisses++;

    gameMessage.textContent = "早すぎ！";
    gameInstruction.textContent = "少し待ってからスイングしてみよう。";

    gameBall.style.opacity = "0";
  } else {
    gameMisses++;

    gameMessage.textContent = "遅かった！";
    gameInstruction.textContent = "次はもう少し早くスイング！";

    gameBall.style.opacity = "0";
  }

  updateGameScore();
}

pitchButton.addEventListener("click", startPitch);
swingButton.addEventListener("click", swingBat);

gameResetButton.addEventListener("click", () => {
  clearPitchTimer();

  pitchActive = false;
  pitchFinished = false;

  gameScore = 0;
  gameHits = 0;
  gameMisses = 0;

  updateGameScore();
  resetBallAnimation();

  pitchButton.disabled = false;
  swingButton.disabled = true;

  gameMessage.textContent = "準備OK？";
  gameInstruction.textContent =
    "「投球開始」を押してゲームスタート！";
});

// ========================================
// 最初の画面を準備
// ========================================
render();
renderProgress();
renderToday();
renderCalendar();
updateTimerDisplay();
updateGameScore();
switchTab("tasks");