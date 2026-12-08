
// ==========================================
// PVmarket
// Экспорт энергетического баланса в Excel
// ==========================================


// 1. Добавление листа в книгу Excel

function addExcelSheet(
    workbook,
    sheetName,
    rows,
    columnWidths
) {

    const worksheet =
        XLSX.utils.aoa_to_sheet(rows);


    // Настраиваем ширину столбцов

    worksheet["!cols"] =
        columnWidths.map(width => ({

            wch: width

        }));


    // Добавляем лист в книгу

    XLSX.utils.book_append_sheet(

        workbook,
        worksheet,
        sheetName

    );

}



// 2. Определение статуса месячного сальдо

function getMonthlyBalanceStatus(netExchange) {

    const value =
        Number(netExchange.toFixed(2));

    if (value > 0) {

        return "Сальдо за месяц положительное";

    }

    if (value < 0) {

        return "Сальдо за месяц отрицательное";

    }

    return "Сальдо за месяц нулевое";

}



// 3. Формирование книги Excel

function exportEnergyBalance(

    consumptionData,
    generationData,
    hourlyBalance,
    summary,
    exportLimit,
    generationScale

) {

    // Проверяем наличие результатов

    if (

        !hourlyBalance ||
        hourlyBalance.length === 0 ||
        !summary ||
        !consumptionData ||
        !generationData

    ) {

        throw new Error(
            "Сначала необходимо выполнить расчёт"
        );

    }


    // Проверяем наличие библиотеки

    if (typeof XLSX === "undefined") {

        throw new Error(
            "Библиотека SheetJS не загружена"
        );

    }


    // Создаём новую книгу Excel

    const workbook =
        XLSX.utils.book_new();


    // Определяем расчётный месяц

    const month =
        hourlyBalance[0].month;



    // ======================================
    // ЛИСТ 1. ПАРАМЕТРЫ РАСЧЁТА
    // ======================================

    const parameterRows = [

        ["Параметр", "Значение", "Единица измерения"],

        [
            "Расчётный месяц",
            month,
            ""
        ],

        [
            "Количество часовых интервалов",
            hourlyBalance.length,
            "час"
        ],

        [
            "Лимит выдачи в сеть",
            exportLimit,
            "кВт"
        ],

        [
            "Коэффициент генерации",
            generationScale,
            ""
        ],

        [
            "Продолжительность интервала",
            1,
            "час"
        ],

        [
            "Дата формирования отчёта",
            new Date().toLocaleString("ru-RU"),
            ""
        ],

        [
            "Версия программы",
            "PVmarket v0.3",
            ""
        ]

    ];


    addExcelSheet(

        workbook,

        "Параметры",

        parameterRows,

        [42, 25, 23]

    );



    // ======================================
    // ЛИСТ 2. ИТОГИ МЕСЯЦА
    // ======================================

    const summaryRows = [

        ["Показатель", "Значение", "Единица измерения"],

        [
            "Потребление предприятия",
            summary.consumption,
            "кВт·ч"
        ],

        [
            "Потенциальная выработка СЭС",
            summary.generation,
            "кВт·ч"
        ],

        [
            "Фактическая выработка СЭС",
            summary.actualGeneration,
            "кВт·ч"
        ],

        [
            "Собственное потребление СЭС",
            summary.selfConsumption,
            "кВт·ч"
        ],

        [
            "Покупка электроэнергии из сети",
            summary.importEnergy,
            "кВт·ч"
        ],

        [
            "Выдача электроэнергии в сеть",
            summary.exportEnergy,
            "кВт·ч"
        ],

        [
            "Ограничение генерации",
            summary.curtailment,
            "кВт·ч"
        ],

        [
            "Сальдо электроэнергии за месяц",
            summary.netExchange,
            "кВт·ч"
        ],

        [
            "Статус месячного сальдо",
            getMonthlyBalanceStatus(
                summary.netExchange
            ),
            ""
        ],

        [
            "Доля покрытия потребления",
            summary.coverageRatio,
            "%"
        ],

        [
            "Доля собственного потребления генерации",
            summary.selfConsumptionRatio,
            "%"
        ]

    ];


    addExcelSheet(

        workbook,

        "Итоги месяца",

        summaryRows,

        [48, 42, 23]

    );



    // ======================================
    // ЛИСТ 3. ИСХОДНЫЕ ДАННЫЕ
    // ======================================

    const sourceRows = [

        [

            "Месяц",

            "Число",

            "Час",

            "Потребление, кВт·ч",

            "Исходная генерация, кВт·ч"

        ]

    ];


    for (
        let i = 0;
        i < consumptionData.length;
        i++
    ) {

        const consumption =
            consumptionData[i];

        const generation =
            generationData[i];


        sourceRows.push([

            consumption.month,

            consumption.day,

            consumption.hour,

            consumption.value,

            generation.value

        ]);

    }


    addExcelSheet(

        workbook,

        "Исходные данные",

        sourceRows,

        [12, 12, 10, 28, 32]

    );



    // ======================================
    // ЛИСТ 4. ПОЧАСОВОЙ ЭНЕРГОБАЛАНС
    // ======================================

    const hourlyRows = [

        [

            "Месяц",

            "Число",

            "Час",

            "Возможная выработка СЭС, кВт·ч",

            "Потребление, кВт·ч",

            "Энергобаланс, кВт·ч",

            "Собственное потребление, кВт·ч",

            "Покупка из сети, кВт·ч",

            "Выдача в сеть, кВт·ч",

            "Ограничение генерации, кВт·ч",

            "Фактическая выработка СЭС, кВт·ч"

        ]

    ];


    for (const row of hourlyBalance) {

        hourlyRows.push([

            row.month,

            row.day,

            row.hour,

            row.generation,

            row.consumption,

            row.netExchange,

            row.selfConsumption,

            row.importEnergy,

            row.exportEnergy,

            row.curtailment,

            row.actualGeneration

        ]);

    }


    // Добавляем итоговую строку за месяц

    hourlyRows.push([

        "ИТОГО",

        "",

        "",

        summary.generation,

        summary.consumption,

        summary.netExchange,

        summary.selfConsumption,

        summary.importEnergy,

        summary.exportEnergy,

        summary.curtailment,

        summary.actualGeneration

    ]);


    addExcelSheet(

        workbook,

        "Почасовой баланс",

        hourlyRows,

        [12, 12, 10, 37, 27, 27, 37, 30, 30, 37, 38]

    );



    // ======================================
    // ЛИСТ 5. СУТОЧНЫЙ ЭНЕРГОБАЛАНС
    // ======================================

    const dailyBalance =
        aggregateByDay(hourlyBalance);


    const dailyRows = [

        [

            "Месяц",

            "Число",

            "Возможная выработка СЭС, кВт·ч",

            "Потребление, кВт·ч",

            "Энергобаланс, кВт·ч",

            "Собственное потребление, кВт·ч",

            "Покупка из сети, кВт·ч",

            "Выдача в сеть, кВт·ч",

            "Ограничение генерации, кВт·ч",

            "Фактическая выработка СЭС, кВт·ч"

        ]

    ];


    for (const row of dailyBalance) {

        dailyRows.push([

            row.month,

            row.day,

            row.generation,

            row.consumption,

            row.netExchange,

            row.selfConsumption,

            row.importEnergy,

            row.exportEnergy,

            row.curtailment,

            row.actualGeneration

        ]);

    }


    dailyRows.push([

        "ИТОГО",

        "",

        summary.generation,

        summary.consumption,

        summary.netExchange,

        summary.selfConsumption,

        summary.importEnergy,

        summary.exportEnergy,

        summary.curtailment,

        summary.actualGeneration

    ]);


    addExcelSheet(

        workbook,

        "Суточный баланс",

        dailyRows,

        [12, 12, 37, 27, 27, 37, 30, 30, 37, 38]

    );



    // ======================================
    // СОХРАНЕНИЕ ФАЙЛА
    // ======================================

    const monthString =
        String(month).padStart(2, "0");


    const fileName =

        "PVmarket_Энергобаланс_" +

        monthString +

        ".xlsx";


    XLSX.writeFile(

        workbook,

        fileName

    );

}
