
// Чтение почасового профиля из Excel

async function readExcel(file) {

    // Проверяем наличие файла

    if (!file) {
        throw new Error("Файл не выбран");
    }

    // Проверяем формат файла

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error("Необходимо выбрать файл XLSX");
    }

    // Проверяем загрузку библиотеки

    if (typeof XLSX === "undefined") {
        throw new Error("Библиотека SheetJS не загружена");
    }

    // Считываем содержимое файла

    const buffer = await file.arrayBuffer();

    // Открываем книгу Excel

    const workbook = XLSX.read(buffer, {
        type: "array"
    });

    // Получаем первый лист книги

    const sheetName = workbook.SheetNames[0];

    const sheet = workbook.Sheets[sheetName];

    // Преобразуем лист в массив строк

    const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        raw: true,
        defval: null,
        blankrows: true
    });

    // Массив проверенных данных

    const data = [];

    // Начинаем со второй строки,
    // поскольку первая содержит заголовки

    for (let i = 1; i < rows.length; i++) {

        const row = rows[i];

        // Пропускаем пустые строки

        if (row.every(isEmpty)) {
            continue;
        }

        // Пропускаем техническую строку:
        // нет даты и часа, энергия равна нулю

        if (
            row.slice(0, 3).length === 3 &&
            row.slice(0, 3).every(isEmpty) &&
            (row[3] === 0 || isEmpty(row[3])) &&
            row.slice(4).every(isEmpty)
        ) {
            continue;
        }

        // Получаем значения столбцов

        const month = parseNumber(row[0]);
        const day = parseNumber(row[1]);
        const hour = parseNumber(row[2]);
        const value = parseNumber(row[3]);

        // Проверяем корректность месяца

        if (
            !Number.isInteger(month) ||
            month < 1 ||
            month > 12
        ) {
            throw new Error(
                `Строка ${i + 1}: неверный месяц`
            );
        }

        // Проверяем корректность числа

        if (
            !Number.isInteger(day) ||
            day < 1 ||
            day > 31
        ) {
            throw new Error(
                `Строка ${i + 1}: неверное число`
            );
        }

        // Проверяем корректность часа

        if (
            !Number.isInteger(hour) ||
            hour < 0 ||
            hour > 23
        ) {
            throw new Error(
                `Строка ${i + 1}: неверный час`
            );
        }

        // Проверяем объём электроэнергии

        if (
            !Number.isFinite(value) ||
            value < 0
        ) {
            throw new Error(
                `Строка ${i + 1}: неверный объём электроэнергии`
            );
        }

        // Добавляем строку в массив

        data.push({
            month: month,
            day: day,
            hour: hour,
            value: value
        });

    }

    // Проверяем полноту почасового профиля

    validateProfile(data);

    // Сортируем данные по времени

    data.sort((a, b) =>
        a.month - b.month ||
        a.day - b.day ||
        a.hour - b.hour
    );

    return data;

}


// Проверка пустой ячейки

function isEmpty(value) {

    return value === null ||
           value === undefined ||
           String(value).trim() === "";

}


// Преобразование значения в число

function parseNumber(value) {

    if (isEmpty(value)) {
        return NaN;
    }

    if (typeof value === "number") {
        return value;
    }

    if (typeof value !== "string") {
        return NaN;
    }

    return Number(
        value.trim()
            .replace(/\s/g, "")
            .replace(",", ".")
    );

}


// Формирование уникального ключа часа

function getHourKey(row) {

    return `${row.month}-${row.day}-${row.hour}`;

}


// Проверка полноты почасового профиля

function validateProfile(data) {

    if (data.length === 0) {
        throw new Error("В файле отсутствуют данные");
    }

    const month = data[0].month;

    const keys = new Set();

    let maxDay = 0;

    for (const row of data) {

        // Проверяем единый расчётный месяц

        if (row.month !== month) {
            throw new Error(
                "Файл должен содержать данные за один месяц"
            );
        }

        // Проверяем дублирование часов

        const key = getHourKey(row);

        if (keys.has(key)) {
            throw new Error(
                `Повторяющийся час: ${key}`
            );
        }

        keys.add(key);

        maxDay = Math.max(maxDay, row.day);

    }

    // Определяем продолжительность месяца

    const daysInMonth = [
        31, 28, 31, 30, 31, 30,
        31, 31, 30, 31, 30, 31
    ];

    let expectedDays = daysInMonth[month - 1];

    // Поддерживаем високосный февраль

    if (month === 2 && maxDay === 29) {
        expectedDays = 29;
    }

    // Проверяем допустимость последнего числа

    if (maxDay > expectedDays) {
        throw new Error("Некорректная дата");
    }

    // Проверяем наличие каждого часа месяца

    for (let day = 1; day <= expectedDays; day++) {

        for (let hour = 0; hour < 24; hour++) {

            const key = `${month}-${day}-${hour}`;

            if (!keys.has(key)) {
                throw new Error(
                    `Отсутствуют данные: день ${day}, час ${hour}`
                );
            }

        }

    }

    // Проверяем общее количество часов

    const expectedHours = expectedDays * 24;

    if (data.length !== expectedHours) {

        throw new Error(
            `Ожидалось ${expectedHours} часов, ` +
            `получено ${data.length}`
        );

    }

}


// Расчёт суммы электроэнергии

function sumProfile(data) {

    return data.reduce(
        (sum, row) => sum + row.value,
        0
    );

}
