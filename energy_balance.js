
// ==========================================
// PVmarket
// Расчётное ядро энергетического баланса
// Эталон: Общая PVmarket(1).xlsx
// ==========================================


// 1. Расчёт энергетического баланса одного часа

function calculateHourBalance(
    consumption,
    generation,
    exportLimit
) {

    // Оригинальная формула Excel:
    // =IF((D2-E2)>150,-150,(E2-D2))

    const netExchange =
        (generation - consumption) > exportLimit
            ? -exportLimit
            : consumption - generation;


    // Покупка электроэнергии из сети

    const importEnergy =
        Math.max(netExchange, 0);


    // Выдача электроэнергии в сеть

    const exportEnergy =
        Math.max(-netExchange, 0);


    // Собственное потребление генерации СЭС

    const selfConsumption =
        consumption - importEnergy;


    // Фактическая выработка СЭС

    const actualGeneration =
        selfConsumption + exportEnergy;


    // Ограничение потенциальной генерации

    const curtailment =
        Math.max(
            generation - actualGeneration,
            0
        );


    // Возвращаем результаты за один час

    return {

        consumption,
        generation,
        selfConsumption,
        importEnergy,
        exportEnergy,
        curtailment,
        actualGeneration,
        netExchange

    };

}



// 2. Расчёт почасового баланса за месяц

function calculateEnergyBalance(
    consumptionData,
    generationData,
    exportLimit,
    generationScale
) {

    // Проверяем лимит выдачи

    if (
        !Number.isFinite(exportLimit) ||
        exportLimit < 0
    ) {

        throw new Error(
            "Некорректный лимит выдачи в сеть"
        );

    }


    // Проверяем коэффициент генерации

    if (
        !Number.isFinite(generationScale) ||
        generationScale < 0
    ) {

        throw new Error(
            "Некорректный коэффициент генерации"
        );

    }


    // Проверяем исходные профили

    if (
        !consumptionData ||
        !generationData ||
        consumptionData.length === 0 ||
        consumptionData.length !== generationData.length
    ) {

        throw new Error(
            "Исходные профили несовместимы"
        );

    }


    // Массив почасовых результатов

    const hourlyBalance = [];


    // Выполняем расчёт каждого часа

    for (
        let i = 0;
        i < consumptionData.length;
        i++
    ) {

        const consumptionRow =
            consumptionData[i];

        const generationRow =
            generationData[i];


        // Сопоставляем часы

        if (
            getHourKey(consumptionRow) !==
            getHourKey(generationRow)
        ) {

            throw new Error(
                "Почасовые интервалы не совпадают"
            );

        }


        // Получаем исходные значения

        const consumption =
            consumptionRow.value;

        const generation =
            generationRow.value * generationScale;


        // Проверяем значения

        if (
            !Number.isFinite(consumption) ||
            !Number.isFinite(generation) ||
            consumption < 0 ||
            generation < 0
        ) {

            throw new Error(
                "Некорректные энергетические данные"
            );

        }


        // Рассчитываем баланс по формуле Excel

        const balance = calculateHourBalance(

            consumption,
            generation,
            exportLimit

        );


        // Проверяем баланс потребления

        const consumptionError = Math.abs(

            consumption -
            balance.selfConsumption -
            balance.importEnergy

        );


        // Проверяем баланс генерации

        const generationError = Math.abs(

            generation -
            balance.selfConsumption -
            balance.exportEnergy -
            balance.curtailment

        );


        // Допустимая погрешность вычислений

        const tolerance = 0.000001 * Math.max(

            1,
            consumption,
            generation

        );


        if (
            consumptionError > tolerance ||
            generationError > tolerance
        ) {

            throw new Error(

                "Нарушение энергетического баланса: " +
                getHourKey(consumptionRow)

            );

        }


        // Сохраняем результат расчёта часа

        hourlyBalance.push({

            month: consumptionRow.month,
            day: consumptionRow.day,
            hour: consumptionRow.hour,

            ...balance

        });

    }


    return hourlyBalance;

}



// 3. Итоговый баланс за месяц

function calculateBalanceSummary(hourlyBalance) {

    const summary = {

        consumption: 0,
        generation: 0,
        selfConsumption: 0,
        importEnergy: 0,
        exportEnergy: 0,
        curtailment: 0,
        actualGeneration: 0,
        netExchange: 0

    };


    // Суммируем почасовые значения

    for (const row of hourlyBalance) {

        for (const key of Object.keys(summary)) {

            summary[key] += row[key];

        }

    }


    // Доля покрытия потребления предприятия

    summary.coverageRatio =
        summary.consumption > 0
            ? summary.selfConsumption /
              summary.consumption * 100
            : null;


    // Доля собственного потребления генерации

    summary.selfConsumptionRatio =
        summary.generation > 0
            ? summary.selfConsumption /
              summary.generation * 100
            : null;


    return summary;

}
