// Заповнюємо статистику на головній сторінці даними гравця.
document.addEventListener("DOMContentLoaded", () => {
  const player = getPlayerData();
  document.getElementById("hero-score").textContent = player.score;
  document.getElementById("hero-levels").textContent = player.completedLevels.length;
});
