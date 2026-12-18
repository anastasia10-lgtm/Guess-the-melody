const levels = [
  {id:"ua-1",category:"ukrainian",categoryName:"Українська музика",title:"Простий рівень",difficulty:"Простий",questions:3},
  {id:"ua-3",category:"ukrainian",categoryName:"Українська музика",title:"Складний рівень",difficulty:"Складний",questions:3},
  {id:"world-1",category:"world",categoryName:"Зарубіжна музика",title:"Простий рівень",difficulty:"Простий",questions:3},
  {id:"world-3",category:"world",categoryName:"Зарубіжна музика",title:"Складний рівень",difficulty:"Складний",questions:3},
  {id:"classic-1",category:"classical",categoryName:"Класична музика",title:"Простий рівень",difficulty:"Простий",questions:3},
  {id:"classic-3",category:"classical",categoryName:"Класична музика",title:"Складний рівень",difficulty:"Складний",questions:3}
];

function renderLevels(category = "all") {
  const grid = document.getElementById("levels-grid");
  const player = getPlayerData();
  const filtered = levels.filter(level => category === "all" || level.category === category);

  grid.innerHTML = filtered.map((level, index) => {
    const completed = player.completedLevels.includes(level.id);
    const unlocked = isLevelUnlocked(level.id, levels);
    const difficultyClass = level.difficulty === "Складний" ? "hard" : "";
    const status = completed ? "✓ Пройдено" : unlocked ? "Відкритий" : "🔒 Заблокований";
    const action = unlocked
      ? `<a class="level-link" href="game.html?level=${level.id}">${completed ? "Грати ще раз ↗" : "Почати рівень →"}</a>`
      : `<span class="level-link level-link-locked">Спочатку пройди простий рівень</span>`;

    return `<article class="level-card ${unlocked ? "" : "level-locked"}">
      <div class="level-top"><span class="level-number">${level.categoryName}</span><span class="difficulty ${difficultyClass}">${level.difficulty}</span></div>
      <h3>${level.title}</h3>
      <div class="level-meta"><span>♫ ${level.questions} запитання</span><span>${status}</span></div>${action}
    </article>`;
  }).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const initial = new URLSearchParams(location.search).get("category") || "all";
  document.querySelectorAll(".filter-chip").forEach(button => {
    button.classList.toggle("selected", button.dataset.category === initial);
    button.addEventListener("click", () => {
      document.querySelectorAll(".filter-chip").forEach(item => item.classList.remove("selected"));
      button.classList.add("selected");
      renderLevels(button.dataset.category);
    });
  });
  renderLevels(initial);
});
