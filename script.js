// 1. Переключение вкладок сайта лаборатории
const tabTriggers = document.querySelectorAll("[data-tab]");
const tabPanels = document.querySelectorAll(".tab-panel");
const navButtons = document.querySelectorAll(".nav-link");

function switchTab(tabId) {
  tabPanels.forEach((panel) => {
    if (panel.id === `tab-${tabId}`) {
      panel.classList.remove("hidden");
    } else {
      panel.classList.add("hidden");
    }
  });

  navButtons.forEach((btn) => {
    if (btn.dataset.tab === tabId) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

tabTriggers.forEach((trigger) => {
  trigger.addEventListener("click", (e) => {
    e.preventDefault();
    const targetTab = trigger.dataset.tab;
    if (targetTab) {
      switchTab(targetTab);
    }
  });
});

// 2. Справочник референсных значений (ОАК + Биохимия) с учётом пола и возраста
function getReferenceRanges(gender, age) {
  const isMale = gender === "male";
  const isChild = age < 14;
  const isSenior = age >= 60;

  return [
    {
      id: "hgb",
      name: "Гемоглобин (HGB)",
      unit: "г/л",
      min: isChild ? 115 : (isMale ? 130 : 120),
      max: isChild ? 145 : (isMale ? 170 : 155),
      lowTip: "Возможны признаки железодефицита или анемии — рекомендуется проверить ферритин и сывороточное железо.",
      highTip: "Повышенный гемоглобин может указывать на недостаточный питьевой режим или сгущение крови."
    },
    {
      id: "rbc",
      name: "Эритроциты (RBC)",
      unit: "×10¹²/л",
      min: isChild ? 3.8 : (isMale ? 4.2 : 3.8),
      max: isChild ? 4.9 : (isMale ? 5.6 : 5.1),
      lowTip: "Снижение эритроцитов часто сопровождает анемические состояния или нехватку витамина B12.",
      highTip: "Уровень эритроцитов выше нормы требует оценки водного баланса и консультации терапевта."
    },
    {
      id: "wbc",
      name: "Лейкоциты (WBC)",
      unit: "×10⁹/л",
      min: isChild ? 4.5 : 4.0,
      max: isChild ? 11.0 : 9.0,
      lowTip: "Пониженные лейкоциты могут наблюдаться после вирусных инфекций или при снижении иммунного ответа.",
      highTip: "Повышение лейкоцитов обычно сигнализирует об остром воспалительном процессе или инфекции."
    },
    {
      id: "plt",
      name: "Тромбоциты (PLT)",
      unit: "×10⁹/л",
      min: 150,
      max: 400,
      lowTip: "Снижение тромбоцитов влияет на свёртываемость крови — стоит обсудить результат с врачом.",
      highTip: "Повышенные тромбоциты требуют контроля вязкости крови и повторного анализа в динамике."
    },
    {
      id: "hct",
      name: "Гематокрит (HCT)",
      unit: "%",
      min: isChild ? 33 : (isMale ? 40 : 35),
      max: isChild ? 42 : (isMale ? 50 : 45),
      lowTip: "Низкий гематокрит часто связан со снижением уровня эритроцитов или гемоглобина.",
      highTip: "Высокий гематокрит нередко возникает при обезвоживании — обратите внимание на потребление чистой воды."
    },
    {
      id: "esr",
      name: "СОЭ (ESR)",
      unit: "мм/ч",
      min: 2,
      max: isSenior ? (isMale ? 20 : 30) : (isMale ? 15 : 20),
      lowTip: "Незначительное снижение СОЭ обычно не имеет самостоятельного клинического значения.",
      highTip: "Ускорение СОЭ — неспецифический маркер воспаления; рекомендуется сопоставить его с уровнем лейкоцитов."
    },
    {
      id: "glu",
      name: "Глюкоза (GLU)",
      unit: "ммоль/л",
      min: isChild ? 3.3 : 3.9,
      max: isSenior ? 6.4 : 5.9,
      lowTip: "Пониженный уровень глюкозы может вызывать слабость — важно соблюдать регулярный режим питания.",
      highTip: "Повышенная глюкоза натощак требует консультации эндокринолога и проверки гликированного гемоглобина."
    },
    {
      id: "chol",
      name: "Холестерин общий (CHOL)",
      unit: "ммоль/л",
      min: 3.0,
      max: isSenior ? 6.2 : 5.2,
      lowTip: "Сниженный холестерин встречается реже — стоит обсудить рацион и функцию печени с терапевтом.",
      highTip: "Повышенный общий холестерин — повод сдать развёрнутую липидограмму (ЛПНП, ЛПВП) и скорректировать питание."
    }
  ];
}
// 3. Расчёт позиции маркера на визуальной шкале
function calculateScalePosition(value, min, max) {
  const span = max - min;
  if (value < min) {
    const ratio = Math.max(0, (value - (min - span * 0.5)) / (span * 0.5));
    return Math.round(5 + ratio * 20);
  }
  if (value > max) {
    const ratio = Math.min(1, (value - max) / (span * 0.5));
    return Math.round(75 + ratio * 20);
  }
  const ratio = (value - min) / span;
  return Math.round(25 + ratio * 50);
}

// 4. Логика онлайн-анализатора
const form = document.getElementById("blood-form");
const demoBtn = document.getElementById("fill-demo-btn");
const resetBtn = document.getElementById("reset-btn");
const reportSection = document.getElementById("report-section");
const summaryStats = document.getElementById("summary-stats");
const resultsList = document.getElementById("results-list");
const recommendationsList = document.getElementById("recommendations-list");

demoBtn.addEventListener("click", () => {
  document.getElementById("gender").value = "female";
  document.getElementById("age").value = "32";
  document.getElementById("hgb").value = "114";   // Понижен
  document.getElementById("rbc").value = "4.4";   // Норма
  document.getElementById("wbc").value = "6.5";   // Норма
  document.getElementById("plt").value = "245";   // Норма
  document.getElementById("hct").value = "38.0";  // Норма
  document.getElementById("esr").value = "12";    // Норма
  document.getElementById("glu").value = "5.1";   // Норма
  document.getElementById("chol").value = "5.9";  // Повышен
});

resetBtn.addEventListener("click", () => {
  reportSection.classList.add("hidden");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const gender = document.getElementById("gender").value;
  const age = Number(document.getElementById("age").value);
  const references = getReferenceRanges(gender, age);

  const evaluated = [];
  const tips = [];

  references.forEach((item) => {
    const rawVal = document.getElementById(item.id).value.trim();
    if (rawVal === "") return;

    const value = Number(rawVal);
    if (Number.isNaN(value) || value < 0) return;

    let status = "normal";
    let statusText = "В норме";

    if (value < item.min) {
      status = "low";
      statusText = "Понижен";
      tips.push(item.lowTip);
    } else if (value > item.max) {
      status = "high";
      statusText = "Повышен";
      tips.push(item.highTip);
    }

    evaluated.push({
      ...item,
      value,
      status,
      statusText,
      position: calculateScalePosition(value, item.min, item.max)
    });
  });

  if (evaluated.length === 0) {
    alert("Пожалуйста, введите хотя бы один показатель крови или нажмите «Заполнить примером».");
    return;
  }

  renderReport(evaluated, tips, gender, age);
});

function renderReport(evaluated, tips, gender, age) {
  const total = evaluated.length;
  const normalCount = evaluated.filter((x) => x.status === "normal").length;
  const deviationCount = total - normalCount;

  summaryStats.innerHTML = `
    <div class="stat-box total">
      <span class="stat-number">${total}</span>
      <span class="stat-label">Проверено показателей</span>
    </div>
    <div class="stat-box ok">
      <span class="stat-number">${normalCount}</span>
      <span class="stat-label">В пределах нормы</span>
    </div>
    <div class="stat-box warn">
      <span class="stat-number">${deviationCount}</span>
      <span class="stat-label">С отклонением</span>
    </div>
  `;

  resultsList.innerHTML = evaluated
    .map(
      (item) => `
      <div class="result-item">
        <div class="result-top">
          <div>
            <div class="result-title">${item.name}: ${item.value} ${item.unit}</div>
            <div class="result-ref">Референсный диапазон (${gender === "male" ? "муж." : "жен."}, ${age} лет): ${item.min} – ${item.max} ${item.unit}</div>
          </div>
          <span class="badge-status status-${item.status}">${item.statusText}</span>
        </div>
        <div class="scale-bar" title="Положение вашего значения относительно нормы">
          <div class="scale-marker" style="left: ${item.position}%;"></div>
        </div>
        <div class="scale-labels">
          <span>Ниже нормы</span>
          <span>Норма (${item.min} – ${item.max})</span>
          <span>Выше нормы</span>
        </div>
      </div>
    `
    )
    .join("");

  const finalRecommendations = [];

  if (deviationCount === 0) {
    finalRecommendations.push("Все введённые показатели находятся в пределах референсных значений для вашего пола и возраста.");
    finalRecommendations.push("Для профилактического контроля рекомендуется сдавать общий и биохимический анализ крови 1 раз в год.");
    finalRecommendations.push("Сохраняйте сбалансированный рацион, регулярную физическую активность и питьевой режим.");
  } else {
    tips.slice(0, 2).forEach((tip) => finalRecommendations.push(tip));
    finalRecommendations.push("Запишитесь на консультацию к терапевту лаборатории «ГемаТест» для комплексной расшифровки результатов.");
  }

  recommendationsList.innerHTML = finalRecommendations
    .slice(0, 3)
    .map((text) => `<li>${text}</li>`)
    .join("");

  reportSection.classList.remove("hidden");
  reportSection.scrollIntoView({ behavior: "smooth" });
}

// 5. Форма заказа обратного звонка в разделе «Контакты»
const callbackForm = document.getElementById("callback-form");
const callbackSuccess = document.getElementById("callback-success");

if (callbackForm) {
  callbackForm.addEventListener("submit", (e) => {
    e.preventDefault();
    callbackSuccess.classList.remove("hidden");
    callbackForm.reset();
  });
}
// 6. Печать или сохранение отчёта в PDF
const printReportBtn = document.getElementById("print-report-btn");
if (printReportBtn) {
  printReportBtn.addEventListener("click", () => {
    window.print();
  });
}
