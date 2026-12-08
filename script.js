let cashflowChart = null;
function calculate() {

    // Получаем исходные данные из HTML

    const capacity =
        document.getElementById("capacity").valueAsNumber;

    const specific_yield =
        document.getElementById("specific_yield").valueAsNumber;

    const tariff =
        document.getElementById("tariff").valueAsNumber;

    const capex =
        document.getElementById("capex").valueAsNumber;

    const opex =
        document.getElementById("opex").valueAsNumber;


    // Проверяем исходные данные

    const values = [
        capacity, specific_yield, tariff, capex, opex
    ];

    if (
        !values.every(Number.isFinite) ||
        capacity <= 0 ||
        specific_yield <= 0 ||
        tariff < 0 ||
        capex <= 0 ||
        opex < 0
    ) {
        document.getElementById("error").textContent =
            "Проверьте исходные данные";

        ["generation", "saving", "net_saving", "payback"]
            .forEach(id => {
                document.getElementById(id).textContent = "—";
            });

        return;
    }

    document.getElementById("error").textContent = "";


    // Годовая выработка

    const generation = capacity * specific_yield;


    // Валовая экономия

    const saving = generation * tariff;


    // Чистая годовая экономия

    const net_saving = saving - opex;


    // Простой срок окупаемости

    const payback = net_saving > 0
        ? capex / net_saving
        : null;


    // Выводим результаты на страницу

    document.getElementById("generation").textContent =
        formatNumber(generation) + " кВт·ч";

    document.getElementById("saving").textContent =
        formatNumber(saving) + " ₽";

    document.getElementById("net_saving").textContent =
        formatNumber(net_saving) + " ₽";

    document.getElementById("payback").textContent =
        payback !== null
            ? formatNumber(payback) + " лет"
            : "Не окупается";
            drawCashflowChart(capex, net_saving);

}


// Форматирование чисел

function formatNumber(value) {
    if (cashflowChart !== null) {
    cashflowChart.destroy();
    cashflowChart = null;
}
    return value.toLocaleString("ru-RU", {
        maximumFractionDigits: 2
    });
}


// Запуск расчёта при нажатии кнопки

document.getElementById("calculate")
    .addEventListener("click", calculate);


function drawCashflowChart(capex, net_saving) {

    const years = [];
    const cashflow = [];

    // Рассчитываем денежный поток
    // для каждого года эксплуатации

    for (let year = 0; year <= 25; year++) {

        years.push(year);

        const accumulated =
            -capex + net_saving * year;

        cashflow.push(accumulated / 1000000);
    }

    // Проверяем, загрузилась ли библиотека

    if (typeof Chart === "undefined") {
        return;
    }

    // Удаляем предыдущий график

    if (cashflowChart !== null) {
        cashflowChart.destroy();
    }

    // Получаем область построения графика

    const canvas =
        document.getElementById("cashflowChart");

    // Создаём новый график

    cashflowChart = new Chart(canvas, {

        type: "line",

        data: {
            labels: years,

            datasets: [{
                label: "Денежный поток, млн ₽",
                data: cashflow,
                borderColor: "#24734c",
                backgroundColor: "rgba(36, 115, 76, 0.1)",
                borderWidth: 3,
                pointRadius: 2,
                fill: true,
                tension: 0
            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            scales: {

                x: {
                    title: {
                        display: true,
                        text: "Год эксплуатации"
                    }
                },

                y: {
                    title: {
                        display: true,
                        text: "млн ₽"
                    }
                }

            }

        }

    });

}

// Первый расчёт при открытии страницы

calculate();
