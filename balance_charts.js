
// ==========================================
// PVmarket
// Модуль визуализации энергетического баланса
// ==========================================


// 1. Хранение объектов графиков

let hourlyChart = null;
let netExchangeChart = null;
let dailyChart = null;
let generationStructureChart = null;


// 2. Цветовая палитра

const balanceColors = {

    consumption: "#397ac5",

    generation: "#e5aa35",

    selfConsumption: "#24734c",

    importEnergy: "#397ac5",

    exportEnergy: "#d6a64c",

    curtailment: "#a5adb5"

};


// 3. Форматирование чисел

function formatChartNumber(value) {

    return value.toLocaleString("ru-RU", {
        maximumFractionDigits: 2
    });

}


// 4. Удаление всех графиков

function clearBalanceCharts() {

    if (hourlyChart) {
        hourlyChart.destroy();
        hourlyChart = null;
    }

    if (netExchangeChart) {
        netExchangeChart.destroy();
        netExchangeChart = null;
    }

    if (dailyChart) {
        dailyChart.destroy();
        dailyChart = null;
    }

    if (generationStructureChart) {
        generationStructureChart.destroy();
        generationStructureChart = null;
    }

}


// 5. Формирование списка дней месяца

function fillDaySelector(hourlyBalance) {

    const select =
        document.getElementById("selectedDay");

    const days = [
        ...new Set(
            hourlyBalance.map(row => row.day)
        )
    ];

    days.sort((a, b) => a - b);

    select.innerHTML = "";

    for (const day of days) {

        const option =
            document.createElement("option");

        option.value = day;

        const month =
            hourlyBalance[0].month;

        option.textContent =
            String(day).padStart(2, "0") +
            "." +
            String(month).padStart(2, "0");

        select.appendChild(option);

    }

    select.disabled = days.length === 0;

}


// 6. Общие настройки графиков

function getBalanceChartOptions(xTitle, yTitle) {

    return {

        responsive: true,

        maintainAspectRatio: false,

        interaction: {
            mode: "index",
            intersect: false
        },

        plugins: {

            legend: {
                position: "bottom"
            },

            tooltip: {

                callbacks: {

                    label: function (context) {

                        return context.dataset.label +
                            ": " +
                            formatChartNumber(context.parsed.y) +
                            " кВт·ч";

                    }

                }

            }

        },

        scales: {

            x: {
                title: {
                    display: true,
                    text: xTitle
                }
            },

            y: {
                title: {
                    display: true,
                    text: yTitle
                }
            }

        }

    };

}


// 7. Формируем наборы данных для графика

function createEnergyDatasets(rows) {

    return [

        {
            type: "line",
            label: "Потребление предприятия",
            data: rows.map(r => r.consumption),
            borderColor: balanceColors.consumption,
            backgroundColor: balanceColors.consumption,
            borderWidth: 3,
            pointRadius: 2,
            fill: false,
            stack: "consumption",
            order: 0
        },

        {
            type: "line",
            label: "Потенциальная выработка СЭС",
            data: rows.map(r => r.generation),
            borderColor: balanceColors.generation,
            backgroundColor: balanceColors.generation,
            borderWidth: 2,
            borderDash: [5, 5],
            pointRadius: 2,
            fill: false,
            stack: "potential",
            order: 0
        },

        {
            type: "bar",
            label: "Собственное потребление СЭС",
            data: rows.map(r => r.selfConsumption),
            backgroundColor: balanceColors.selfConsumption,
            stack: "generation",
            order: 1
        },

        {
            type: "bar",
            label: "Выдача в сеть",
            data: rows.map(r => r.exportEnergy),
            backgroundColor: balanceColors.exportEnergy,
            stack: "generation",
            order: 1
        },

        {
            type: "bar",
            label: "Ограничение генерации",
            data: rows.map(r => r.curtailment),
            backgroundColor: balanceColors.curtailment,
            stack: "generation",
            order: 1
        }

    ];

}


// 8. Почасовой энергетический баланс

function drawHourlyChart(hourlyBalance, day) {

    if (hourlyChart) {

        hourlyChart.destroy();
        hourlyChart = null;

    }

    const rows = hourlyBalance.filter(
        row => row.day === day
    );

    const labels = rows.map(row =>
        String(row.hour).padStart(2, "0") + ":00"
    );

    const options =
        getBalanceChartOptions(
            "Час суток",
            "Электроэнергия, кВт·ч"
        );

    options.scales.x.stacked = true;
    options.scales.y.stacked = true;
    options.scales.y.beginAtZero = true;

    hourlyChart = new Chart(

        document.getElementById("hourlyChart"),

        {
            type: "bar",

            data: {
                labels: labels,
                datasets: createEnergyDatasets(rows)
            },

            options: options
        }

    );

}


// 9. Почасовое сальдо обмена с сетью

function drawNetExchangeChart(hourlyBalance, day) {

    if (netExchangeChart) {

        netExchangeChart.destroy();
        netExchangeChart = null;

    }

    const rows = hourlyBalance.filter(
        row => row.day === day
    );

    const values = rows.map(
        row => row.netExchange
    );

    const labels = rows.map(row =>
        String(row.hour).padStart(2, "0") + ":00"
    );

    const colors = values.map(value =>

        value >= 0
            ? balanceColors.importEnergy
            : balanceColors.selfConsumption

    );

    const options =
        getBalanceChartOptions(
            "Час суток",
            "Сальдо, кВт·ч"
        );

    options.scales.y.beginAtZero = true;

    options.plugins.legend.display = false;

    options.plugins.tooltip.callbacks.label =
        function (context) {

            const value = context.parsed.y;

            if (value > 0) {

                return "Покупка из сети: " +
                    formatChartNumber(value) +
                    " кВт·ч";

            }

            if (value < 0) {

                return "Выдача в сеть: " +
                    formatChartNumber(Math.abs(value)) +
                    " кВт·ч";

            }

            return "Обмен с сетью отсутствует";

        };

    netExchangeChart = new Chart(

        document.getElementById("netExchangeChart"),

        {
            type: "bar",

            data: {

                labels: labels,

                datasets: [{
                    label: "Энергобаланс",
                    data: values,
                    backgroundColor: colors
                }]

            },

            options: options

        }

    );

}


// 10. Агрегирование почасовых данных по суткам

function aggregateByDay(hourlyBalance) {

    const days = new Map();

    const energyKeys = [

        "consumption",
        "generation",
        "selfConsumption",
        "importEnergy",
        "exportEnergy",
        "curtailment",
        "actualGeneration",
        "netExchange"

    ];

    for (const row of hourlyBalance) {

        if (!days.has(row.day)) {

            const dailyRow = {

                month: row.month,
                day: row.day

            };

            for (const key of energyKeys) {
                dailyRow[key] = 0;
            }

            days.set(row.day, dailyRow);

        }

        const dailyRow =
            days.get(row.day);

        for (const key of energyKeys) {

            dailyRow[key] += row[key];

        }

    }

    return Array.from(days.values()).sort(
        (a, b) => a.day - b.day
    );

}


// 11. Суточный энергетический баланс

function drawDailyChart(hourlyBalance) {

    if (dailyChart) {

        dailyChart.destroy();
        dailyChart = null;

    }

    const dailyBalance =
        aggregateByDay(hourlyBalance);

    const labels =
        dailyBalance.map(row => row.day);

    const options =
        getBalanceChartOptions(
            "День месяца",
            "Электроэнергия, кВт·ч"
        );

    options.scales.x.stacked = true;
    options.scales.y.stacked = true;
    options.scales.y.beginAtZero = true;

    dailyChart = new Chart(

        document.getElementById("dailyChart"),

        {
            type: "bar",

            data: {
                labels: labels,
                datasets: createEnergyDatasets(dailyBalance)
            },

            options: options

        }

    );

}


// 12. Структура использования генерации

function drawGenerationStructureChart(summary) {

    if (generationStructureChart) {

        generationStructureChart.destroy();
        generationStructureChart = null;

    }

    const values = [

        summary.selfConsumption,
        summary.exportEnergy,
        summary.curtailment

    ];

    const labels = [

        "Собственное потребление",
        "Выдача в сеть",
        "Ограничение генерации"

    ];

    generationStructureChart = new Chart(

        document.getElementById(
            "generationStructureChart"
        ),

        {
            type: "doughnut",

            data: {

                labels: labels,

                datasets: [{

                    data: values,

                    backgroundColor: [

                        balanceColors.selfConsumption,
                        balanceColors.exportEnergy,
                        balanceColors.curtailment

                    ],

                    borderWidth: 2,

                    borderColor: "#ffffff"

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                cutout: "60%",

                plugins: {

                    legend: {
                        position: "bottom"
                    },

                    tooltip: {

                        callbacks: {

                            label: function (context) {

                                const value =
                                    context.raw;

                                const share =
                                    summary.generation > 0

                                    ? value /
                                      summary.generation * 100

                                    : 0;

                                return context.label +
                                    ": " +
                                    formatChartNumber(value) +
                                    " кВт·ч (" +
                                    share.toFixed(1) +
                                    "%)";

                            }

                        }

                    }

                }

            }

        }

    );

}


// 13. Обновление графиков выбранного дня

function updateSelectedDayCharts(hourlyBalance) {

    const day = Number(

        document.getElementById(
            "selectedDay"
        ).value

    );

    drawHourlyChart(hourlyBalance, day);

    drawNetExchangeChart(hourlyBalance, day);

}


// 14. Построение всех графиков

function renderBalanceCharts(
    hourlyBalance,
    summary
) {

    clearBalanceCharts();

    if (typeof Chart === "undefined") {

        throw new Error(
            "Библиотека Chart.js не загружена"
        );

    }

    fillDaySelector(hourlyBalance);

    updateSelectedDayCharts(hourlyBalance);

    drawDailyChart(hourlyBalance);

    if (summary.generation > 0) {

        drawGenerationStructureChart(summary);

    }

}
