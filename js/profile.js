document.addEventListener("DOMContentLoaded", () => {
  const player = getPlayerData();
  const input = document.getElementById("player-name");
  input.value = player.name;

  const rank = getPlayerRank(player.xp);
  document.getElementById("rank-icon").textContent = rank.icon;
  document.getElementById("rank-name").textContent = rank.name;
  document.getElementById("xp-value").textContent = `${player.xp} XP`;
  document.getElementById("xp-progress").style.width = `${rank.progress}%`;
  document.getElementById("xp-next").textContent = rank.next
    ? `Ще ${rank.remaining} XP до рангу «${rank.next.name}»`
    : "Досягнуто найвищого рангу!";

  document.getElementById("profile-score").textContent = player.score.toLocaleString("uk-UA");
  document.getElementById("profile-levels").textContent = player.completedLevels.length;
  document.getElementById("profile-accuracy").textContent = player.totalAnswers
    ? `${Math.round(player.correctAnswers / player.totalAnswers * 100)}%` : "—";
  document.getElementById("profile-games").textContent = player.gamesPlayed;
  document.getElementById("profile-streak").textContent = player.bestStreak;
  document.getElementById("profile-achievement-count").textContent = player.achievements.length;

  const achievementContainer = document.getElementById("profile-achievements");
  achievementContainer.innerHTML = player.achievements.length
    ? player.achievements.map(id => {
        const item = ACHIEVEMENT_INFO[id];
        return item ? `<article class="achievement-item"><span>${item.icon}</span><div><strong>${item.title}</strong><small>${item.description}</small></div></article>` : "";
      }).join("")
    : "<p class='muted'>Поки немає досягнень. Час зіграти!</p>";

  document.getElementById("profile-history").innerHTML = player.history.length
    ? player.history.map(game => `<div class="history-row">
        <span>${game.date} · ${game.modeLabel || "Гра"}</span>
        <strong>${game.score} балів</strong>
        <small>${game.correct}/${game.total} правильних · ${game.xpEarned || 0} XP</small>
      </div>`).join("")
    : "<p class='muted'>Історія ігор поки порожня.</p>";

  document.getElementById("save-name").addEventListener("click", () => {
    const current = getPlayerData();
    current.name = input.value.trim().slice(0, 20) || "Меломан";
    savePlayerData(current);
    const button = document.getElementById("save-name");
    button.textContent = "Збережено ✓";
    setTimeout(() => button.textContent = "Зберегти", 1300);
  });

  document.getElementById("reset-progress").addEventListener("click", () => {
    if (confirm("Точно очистити весь прогрес? Цю дію не можна скасувати.")) {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });
});
