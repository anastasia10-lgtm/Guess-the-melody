const categoryNames = {ukrainian:"Українська музика",world:"Зарубіжна музика",classical:"Класична музика"};
const levelDefinitions = {
  "ua-1":{category:"ukrainian",difficulty:"easy",title:"Українська музика — простий рівень",count:3},
  "ua-3":{category:"ukrainian",difficulty:"hard",title:"Українська музика — складний рівень",count:3},
  "world-1":{category:"world",difficulty:"easy",title:"Зарубіжна музика — простий рівень",count:3},
  "world-3":{category:"world",difficulty:"hard",title:"Зарубіжна музика — складний рівень",count:3},
  "classic-1":{category:"classical",difficulty:"easy",title:"Класична музика — простий рівень",count:3},
  "classic-3":{category:"classical",difficulty:"hard",title:"Класична музика — складний рівень",count:3}
};
const params = new URLSearchParams(location.search);
let mode = params.get("mode") || "classic";
let levelId = params.get("level") || "ua-1";
let definition = levelDefinitions[levelId] || levelDefinitions["ua-1"];
let questionList = [];
let questionIndex = 0, selectedAnswer = null, questionLocked = false;
let scoreThisGame = 0, correctThisGame = 0, totalThisGame = 0, streak = 0;
let timerValue = 20, timerInterval = null, timeLeft = 0;
let audioContext = null, activeOscillators = [], htmlAudio = null, demoPlaying = false;
let questionStartedAt = 0, gameFinished = false, endlessFailed = false;
let paused = false, hintUsed = false, pauseStartedAt = 0, questionRemaining = 0;
let timedInterval = null, timedPaused = false;

const $ = id => document.getElementById(id);
const shuffle = list => [...list].sort(() => Math.random() - .5);
const allCategories = Object.keys(categoryNames);

function seededShuffle(list, seed) {
  const result = [...list];
  let state = seed >>> 0;
  for (let i = result.length - 1; i > 0; i--) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const j = state % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function getQuestionPool() {
  if (mode === "daily") {
    const seed = Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
    return seededShuffle(songs, seed).slice(0, 5);
  }
  if (mode === "endless" || mode === "timed") return shuffle(songs);
  const categorySongs = songs.filter(song => song.category === definition.category);
  const matchingDifficulty = shuffle(categorySongs.filter(song => song.difficulty === definition.difficulty));
  return matchingDifficulty.slice(0, definition.count);
}

function setupGame() {
  const availableLevels = [
    {id:"ua-1",category:"ukrainian"},{id:"ua-3",category:"ukrainian"},
    {id:"world-1",category:"world"},{id:"world-3",category:"world"},
    {id:"classic-1",category:"classical"},{id:"classic-3",category:"classical"}
  ];
  if (mode === "classic" && !isLevelUnlocked(levelId, availableLevels)) {
    alert("Цей рівень ще заблокований. Спочатку пройди попередній рівень у категорії.");
    location.href = "levels.html";
    gameFinished = true;
    return;
  }
  if (mode === "timed") {
    definition = {title:"На час",category:"world",difficulty:"hard",count:999};
    timeLeft = 60;
    $("timer").textContent = "01:00";
  } else if (mode === "endless") {
    definition = {title:"Нескінченна гра",category:"world",difficulty:"hard",count:999};
    $("timer").textContent = "∞";
  } else if (mode === "daily") {
    definition = {title:"Щоденний виклик",category:null,difficulty:"medium",count:5};
  }
  questionList = getQuestionPool();
  if (!questionList.length) questionList = shuffle(songs).slice(0,5);
  if (mode === "classic" && questionList.length > definition.count) questionList = questionList.slice(0,definition.count);
  totalThisGame = mode === "endless" || mode === "timed" ? 0 : questionList.length;
  $("mode-label").textContent = ({classic:"КЛАСИЧНА ГРА",timed:"РЕЖИМ НА ЧАС",endless:"НЕСКІНЧЕННА ГРА",daily:"ЩОДЕННИЙ ВИКЛИК"})[mode] || "КЛАСИЧНА ГРА";
  $("game-category").textContent = categoryNames[definition.category] || "МУЗИЧНИЙ МІКС";
  $("game-level-title").textContent = definition.title;
  $("game-score").textContent = "0";
  $("demo-notice").textContent = "Демо-режим: звучить оригінальна синтезована мелодія. Додай власні або ліцензовані записи, щоб грати з реальними аудіофрагментами.";
  loadQuestion();
}

function loadQuestion() {
  stopAudio();
  clearInterval(timerInterval);
  if (mode === "timed" && timeLeft <= 0) return finishGame();
  if (mode === "endless" && questionIndex >= questionList.length) {
    questionList = shuffle(songs); questionIndex = 0;
  }
  if (questionIndex >= questionList.length) return finishGame();

  selectedAnswer = null; questionLocked = false; paused = false; hintUsed = false;
  $("pause-button").textContent = "Ⅱ Пауза";
  $("pause-button").disabled = false;
  $("hint-button").disabled = false;
  $("skip-button").disabled = false;
  $("hint-box").classList.add("hidden"); $("hint-box").textContent = "";
  const song = questionList[questionIndex];
  const options = shuffle([song, ...shuffle(songs.filter(s => s.id !== song.id)).slice(0,3)]);
  $("question-counter").textContent = `${questionIndex + 1} / ${mode === "endless" || mode === "timed" ? "∞" : questionList.length}`;
  $("question-progress").style.width = `${mode === "endless" || mode === "timed" ? ((questionIndex % 5)+1)*20 : (questionIndex+1)/questionList.length*100}%`;
  $("audio-caption").textContent = "Натисни кнопку, щоб прослухати фрагмент";
  $("feedback").textContent = "";
  $("feedback").className = "feedback";
  $("play-audio").textContent = "▶";
  $("answers").innerHTML = options.map((option,i) => `<button class="answer-option" data-id="${option.id}"><span class="option-letter">${String.fromCharCode(65+i)}</span><span>${option.title}</span></button>`).join("");
  document.querySelectorAll(".answer-option").forEach(button => button.addEventListener("click", () => {
    if (questionLocked) return;
    selectedAnswer = button.dataset.id;
    document.querySelectorAll(".answer-option").forEach(b => b.classList.toggle("selected", b === button));
    $("check-answer").disabled = false;
  }));
  $("check-answer").disabled = true;
  $("check-answer").classList.remove("hidden");
  $("next-question").classList.add("hidden");
  questionStartedAt = Date.now();
  timerValue = definition.difficulty === "hard" ? 12 : definition.difficulty === "medium" ? 16 : 20;
  questionRemaining = timerValue;
  if (mode === "timed") {
    $("timer").textContent = `01:${String(timeLeft).padStart(2,"0")}`;
  } else if (mode === "endless") $("timer").textContent = "∞";
  else {
    $("timer").textContent = `00:${String(timerValue).padStart(2,"0")}`;
    timerInterval = setInterval(() => {
      if (paused || questionLocked) return;
      questionRemaining--;
      $("timer").textContent = `00:${String(questionRemaining).padStart(2,"0")}`;
      if (questionRemaining <= 0) { clearInterval(timerInterval); if (!questionLocked) submitAnswer(true); }
    },1000);
  }
}

async function playSong(song) {
  stopAudio();
  if (song.audio) {
    const audio = new Audio();
    htmlAudio = audio;
    audio.preload = "auto";
    audio.src = song.audio;
    const clipStart = Math.max(0, Number(song.clipStart) || 0);
    const clipDuration = Math.min(30, Math.max(1, Number(song.clipDuration) || 8));
    try {
      // Дочекайся метаданих, щоб браузер знав тривалість файлу та міг перейти до фрагмента.
      await new Promise((resolve, reject) => {
        audio.addEventListener("loadedmetadata", resolve, { once: true });
        audio.addEventListener("error", () => reject(new Error("audio-load")), { once: true });
        audio.load();
      });
      if (htmlAudio !== audio) return;
      if (Number.isFinite(audio.duration) && clipStart >= audio.duration) {
        throw new Error("clip-start-out-of-range");
      }
      audio.currentTime = clipStart;
      audio.addEventListener("timeupdate", () => {
        if (htmlAudio === audio && audio.currentTime >= clipStart + clipDuration) stopAudio();
      });
      audio.addEventListener("ended", () => stopAudio(), { once: true });
      await audio.play();
      if (htmlAudio !== audio) return;
      demoPlaying = true;
      $("play-audio").textContent = "Ⅱ";
      $("audio-bars").classList.add("playing");
      $("audio-caption").textContent = `Відтворюється фрагмент · ${clipDuration} с`;
    } catch (error) {
      if (htmlAudio === audio) htmlAudio = null;
      audio.pause();
      $("audio-caption").textContent = error.message === "clip-start-out-of-range"
        ? "Початок фрагмента виходить за межі аудіофайлу. Перевір clipStart."
        : "Не вдалося відтворити аудіо. Перевір шлях до файлу та формат MP3/OGG.";
      $("play-audio").textContent = "▶";
      $("audio-bars").classList.remove("playing");
    }
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) { $("audio-caption").textContent = "Браузер не підтримує Web Audio API."; return; }
  audioContext = audioContext || new AudioCtx();
  if (audioContext.state === "suspended") await audioContext.resume();
  const pattern = song.demoPattern || [262,330,392,440,392,330];
  const start = audioContext.currentTime + .05;
  pattern.forEach((frequency,index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    const at = start + index * .34;
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(.12,at+.025);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.29);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(at); oscillator.stop(at+.31);
    activeOscillators.push(oscillator);
  });
  demoPlaying = true;
  $("play-audio").textContent = "Ⅱ";
  $("audio-caption").textContent = "Відтворюється демонстраційна мелодія";
  $("audio-bars").classList.add("playing");
  setTimeout(() => { demoPlaying = false; $("play-audio").textContent = "▶"; $("audio-bars").classList.remove("playing"); }, pattern.length*340+100);
}

function stopAudio() {
  if (htmlAudio) { htmlAudio.pause(); htmlAudio.currentTime = 0; htmlAudio = null; }
  activeOscillators.forEach(osc => { try { osc.stop(); } catch {} });
  activeOscillators = [];
  demoPlaying = false;
  $("audio-bars")?.classList.remove("playing");
  if ($("play-audio")) $("play-audio").textContent = "▶";
}

function submitAnswer(timedOut = false) {
  if (questionLocked) return;
  questionLocked = true;
  clearInterval(timerInterval);
  const song = questionList[questionIndex];
  const correct = selectedAnswer === song.id;
  const buttons = [...document.querySelectorAll(".answer-option")];
  buttons.forEach(button => {
    button.disabled = true;
    if (button.dataset.id === song.id) button.classList.add("correct");
    if (button.dataset.id === selectedAnswer && !correct) button.classList.add("wrong");
  });
  const elapsed = Math.max(0, timerValue - questionRemaining);
  const player = getPlayerData();
  player.totalAnswers++;
  if (correct) {
    correctThisGame++; streak++;
    const earned = 100 + Math.max(0,Math.round((timerValue-elapsed)*5)) + (streak >= 3 ? 25 : 0);
    scoreThisGame += earned;
    player.score += earned;
    player.correctAnswers++;
    player.xp = (player.xp || 0) + 10;
    player.bestStreak = Math.max(player.bestStreak || 0, streak);
    $("feedback").textContent = `Правильно! +${earned} балів${streak >= 3 ? " · серія x"+streak : ""}`;
    $("feedback").className = "feedback success";
  } else {
    streak = 0;
    if (mode === "endless") {
      endlessFailed = true;
      $("next-question").textContent = "Показати результат";
    }
    $("feedback").textContent = timedOut ? `Час вийшов! Правильна відповідь: ${song.title}` : selectedAnswer === null ? `Запитання пропущено. Правильна відповідь: ${song.title}` : `Не зовсім! Правильна відповідь: ${song.title}`;
    $("feedback").className = "feedback error";
  }
  savePlayerData(player);
  $("game-score").textContent = scoreThisGame;
  $("check-answer").classList.add("hidden");
  $("next-question").classList.remove("hidden");
  $("hint-button").disabled = true; $("skip-button").disabled = true; $("pause-button").disabled = true;
  stopAudio();
  if (mode === "timed") {
    $("timer").textContent = `00:${String(timeLeft).padStart(2,"0")}`;
  }
}

function nextQuestion() {
  stopAudio();
  if (endlessFailed) return finishGame();
  if (mode === "timed" && timeLeft <= 0) return finishGame();
  questionIndex++;
  loadQuestion();
}

function finishGame() {
  if (gameFinished) return;
  paused = false; timedPaused = false;
  clearInterval(timedInterval);
  gameFinished = true;
  clearInterval(timerInterval);
  stopAudio();

  $("game-screen").classList.add("hidden");
  $("result-screen").classList.remove("hidden");

  const total = mode === "endless" || mode === "timed"
    ? Math.max(1, questionIndex + (questionLocked ? 1 : 0))
    : questionList.length;
  const accuracy = total ? Math.round(correctThisGame / total * 100) : 0;
  $("result-score").textContent = scoreThisGame;
  $("result-correct").textContent = `${correctThisGame}/${total}`;
  $("result-accuracy").textContent = `${accuracy}%`;
  $("result-title").textContent = accuracy >= 80 ? "Неймовірний результат!" : accuracy >= 50 ? "Гарна робота!" : "Є куди зростати!";
  $("result-description").textContent = mode === "timed"
    ? "Хвилина музичного виклику завершилася."
    : "Твій результат збережено. Спробуй покращити його наступного разу!";

  const player = getPlayerData();
  const newAchievements = [];
  const unlock = id => { if (addAchievement(player, id)) newAchievements.push(ACHIEVEMENT_INFO[id]); };

  player.gamesPlayed = (player.gamesPlayed || 0) + 1;
  if (player.gamesPlayed === 1) unlock("first-game");
  if (correctThisGame >= 5) unlock("five-correct");
  if (scoreThisGame >= 500) unlock("score-500");
  if ((player.bestStreak || 0) >= 5) unlock("streak-5");
  if (mode === "daily") unlock("daily-player");

  let levelPassed = false;
  let levelCompleted = false;
  if (mode === "classic" && correctThisGame >= Math.ceil(total * 0.6)) {
    levelPassed = true;
    if (!player.completedLevels.includes(levelId)) {
      player.completedLevels.push(levelId);
      levelCompleted = true;
    }
    if (correctThisGame === total) unlock("perfect-game");
    if (player.completedLevels.length >= 3) unlock("three-levels");
  }

  const xpBonus = (levelCompleted ? 50 : 0) + (mode === "daily" ? 30 : 0) + (correctThisGame === total ? 20 : 0);
  player.xp = (player.xp || 0) + xpBonus;
  const xpEarned = correctThisGame * 10 + xpBonus;
  if (mode === "daily") player.lastDailyDate = new Date().toISOString().slice(0, 10);

  const modeLabels = {
    classic: "Класична гра",
    timed: "На час",
    endless: "Нескінченна гра",
    daily: "Щоденний виклик"
  };
  player.history.unshift({
    date: new Date().toLocaleDateString("uk-UA"),
    mode,
    modeLabel: modeLabels[mode] || "Гра",
    levelId: mode === "classic" ? levelId : null,
    score: scoreThisGame,
    correct: correctThisGame,
    total,
    xpEarned
  });
  player.history = player.history.slice(0, 20);
  savePlayerData(player);

  $("new-achievements").innerHTML = newAchievements.length
    ? `<h3>Нові досягнення</h3>${newAchievements.map(item => `<p>${item.icon} ${item.title} — ${item.description}</p>`).join("")}`
    : "";
  if (mode === "classic") {
    $("result-description").textContent = levelPassed
      ? (levelCompleted ? `Рівень пройдено! Наступний етап відкрито. Зароблено ${xpEarned} XP.` : `Рівень пройдено! Ти можеш повторити його та покращити результат. Зароблено ${xpEarned} XP.`)
      : `Потрібно щонайменше 60% правильних відповідей, щоб відкрити наступний рівень. Зароблено ${xpEarned} XP.`;
  } else {
    $("result-description").textContent += ` Зароблено ${xpEarned} XP.`;
  }
}

$("play-audio").addEventListener("click", () => { if (demoPlaying) stopAudio(); else playSong(questionList[questionIndex]); });
$("check-answer").addEventListener("click", () => submitAnswer(false));
$("next-question").addEventListener("click", nextQuestion);
$("replay").addEventListener("click", () => location.reload());

$("hint-button").addEventListener("click", () => {
  if (questionLocked || paused || hintUsed) return;
  const song = questionList[questionIndex];
  hintUsed = true;
  scoreThisGame = Math.max(0, scoreThisGame - 50);
  const player = getPlayerData();
  player.score = Math.max(0, (player.score || 0) - 50);
  savePlayerData(player);
  updateHeaderScore();
  $("game-score").textContent = scoreThisGame;
  const category = categoryNames[song.category] || "Музичний мікс";
  const artist = song.artist && !/демо|demo/i.test(song.artist) ? `Виконавець: ${song.artist}. ` : "";
  $("hint-box").textContent = `Підказка: ${artist}Категорія — ${category}. Один неправильний варіант прибрано; знято 50 балів.`;
  $("hint-box").classList.remove("hidden");
  const wrong = [...document.querySelectorAll(".answer-option")].filter(button => button.dataset.id !== song.id);
  if (wrong.length) {
    const removedOption = wrong[0];
    // Якщо гравець уже вибрав цей неправильний варіант, скидаємо вибір.
    if (selectedAnswer === removedOption.dataset.id) {
      selectedAnswer = null;
      $("check-answer").disabled = true;
      removedOption.classList.remove("selected");
    }
    // Видаляємо кнопку з DOM, щоб вона гарантовано зникла незалежно від CSS.
    removedOption.remove();
  }
  $("hint-button").disabled = true;
});

$("skip-button").addEventListener("click", () => {
  if (questionLocked || paused) return;
  selectedAnswer = null;
  submitAnswer(false);
});

$("pause-button").addEventListener("click", () => {
  if (questionLocked || gameFinished) return;
  paused = !paused;
  timedPaused = paused;
  if (paused) {
    pauseStartedAt = Date.now();
    stopAudio();
    document.querySelectorAll(".answer-option").forEach(button => button.disabled = true);
    $("pause-button").textContent = "▶ Продовжити";
    $("audio-caption").textContent = "Гру призупинено";
    $("hint-button").disabled = true; $("skip-button").disabled = true;
    $("check-answer").disabled = true;
    $("game-screen").classList.add("game-paused");
  } else {
    const pausedFor = (Date.now() - pauseStartedAt) / 1000;
    questionStartedAt += pausedFor * 1000;
    document.querySelectorAll(".answer-option").forEach(button => button.disabled = false);
    $("pause-button").textContent = "Ⅱ Пауза";
    $("audio-caption").textContent = "Гру відновлено. Можеш прослухати фрагмент ще раз.";
    $("hint-button").disabled = hintUsed; $("skip-button").disabled = false;
    $("check-answer").disabled = selectedAnswer === null;
    $("game-screen").classList.remove("game-paused");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  setupGame();
  if (gameFinished) return;
  if (mode === "timed") {
    timedInterval = setInterval(() => {
      if (timedPaused || gameFinished) return;
      timeLeft--;
      if (timeLeft <= 0) { timeLeft = 0; clearInterval(timedInterval); finishGame(); }
      else if (!paused) $("timer").textContent = `00:${String(timeLeft).padStart(2,"0")}`;
    },1000);
  }
});