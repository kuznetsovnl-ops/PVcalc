
// ==========================================
// PVmarket
// Интерфейс экономического расчёта
// ==========================================

let tariffData = null;
let economicsResult = null;
let tariffRequestId = 0;


const tariffInput =
    document.getElementById("tariffFile");

const economicsButton =
    document.getElementById("calculateEconomics");

const economicsStatus =
    document.getElementById("economicsStatus");


// Очистка предыдущего расчёта

function clearEconomicsResults() {

    economicsResult = null;

    const ids = [

        "costBefore",
        "purchaseCost",
        "saleRevenue",
        "costAfter",
        "monthlySaving",
        "savingRatio",
        "averageCostAfter"

    ];

    for (const id of ids) {

        document.getElementById(id)
            .textContent = "—";

    }

}


// Проверка готовности исходных данных

function updateEconomicsStatus() {

    clearEconomicsResults();

    economicsButton.disabled = true;

    economicsStatus.style.color = "#68756e";

    document.getElementById(
        "activeBuyTariff"
    ).textContent = "—";

    document.getElementById(
        "activeSellTariff"
    ).textContent = "—";

    if (!tariffData) {

        economicsStatus.textContent =
            "Загрузите файл тарифов";

        return;

    }

    if (!hourlyBalance || !balanceSummary) {

        economicsStatus.textContent =
            "Сначала выполните расчёт энергобаланса";

        return;

    }

    try {

        const month =
            hourlyBalance[0].month;

        const tariff =
            getMonthlyTariff(tariffData, month);

        document.getElementById(
            "activeBuyTariff"
        ).textContent =
            formatEnergy(tariff.buyTariff);

        document.getElementById(
            "activeSellTariff"
        ).textContent =
            formatEnergy(tariff.sellTariff);

        economicsButton.disabled = false;

        economicsStatus.textContent =
            `Выбраны тарифы за месяц ${month}. ` +
            "Можно выполнить расчёт стоимости.";

    } catch (err) {

        economicsStatus.textContent =
            err.message;

        economicsStatus.style.color =
            "#b42318";

    }

}


// Загрузка тарифов

tariffInput.addEventListener(
    "change",
    async function () {

        const requestId = ++tariffRequestId;

        tariffData = null;

        const status =
            document.getElementById("tariffStatus");

        const file = tariffInput.files[0];

        updateEconomicsStatus();

        if (!file) {

            status.textContent =
                "Файл не выбран";

            status.style.color = "#68756e";

            return;

        }

        status.textContent = "Чтение тарифов...";
        status.style.color = "#68756e";

        try {

            const data =
                await readTariffsExcel(file);

            if (requestId !== tariffRequestId) {
                return;
            }

            tariffData = data;

            status.textContent =
                `Загружены тарифы: ${data.size} мес.`;

            status.style.color = "#24734c";

            updateEconomicsStatus();

        } catch (err) {

            if (requestId !== tariffRequestId) {
                return;
            }

            status.textContent = err.message;
            status.style.color = "#b42318";

            updateEconomicsStatus();

        }

    }
);


// Вывод результатов

function showEconomicsResults(result) {

    const values = {

        costBefore:
            result.costBefore,

        purchaseCost:
            result.purchaseCost,

        saleRevenue:
            result.saleRevenue,

        costAfter:
            result.costAfter,

        monthlySaving:
            result.saving,

        savingRatio:
            result.savingRatio,

        averageCostAfter:
            result.averageCostAfter

    };

    for (
        const [id, value]
        of Object.entries(values)
    ) {

        document.getElementById(id)
            .textContent =

                value === null
                    ? "—"
                    : formatEnergy(value);

    }

}


// Выполнение экономического расчёта

function runEconomicsCalculation() {

    clearEconomicsResults();

    try {

        if (!hourlyBalance || !balanceSummary) {

            throw new Error(
                "Сначала рассчитайте энергобаланс"
            );

        }

        const month =
            hourlyBalance[0].month;

        const tariff =
            getMonthlyTariff(tariffData, month);

        economicsResult =
            calculateElectricityCost(

                balanceSummary,
                tariff

            );

        showEconomicsResults(economicsResult);

        economicsStatus.textContent =
            "Расчёт стоимости успешно выполнен";

        economicsStatus.style.color =
            "#24734c";

    } catch (err) {

        clearEconomicsResults();

        economicsStatus.textContent =
            err.message;

        economicsStatus.style.color =
            "#b42318";

    }

}


// Подключение кнопки расчёта

economicsButton.addEventListener(

    "click",
    runEconomicsCalculation

);


// Обновляем состояние после энергобаланса

calculateButton.addEventListener(

    "click",
    updateEconomicsStatus

);


// Сбрасываем экономический результат
// при изменении исходных данных

consumptionInput.addEventListener(

    "change",
    updateEconomicsStatus

);

generationInput.addEventListener(

    "change",
    updateEconomicsStatus

);

exportLimitInput.addEventListener(

    "input",
    updateEconomicsStatus

);

generationScaleInput.addEventListener(

    "input",
    updateEconomicsStatus

);


// Начальное состояние

updateEconomicsStatus();
