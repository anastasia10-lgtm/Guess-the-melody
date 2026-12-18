const STORAGE_KEY = "melodyGamePlayer";

const PLAYER_DEFAULTS = {
  name: "",
  score: 0,
  xp: 0,
  completedLevels: [],
  totalAnswers: 0,
  correctAnswers: 0,
  gamesPlayed: 0,
  bestStreak: 0,
  achievements: [],
  history: [],
  lastDailyDate: null
};

const RANKS = [
  { name: "Новачок", min: 0, icon: "🌱" },
  { name: "Любитель музики", min: 300, icon: "🎧" },
  { name: "Меломан", min: 900, icon: "🎼" },
  { name: "Знавець музики", min: 1800, icon: "🎹" },
  { name: "Музичний експерт", min: 3200, icon: "🏆" }
];

const ACHIEVEMENT_INFO = {
  "first-game": { title: "Перший крок", description: "Заверши свою першу гру", icon: "🎮" },
  "five-correct": { title: "П'ять влучань", description: "Дай 5 правильних відповідей за одну гру", icon: "🎯" },
  "score-500": { title: "Музичний розгін", description: "Набери 500 балів за одну гру", icon: "⚡" },
  "perfect-game": { title: "Без помилок", description: "Пройди рівень без жодної помилки", icon: "💎" },
  "three-levels": { title: "Наполегливість", description: "Пройди 3 рівні", icon: "🧭" },
  "streak-5": { title: "На одній хвилі", description: "Дай 5 правильних відповідей поспіль", icon: "🔥" },
  "daily-player": { title: "Щоденна звичка", description: "Заверши щоденний виклик", icon: "☀️" }
};

function getPlayerData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      ...PLAYER_DEFAULTS,
      ...saved,
      completedLevels: Array.isArray(saved.completedLevels) ? saved.completedLevels : [],
      achievements: Array.isArray(saved.achievements) ? saved.achievements : [],
      history: Array.isArray(saved.history) ? saved.history : []
    };
  } catch (error) {
    console.warn("Помилка читання LocalStorage:", error);
    return { ...PLAYER_DEFAULTS };
  }
}

function savePlayerData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  updateHeaderScore();
}

function getPlayerRank(xp = getPlayerData().xp) {
  let current = RANKS[0];
  for (const rank of RANKS) if (xp >= rank.min) current = rank;
  const next = RANKS.find(rank => rank.min > xp) || null;
  return {
    ...current,
    next,
    progress: next ? Math.min(100, Math.round((xp - current.min) / (next.min - current.min) * 100)) : 100,
    remaining: next ? Math.max(0, next.min - xp) : 0
  };
}

function addAchievement(player, id) {
  if (!player.achievements.includes(id) && ACHIEVEMENT_INFO[id]) {
    player.achievements.push(id);
    return true;
  }
  return false;
}

function isLevelUnlocked(levelId, levelList) {
  const player = getPlayerData();
  const index = levelList.findIndex(level => level.id === levelId);
  if (index < 0) return false;
  const level = levelList[index];
  const previousInCategory = levelList
    .filter(item => item.category === level.category)
    .sort((a, b) => Number(a.id.split("-").pop()) - Number(b.id.split("-").pop()));
  const position = previousInCategory.findIndex(item => item.id === levelId);
  return position === 0 || player.completedLevels.includes(previousInCategory[position - 1]?.id);
}

function updateHeaderScore() {
  const element = document.getElementById("header-score");
  if (element) element.textContent = getPlayerData().score.toLocaleString("uk-UA");
}

document.addEventListener("DOMContentLoaded", updateHeaderScore);
