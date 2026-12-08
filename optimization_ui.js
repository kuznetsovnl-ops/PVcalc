
// ==========================================
// PVmarket
// Интерфейс оптимизации мощности СЭС
// ==========================================

let optimizationResult = null;
let optimizationChart = null;

const optimizationButton =
    document.getElementById("runOptimization");

const optimizationStatus =
    document.getElementById("optimizationStatus");


// Получение числового значения поля

function getOptimizationNumber(id) {

    return document.getElementById(id)
        .valueAsNumber;

}


// Форматирование результата

function formatOptimizationValue(value) {

    if (
        value === null ||
        !Number.isFinite(value)
    ) {
        return "—";
    }

    return formatEnergy(value);

}


// Очистка результатов оптимизации

function clearOptimizationResults() {

    optimizationResult = null;

    const ids = [

        "optimalPower",
        "optimalCapex",
        "optimalEffect",
        "optimalEfficiency",
        "optimalPayback",
        "optimalNetExchange"

    ];

    for (const id of ids) {

        document.getElementById(id)
            .textContent = "—";

    }

    document.getElementById(
        "optimizationTableBody"
    ).replaceChildren();

    document.getElementById(
        "downloadOptimization"
    ).disabled = true;

    if (optimizationChart) {

        optimizationChart.destroy();
        optimizationChart = null;

    }

}


// Вывод оптимального варианта

function showBestScenario(best) {

    if (!best) {
        return;
    }

    const values = {

        optimalPower:
            best.power,

        optimalCapex:
            best.capex,

        optimalEffect:
            best.effect,

        optimalEfficiency:
            best.monthlyEfficiency,

        optimalPayback:
            best.paybackMonths,

        optimalNetExchange:
            best.netExchange

    };

    for (
        const [id, value]
        of Object.entries(values)
    ) {

        document.getElementById(id)
            .textContent =
                formatOptimizationValue(value);

    }

}


// Построение таблицы всех вариантов

function showOptimizationTable(result) {

    const body =
        document.getElementById(
            "optimizationTableBody"
        );

    body.replaceChildren();

    const fragment =
        document.createDocumentFragment();

    for (const scenario of result.scenarios) {

        const tr =
            document.createElement("tr");

        if (scenario === result.best) {

            tr.classList.add("best-scenario");

        }

        const values = [

            scenario.power,
            scenario.capex,
            scenario.generation,
            scenario.selfConsumption,
            scenario.exportEnergy,
            scenario.curtailment,
            scenario.netExchange,
            scenario.purchaseCost,
            scenario.saleRevenue,
            scenario.effect,
            scenario.monthlyEfficiency,
            scenario.paybackMonths

        ];

        for (const value of values) {

            const td =
                document.createElement("td");

            td.textContent =
                formatOptimizationValue(value);

            tr.appendChild(td);

        }

        fragment.appendChild(tr);

    }

    body.appendChild(fragment);

}


// График оптимизации

function drawOptimizationChart(result) {

    if (typeof Chart === "undefined") {
        return;
    }

    if (optimizationChart) {

        optimizationChart.destroy();
        optimizationChart = null;

    }

    const scenarios = result.scenarios;

    optimizationChart = new Chart(

        document.getElementById(
            "optimizationChart"
        ),

        {
            type: "line",

            data: {

                datasets: [

                    {
                        label:
                            "Эффект за месяц, тыс. ₽",

                        data: scenarios.map(r => ({
                            x: r.power,
                            y: r.effect / 1000
                        })),

                        borderColor: "#24734c",
                        backgroundColor: "#24734c",
                        yAxisID: "effect",
                        pointRadius: 0,
                        borderWidth: 3
                    },

                    {
                        label:
                            "Эффект / CAPEX, %",

                        data: scenarios.map(r => ({
                            x: r.power,
                            y: r.monthlyEfficiency
                        })),

                        borderColor: "#397ac5",
                        backgroundColor: "#397ac5",
                        yAxisID: "efficiency",
                        pointRadius: 0,
                        borderWidth: 2
                    }

                ]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                interaction: {
                    mode: "index",
                    intersect: false
                },

                plugins: {

                    legend: {
                        position: "bottom"
                    }

                },

                scales: {

                    x: {

                        type: "linear",

                        title: {
                            display: true,
                            text: "Мощность СЭС, кВт"
                        }

                    },

                    effect: {

                        type: "linear",

                        position: "left",

                        title: {
                            display: true,
                            text: "Эффект, тыс. ₽"
                        }

                    },

                    efficiency: {

                        type: "linear",

                        position: "right",

                        title: {
                            display: true,
                            text: "Эффект / CAPEX, %"
                        },

                        grid: {
                            drawOnChartArea: false
                        }

                    }

                }

            }

        }

    );

}


// Проверка готовности оптимизации

function updateOptimizationStatus() {

    clearOptimizationResults();

    optimizationButton.disabled = true;

    optimizationStatus.style.color =
        "#68756e";

    if (
        !consumptionData ||
        !generationData ||
        !balanceSummary ||
        !tariffData
    ) {

        optimizationStatus.textContent =
            "Загрузите исходные данные и тарифы, " +
            "затем рассчитайте энергобаланс";

        return;

    }

    const month =
        consumptionData[0].month;

    if (!tariffData.has(month)) {

        optimizationStatus.textContent =
            `Нет тарифов за месяц ${month}`;

        return;

    }

    optimizationButton.disabled = false;

    optimizationStatus.textContent =
        "Можно выполнить оптимизацию";

}


// Получение параметров оптимизации

function getOptimizationParameters() {

    return {

        basePower:
            getOptimizationNumber("basePower"),

        specificCapex:
            getOptimizationNumber("specificCapex"),

        minPower:
            getOptimizationNumber("minPower"),

        maxPower:
            getOptimizationNumber("maxPower"),

        powerStep:
            getOptimizationNumber("powerStep"),

        exportLimit:
            exportLimitInput.valueAsNumber,

        criterion:
            document.getElementById(
                "optimizationCriterion"
            ).value,

        maxPayback:
            getOptimizationNumber("maxPayback")

    };

}


// Выполнение оптимизации

function runPowerOptimization() {

    clearOptimizationResults();

    try {

        const parameters =
            getOptimizationParameters();

        const tariff =
            getMonthlyTariff(

                tariffData,
                consumptionData[0].month

            );

        optimizationResult =
            optimizeSolarPower(

                consumptionData,
                generationData,
                tariff,
                parameters

            );

        showBestScenario(
            optimizationResult.best
        );

        showOptimizationTable(
            optimizationResult
        );

        document.getElementById(
            "downloadOptimization"
        ).disabled = false;

        if (optimizationResult.best) {

            optimizationStatus.textContent =

                "Оптимизация выполнена. " +
                `Рассмотрено вариантов: ` +
                optimizationResult.scenarios.length;

            optimizationStatus.style.color =
                "#24734c";

        } else {

            optimizationStatus.textContent =
                "Нет вариантов с положительным " +
                "эффектом, удовлетворяющих критерию";

            optimizationStatus.style.color =
                "#b08038";

        }

    } catch (err) {

        clearOptimizationResults();

        optimizationStatus.textContent =
            err.message;

        optimizationStatus.style.color =
            "#b42318";

        return;

    }

    try {

        drawOptimizationChart(
            optimizationResult
        );

    } catch (err) {

        optimizationStatus.textContent +=
            ". График не построен: " + err.message;

    }

}


// Экспорт оптимизации в Excel

function exportOptimizationResults() {

    if (!optimizationResult) {

        throw new Error(
            "Сначала выполните оптимизацию"
        );

    }

    if (typeof XLSX === "undefined") {

        throw new Error(
            "Библиотека SheetJS не загружена"
        );

    }

    const workbook =
        XLSX.utils.book_new();

    const rows = [

        [

            "Мощность, кВт",
            "CAPEX, руб.",
            "Генерация, кВт·ч",
            "Собственное потребление, кВт·ч",
            "Выдача в сеть, кВт·ч",
            "Ограничение генерации, кВт·ч",
            "Сальдо, кВт·ч",
            "Затраты после СЭС, руб.",
            "Доход после СЭС, руб.",
            "Экономический эффект, руб.",
            "Эффект / CAPEX, %",
            "Условная окупаемость, мес.",
            "Оптимальный вариант"

        ]

    ];

    for (
        const r of optimizationResult.scenarios
    ) {

        rows.push([

            r.power,
            r.capex,
            r.generation,
            r.selfConsumption,
            r.exportEnergy,
            r.curtailment,
            r.netExchange,
            r.purchaseCost,
            r.saleRevenue,
            r.effect,
            r.monthlyEfficiency,
            r.paybackMonths,

            r === optimizationResult.best
                ? "Да"
                : ""

        ]);

    }

    const sheet =
        XLSX.utils.aoa_to_sheet(rows);

    sheet["!cols"] =
        rows[0].map(() => ({ wch: 32 }));

    XLSX.utils.book_append_sheet(

        workbook,
        sheet,
        "Варианты мощности"

    );


    // Добавляем параметры расчёта

    const p =
        getOptimizationParameters();

    const tariff = getMonthlyTariff(

        tariffData,
        consumptionData[0].month

    );

    const parameters = [

        ["Параметр", "Значение"],

        ["Месяц", consumptionData[0].month],

        ["Базовая мощность, кВт", p.basePower],

        ["Удельный CAPEX, руб./кВт", p.specificCapex],

        ["Минимальная мощность, кВт", p.minPower],

        ["Максимальная мощность, кВт", p.maxPower],

        ["Шаг мощности, кВт", p.powerStep],

        ["Лимит выдачи, кВт", p.exportLimit],

        ["Тариф покупки", tariff.buyTariff],

        ["Тариф продажи", tariff.sellTariff],

        ["Критерий", p.criterion],

        ["Предельная окупаемость, мес.", p.maxPayback],

        [
            "Оптимальная мощность, кВт",
            optimizationResult.best
                ? optimizationResult.best.power
                : null
        ]

    ];

    const parameterSheet =
        XLSX.utils.aoa_to_sheet(parameters);

    parameterSheet["!cols"] = [

        { wch: 45 },
        { wch: 25 }

    ];

    XLSX.utils.book_append_sheet(

        workbook,
        parameterSheet,
        "Параметры"

    );

    XLSX.writeFile(

        workbook,

        "PVmarket_Оптимизация_" +

        String(consumptionData[0].month)
            .padStart(2, "0") +

        ".xlsx"

    );

}


// Подключаем кнопки

optimizationButton.addEventListener(

    "click",
    runPowerOptimization

);

document.getElementById(
    "downloadOptimization"
).addEventListener(

    "click",

    function () {

        try {

            exportOptimizationResults();

        } catch (err) {

            optimizationStatus.textContent =
                err.message;

            optimizationStatus.style.color =
                "#b42318";

        }

    }

);


// Сбрасываем результат при изменении параметров

const optimizationInputs = [

    "basePower",
    "specificCapex",
    "minPower",
    "maxPower",
    "powerStep",
    "maxPayback",
    "optimizationCriterion"

];

for (const id of optimizationInputs) {

    document.getElementById(id)
        .addEventListener(

            "input",
            updateOptimizationStatus

        );

}


// Показываем предельную окупаемость
// только для соответствующего критерия

function updatePaybackVisibility() {

    document.getElementById(
        "maxPaybackBlock"
    ).hidden =

        document.getElementById(
            "optimizationCriterion"
        ).value !== "payback";

}

document.getElementById(
    "optimizationCriterion"
).addEventListener(

    "change",
    updatePaybackVisibility

);


// Отслеживаем изменения энергобаланса

calculateButton.addEventListener(

    "click",
    updateOptimizationStatus

);

consumptionInput.addEventListener(

    "change",
    updateOptimizationStatus

);

generationInput.addEventListener(

    "change",
    updateOptimizationStatus

);

exportLimitInput.addEventListener(

    "input",
    updateOptimizationStatus

);

generationScaleInput.addEventListener(

    "input",
    updateOptimizationStatus

);


// Отслеживаем загрузку тарифов.
// Событие возникает также при завершении
// асинхронного чтения файла.

const tariffObserver =
    new MutationObserver(

        updateOptimizationStatus

    );

tariffObserver.observe(

    document.getElementById("tariffStatus"),

    {

        childList: true,
        characterData: true,
        subtree: true

    }

);


// Начальное состояние

updatePaybackVisibility();

updateOptimizationStatus();
