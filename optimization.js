
// ==========================================
// PVmarket
// Оптимизация мощности солнечной электростанции
// ==========================================


// Расчёт одного варианта мощности СЭС

function calculatePowerScenario(

    consumption,
    generation,
    tariff,
    parameters,
    power

) {

    // Коэффициент масштабирования генерации

    const scale =
        power / parameters.basePower;


    // Расчёт почасового энергетического баланса

    const hourly = calculateEnergyBalance(

        consumption,
        generation,
        parameters.exportLimit,
        scale

    );


    // Итоговые энергетические показатели

    const summary =
        calculateBalanceSummary(hourly);


    // Экономический эффект

    const economics =
        calculateElectricityCost(summary, tariff);


    // Капитальные затраты

    const capex =
        power * parameters.specificCapex;


    // Эффект на рубль инвестиций за месяц

    const monthlyEfficiency =
        capex > 0
            ? economics.saving / capex * 100
            : null;


    // Условный срок окупаемости

    const paybackMonths =
        capex > 0 && economics.saving > 0
            ? capex / economics.saving
            : null;


    const result = {

        power,
        scale,
        capex,

        generation:
            summary.generation,

        selfConsumption:
            summary.selfConsumption,

        importEnergy:
            summary.importEnergy,

        exportEnergy:
            summary.exportEnergy,

        curtailment:
            summary.curtailment,

        netExchange:
            summary.netExchange,

        coverageRatio:
            summary.coverageRatio,

        costBefore:
            economics.costBefore,

        purchaseCost:
            economics.purchaseCost,

        saleRevenue:
            economics.saleRevenue,

        costAfter:
            economics.costAfter,

        effect:
            economics.saving,

        monthlyEfficiency,
        paybackMonths

    };

    if (
        !Object.values(result).every(
            value =>
                value === null ||
                Number.isFinite(value)
        )
    ) {
        throw new Error(
            "Некорректный результат оптимизации"
        );
    }

    return result;

}



// Перебор всех вариантов мощности

function optimizeSolarPower(

    consumption,
    generation,
    tariff,
    parameters

) {

    const {

        basePower,
        specificCapex,
        minPower,
        maxPower,
        powerStep,
        exportLimit,
        criterion,
        maxPayback

    } = parameters;


    // Проверка параметров

    const values = [

        basePower,
        specificCapex,
        minPower,
        maxPower,
        powerStep,
        exportLimit

    ];

    if (!values.every(Number.isFinite)) {
        throw new Error(
            "Заполните все параметры оптимизации"
        );
    }

    if (
        basePower <= 0 ||
        specificCapex <= 0 ||
        minPower < 0 ||
        maxPower <= 0 ||
        maxPower < minPower ||
        powerStep <= 0 ||
        exportLimit < 0
    ) {
        throw new Error(
            "Некорректные параметры оптимизации"
        );
    }

    if (
        !["efficiency", "effect", "payback"]
            .includes(criterion)
    ) {
        throw new Error(
            "Неизвестный критерий оптимизации"
        );
    }

    if (
        criterion === "payback" &&
        (
            !Number.isFinite(maxPayback) ||
            maxPayback <= 0
        )
    ) {
        throw new Error(
            "Укажите предельную окупаемость"
        );
    }


    // Ограничиваем число вариантов,
    // чтобы браузер не зависал

    const steps = Math.floor(
        (maxPower - minPower) / powerStep
    );

    if (steps + 2 > 2000) {
        throw new Error(
            "Слишком много вариантов. " +
            "Увеличьте шаг мощности."
        );
    }


    // Формируем список мощностей

    const powers = [];

    for (let i = 0; i <= steps; i++) {

        const power =
            minPower + i * powerStep;

        powers.push(power);

    }


    // Добавляем верхнюю границу,
    // если она не совпала с шагом

    const lastPower =
        powers[powers.length - 1];

    if (maxPower - lastPower > 0.000001) {
        powers.push(maxPower);
    }


    // Рассчитываем все сценарии

    const scenarios = [];

    for (const power of powers) {

        scenarios.push(

            calculatePowerScenario(

                consumption,
                generation,
                tariff,
                parameters,
                power

            )

        );

    }


    // Исключаем нулевую мощность
    // и варианты без положительного эффекта

    let candidates = scenarios.filter(

        row =>
            row.power > 0 &&
            row.effect > 0

    );


    // Ограничение по условной окупаемости

    if (criterion === "payback") {

        candidates = candidates.filter(

            row =>
                row.paybackMonths !== null &&
                row.paybackMonths <= maxPayback

        );

    }


    // Определяем лучший вариант

    let best = null;

    for (const row of candidates) {

        if (!best) {
            best = row;
            continue;
        }

        const currentScore =
            criterion === "efficiency"
                ? row.monthlyEfficiency
                : row.effect;

        const bestScore =
            criterion === "efficiency"
                ? best.monthlyEfficiency
                : best.effect;


        // При практически одинаковой эффективности
        // выбираем вариант с большим эффектом

        const tolerance = 0.00000001 * Math.max(
            1,
            Math.abs(currentScore),
            Math.abs(bestScore)
        );

        if (

            currentScore > bestScore + tolerance ||

            (
                Math.abs(currentScore - bestScore)
                    <= tolerance &&
                row.effect > best.effect
            )

        ) {

            best = row;

        }

    }


    return {

        scenarios,
        best

    };

}
