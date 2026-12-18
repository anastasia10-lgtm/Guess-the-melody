document.addEventListener("DOMContentLoaded", () => {
  const player = getPlayerData();
  const history = [...player.history].sort((a, b) => b.score - a.score);
  const best = history[0]?.score || 0;
  document.getElementById("best-score").textContent = best.toLocaleString("uk-UA");

  const list = document.getElementById("leaderboard-list");
  if (!history.length) {
    list.innerHTML = "<p class='muted'>Поки немає рекордів. Зіграй першу гру!</p>";
    return;
  }

  list.innerHTML = history.slice(0, 10).map((game, index) => `
    <div class="leaderboard-row">
      <span class="leaderboard-place">${index + 1}</span>
      <div class="leaderboard-player"><strong>${escapeLeaderboardText(player.name || "Меломан")}</strong><small>${game.date} · ${game.modeLabel || "Гра"}</small></div>
      <strong class="leaderboard-points">${game.score.toLocaleString("uk-UA")} ★</strong>
    </div>`).join("");
});

function escapeLeaderboardText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
