
// ==========================================
// PVmarket
// Управление модулем энергетического баланса
// ==========================================


// 1. Хранение исходных данных

let consumptionData = null;
let generationData = null;

let hourlyBalance = null;
let balanceSummary = null;


// 2. Элементы интерфейса

const consumptionInput =
    document.getElementById("consumptionFile");

const generationInput =
    document.getElementById("generationFile");

const calculateButton =
    document.getElementById("calculateBalance");

const exportLimitInput =
    document.getElementById("exportLimit");

const generationScaleInput =
    document.getElementById("generationScale");

const selectedDayInput =
    document.getElementById("selectedDay");


// 3. Форматирование чисел

function formatEnergy(value) {

    return value.toLocaleString("ru-RU", {
        maximumFractionDigits: 2
    });

}


// 4. Проверка готовности исходных данных

function updateInputStatus() {

    const error =
        document.getElementById("balanceError");

    const status =
        document.getElementById("balanceStatus");

    calculateButton.disabled = true;

    if (!consumptionData || !generationData) {

        error.textContent = "";

        status.textContent =
            "Необходимо загрузить оба файла";

        return;

    }

    if (

        consumptionData.length !==
        generationData.length ||

        consumptionData.some((row, index) =>

            getHourKey(row) !==
            getHourKey(generationData[index])

        )

    ) {

        error.textContent =
            "Периоды потребления и генерации не совпадают";

        status.textContent =
            "Исходные данные несовместимы";

        return;

    }

    const exportLimit =
        exportLimitInput.valueAsNumber;

    const generationScale =
        generationScaleInput.valueAsNumber;

    if (

        !Number.isFinite(exportLimit) ||
        exportLimit < 0 ||

        !Number.isFinite(generationScale) ||
        generationScale < 0

    ) {

        error.textContent =
            "Проверьте параметры расчёта";

        status.textContent =
            "Некорректные параметры";

        return;

    }

    error.textContent = "";

    calculateButton.disabled = false;

    status.textContent =
        "Оба файла успешно загружены и проверены. " +
        "Можно выполнить расчёт энергобаланса.";

}


// 5. Загрузка Excel-файлов

function connectFileInput(input, statusId, type) {

    let requestId = 0;

    input.addEventListener("change", async function () {

        const currentRequest = ++requestId;

        const status =
            document.getElementById(statusId);

        const file = input.files[0];

        if (type === "consumption") {

            consumptionData = null;

        } else {

            generationData = null;

        }

        clearBalanceResults();

        updateInputStatus();

        if (!file) {

            status.textContent = "Файл не выбран";
            status.style.color = "#68756e";

            return;

        }

        status.textContent = "Чтение файла...";
        status.style.color = "#68756e";

        try {

            const data = await readExcel(file);

            if (currentRequest !== requestId) {

                return;

            }

            if (type === "consumption") {

                consumptionData = data;

            } else {

                generationData = data;

            }

            const total = sumProfile(data);

            status.textContent =

                `Загружено: ${data.length} часов. ` +

                `Всего: ${formatEnergy(total)} кВт·ч`;

            status.style.color = "#24734c";

            updateInputStatus();

        } catch (err) {

            if (currentRequest !== requestId) {

                return;

            }

            status.textContent = err.message;

            status.style.color = "#b42318";

            updateInputStatus();

        }

    });

}


// 6. Вывод итоговых показателей

function showBalanceSummary(summary) {

    const results = {

        totalConsumption:
            summary.consumption,

        totalGeneration:
            summary.generation,

        totalSelfConsumption:
            summary.selfConsumption,

        totalImport:
            summary.importEnergy,

        totalExport:
            summary.exportEnergy,

        totalCurtailment:
            summary.curtailment,

        coverageRatio:
            summary.coverageRatio,

        selfConsumptionRatio:
            summary.selfConsumptionRatio

    };

    for (const [id, value] of Object.entries(results)) {

        document.getElementById(id).textContent =

            value === null
                ? "—"
                : formatEnergy(value);

    }

}


// 7. Вывод месячного сальдо

function showMonthlyNetExchange(summary) {

    const netExchange = summary.netExchange;

    const valueElement =
        document.getElementById(
            "monthlyNetExchange"
        );

    const statusElement =
        document.getElementById(
            "monthlyNetExchangeStatus"
        );

    const descriptionElement =
        document.getElementById(
            "monthlyNetExchangeDescription"
        );

    const value =
        Number(netExchange.toFixed(2));

    valueElement.textContent =

        (value > 0 ? "+" : "") +

        formatEnergy(value === 0 ? 0 : value);

    if (value > 0) {

        statusElement.textContent =
            "Сальдо за месяц положительное";

        descriptionElement.textContent =
            "Покупка электроэнергии из сети " +
            "превышает выдачу электроэнергии в сеть.";

        valueElement.className =
            "balance-positive";

        statusElement.className =
            "balance-positive";

    } else if (value < 0) {

        statusElement.textContent =
            "Сальдо за месяц отрицательное";

        descriptionElement.textContent =
            "Выдача электроэнергии в сеть " +
            "превышает покупку электроэнергии из сети.";

        valueElement.className =
            "balance-negative";

        statusElement.className =
            "balance-negative";

    } else {

        statusElement.textContent =
            "Сальдо за месяц нулевое";

        descriptionElement.textContent =
            "Покупка и выдача электроэнергии " +
            "равны с точностью до 0,01 кВт·ч.";

        valueElement.className =
            "balance-zero";

        statusElement.className =
            "balance-zero";

    }

}


// 8. Очистка предыдущего расчёта

function clearBalanceResults() {

    hourlyBalance = null;
    balanceSummary = null;

    const ids = [

        "totalConsumption",
        "totalGeneration",
        "totalSelfConsumption",
        "totalImport",
        "totalExport",
        "totalCurtailment",
        "coverageRatio",
        "selfConsumptionRatio"

    ];

    for (const id of ids) {

        document.getElementById(id).textContent = "—";

    }

    const netValue =
        document.getElementById(
            "monthlyNetExchange"
        );

    const netStatus =
        document.getElementById(
            "monthlyNetExchangeStatus"
        );

    const netDescription =
        document.getElementById(
            "monthlyNetExchangeDescription"
        );

    netValue.textContent = "—";
    netValue.className = "";

    netStatus.textContent =
        "Расчёт ещё не выполнен";

    netStatus.className = "";

    netDescription.textContent =
        "Сумма всех почасовых значений " +
        "энергетического баланса";


    // Очищаем графики

    clearBalanceCharts();

    selectedDayInput.innerHTML =
        "<option>Загрузите данные</option>";

    selectedDayInput.disabled = true;

    document.getElementById(
        "chartStatus"
    ).textContent = "";


    // Отключаем выгрузку Excel

    document.getElementById(
        "downloadBalance"
    ).disabled = true;

}


// 9. Выполнение энергетического расчёта

function runBalanceCalculation() {

    const error =
        document.getElementById("balanceError");

    const status =
        document.getElementById("balanceStatus");

    const chartStatus =
        document.getElementById("chartStatus");

    error.textContent = "";

    clearBalanceResults();

    try {

        // Получаем параметры

        const exportLimit =
            exportLimitInput.valueAsNumber;

        const generationScale =
            generationScaleInput.valueAsNumber;


        // Рассчитываем баланс

        hourlyBalance = calculateEnergyBalance(

            consumptionData,
            generationData,
            exportLimit,
            generationScale

        );


        // Рассчитываем итоги за месяц

        balanceSummary =
            calculateBalanceSummary(hourlyBalance);

        if (

            !Object.values(balanceSummary).every(
                value =>
                    value === null ||
                    Number.isFinite(value)
            )

        ) {

            throw new Error(
                "Некорректные итоговые значения"
            );

        }


        // Выводим результаты

showBalanceSummary(balanceSummary);

showMonthlyNetExchange(balanceSummary);


// Активируем скачивание Excel

document.getElementById(
    "downloadBalance"
).disabled = false;

        status.textContent =

            `Расчёт успешно выполнен. ` +

            `Обработано ${hourlyBalance.length} часов.`;

    } catch (err) {

        clearBalanceResults();

        error.textContent = err.message;

        status.textContent =
            "Расчёт не выполнен";

        return;

    }


    // Строим графики отдельно от расчётного ядра

    try {

        renderBalanceCharts(
            hourlyBalance,
            balanceSummary
        );

        chartStatus.style.color = "#24734c";

        chartStatus.textContent =
            balanceSummary.generation > 0

                ? "Графики успешно построены"

                : "Графики построены. " +
                  "Генерация равна нулю, " +
                  "структура генерации отсутствует.";

    } catch (err) {

        clearBalanceCharts();

        selectedDayInput.disabled = true;

        chartStatus.style.color = "#b42318";

        chartStatus.textContent =
            "Расчёт выполнен, но графики " +
            "не удалось построить: " +
            err.message;

    }

}


// 10. Сброс результатов

function invalidateBalance() {

    clearBalanceResults();

    updateInputStatus();

}


// 11. Подключение элементов интерфейса

connectFileInput(

    consumptionInput,

    "consumptionStatus",

    "consumption"

);

connectFileInput(

    generationInput,

    "generationStatus",

    "generation"

);

calculateButton.addEventListener(

    "click",

    runBalanceCalculation

);

exportLimitInput.addEventListener(

    "input",

    invalidateBalance

);

generationScaleInput.addEventListener(

    "input",

    invalidateBalance

);


// 12. Выбор дня для почасовых графиков

selectedDayInput.addEventListener(

    "change",

    function () {

        if (!hourlyBalance) {

            return;

        }

        const chartStatus =
            document.getElementById("chartStatus");

        try {

            updateSelectedDayCharts(hourlyBalance);

            chartStatus.style.color = "#24734c";

            chartStatus.textContent =
                "Почасовые графики обновлены";

        } catch (err) {

            chartStatus.style.color = "#b42318";

            chartStatus.textContent =
                "Не удалось обновить графики: " +
                err.message;

        }

    }

);


// 13. Начальное состояние страницы

clearBalanceResults();

updateInputStatus();

// ==========================================
// Экспорт результатов в Excel
// ==========================================

document.getElementById(

    "downloadBalance"

).addEventListener(

    "click",

    function () {

        const error =
            document.getElementById("balanceError");

        const status =
            document.getElementById("balanceStatus");

        error.textContent = "";

        try {

            if (!hourlyBalance || !balanceSummary) {

                throw new Error(
                    "Сначала выполните расчёт энергобаланса"
                );

            }

            exportEnergyBalance(

                consumptionData,

                generationData,

                hourlyBalance,

                balanceSummary,

                exportLimitInput.valueAsNumber,

                generationScaleInput.valueAsNumber

            );

            status.textContent =
                "Excel-файл сформирован. " +
                "Скачивание запущено.";

        } catch (err) {

            error.textContent =
                "Ошибка формирования Excel: " +
                err.message;

        }

    }

);
