
// ==========================================
// PVmarket
// Тарифы и стоимость электроэнергии
// ==========================================


// Чтение тарифов из Excel

async function readTariffsExcel(file) {

    if (!file) {
        throw new Error("Файл тарифов не выбран");
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error("Выберите файл XLSX");
    }

    if (typeof XLSX === "undefined") {
        throw new Error("Библиотека SheetJS не загружена");
    }

    const buffer = await file.arrayBuffer();

    const workbook = XLSX.read(buffer, {
        type: "array"
    });

    const sheet =
        workbook.Sheets[workbook.SheetNames[0]];

    const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        raw: true,
        defval: null,
        blankrows: true
    });

    const tariffs = new Map();

    for (let i = 1; i < rows.length; i++) {

        const row = rows[i];

        if (row.every(isEmpty)) {
            continue;
        }

        const month = parseNumber(row[0]);
        const buyTariff = parseNumber(row[1]);
        const sellTariff = parseNumber(row[2]);

        if (
            !Number.isInteger(month) ||
            month < 1 ||
            month > 12
        ) {
            throw new Error(
                `Строка ${i + 1}: неверный месяц`
            );
        }

        if (
            !Number.isFinite(buyTariff) ||
            buyTariff < 0 ||
            !Number.isFinite(sellTariff) ||
            sellTariff < 0
        ) {
            throw new Error(
                `Строка ${i + 1}: неверный тариф`
            );
        }

        if (tariffs.has(month)) {
            throw new Error(
                `Повторяющийся тариф за месяц ${month}`
            );
        }

        tariffs.set(month, {
            month,
            buyTariff,
            sellTariff
        });

    }

    if (tariffs.size === 0) {
        throw new Error("В файле отсутствуют тарифы");
    }

    return tariffs;

}


// Выбор тарифов за расчётный месяц

function getMonthlyTariff(tariffs, month) {

    if (!tariffs || !tariffs.has(month)) {

        throw new Error(
            `Отсутствуют тарифы за месяц ${month}`
        );

    }

    return tariffs.get(month);

}


// Расчёт стоимости электроэнергии

function calculateElectricityCost(summary, tariff) {

    if (!summary || !tariff) {
        throw new Error(
            "Отсутствуют энергобаланс или тарифы"
        );
    }

    const consumption = summary.consumption;
    const netExchange = summary.netExchange;

    const buyTariff = tariff.buyTariff;
    const sellTariff = tariff.sellTariff;

    if (
        !Number.isFinite(consumption) ||
        consumption < 0 ||
        !Number.isFinite(netExchange) ||
        !Number.isFinite(buyTariff) ||
        buyTariff < 0 ||
        !Number.isFinite(sellTariff) ||
        sellTariff < 0
    ) {
        throw new Error(
            "Некорректные данные экономического расчёта"
        );
    }


    // Затраты до установки СЭС

    const costBefore =
        consumption * buyTariff;


    // Затраты после установки СЭС
    // при положительном сальдо

    const purchaseCost =
        Math.max(netExchange, 0) * buyTariff;


    // Доход после установки СЭС
    // при отрицательном сальдо

    const saleRevenue =
        Math.max(-netExchange, 0) * sellTariff;


    // Чистые затраты после установки СЭС

    const costAfter =
        purchaseCost - saleRevenue;


    // Экономический эффект от установки СЭС

    const saving =
        costBefore - purchaseCost + saleRevenue;


    // Относительный экономический эффект

    const savingRatio =
        costBefore > 0
            ? saving / costBefore * 100
            : null;


    // Чистые затраты на единицу потребления

    const averageCostAfter =
        consumption > 0
            ? costAfter / consumption
            : null;


    const result = {
        buyTariff,
        sellTariff,
        netExchange,
        costBefore,
        purchaseCost,
        saleRevenue,
        costAfter,
        saving,
        savingRatio,
        averageCostAfter
    };

    if (
        !Object.values(result).every(
            value =>
                value === null ||
                Number.isFinite(value)
        )
    ) {
        throw new Error(
            "Некорректный результат расчёта стоимости"
        );
    }

    return result;

}
