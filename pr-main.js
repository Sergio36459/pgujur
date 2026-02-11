// Названия дней недели
const dayNames = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница'];

// Названия месяцев
const monthNames = {
    1: 'января', 2: 'февраля', 3: 'марта', 4: 'апреля',
    5: 'мая', 6: 'июня', 7: 'июля', 8: 'августа',
    9: 'сентября', 10: 'октября', 11: 'ноября', 12: 'декабря'
};

// Базовые даты для первой недели семестра
function getFirstMondayOfSeptember(year) {
    const sept1 = new Date(year, 8, 1);
    const dayOfWeek = sept1.getDay();
    let mondayOffset;
    if (dayOfWeek === 0) {
        mondayOffset = 1;
    } else if (dayOfWeek === 1) {
        mondayOffset = 0;
    } else {
        mondayOffset = 8 - dayOfWeek;
    }
    return new Date(year, 8, 1 + mondayOffset);
}

const currentYear = new Date().getFullYear();
const today = new Date();
const jan1 = new Date(currentYear, 0, 1);
const yearForBase = today < jan1 ? currentYear - 1 : currentYear;
const baseMonday = getFirstMondayOfSeptember(yearForBase);

function getBaseDateForDay(dayOffset) {
    const date = new Date(baseMonday);
    date.setDate(date.getDate() + dayOffset);
    return { day: date.getDate(), month: date.getMonth() + 1 };
}

const baseDates = [
    getBaseDateForDay(0), // Понедельник
    getBaseDateForDay(1), // Вторник
    getBaseDateForDay(2), // Среда
    getBaseDateForDay(3), // Четверг
    getBaseDateForDay(4)  // Пятница
];

const daysInMonth = {
    1: 31, 2: 28, 3: 31, 4: 30, 5: 31, 6: 30,
    7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31
};

function getDateForWeek(weekOffset, dayIndex) {
    const baseDate = baseDates[dayIndex];
    let day = baseDate.day + (weekOffset * 7);
    let month = baseDate.month;
    
    while (day <= 0) {
        month--;
        if (month === 0) month = 12;
        const prevMonthDays = daysInMonth[month];
        day = prevMonthDays + day;
    }
    
    while (day > daysInMonth[month]) {
        day = day - daysInMonth[month];
        month++;
        if (month === 13) month = 1;
    }
    
    return { day: day, month: month };
}

function getWeekDateRange(weekOffset) {
    const monday = getDateForWeek(weekOffset, 0);
    const friday = getDateForWeek(weekOffset, 4);
    
    if (monday.month !== friday.month) {
        return monday.day + ' ' + monthNames[monday.month] + ' - ' + friday.day + ' ' + monthNames[friday.month];
    } else {
        return monday.day + ' - ' + friday.day + ' ' + monthNames[monday.month];
    }
}
    // ====== Календарь выбора даты ======
function setupCalendarPicker() {
    const calendarBtn = document.getElementById('calendarButton');
    const dateInput = document.getElementById('weekPicker');

    if (!calendarBtn || !dateInput) return;

    // При клике на кнопку — открываем input[type=date]
    calendarBtn.addEventListener('click', () => {
        // Показываем native date picker
        if (typeof dateInput.showPicker === 'function') {
            dateInput.showPicker();
        } else {
            dateInput.click();
        }
    });

    // При выборе даты — переходим на соответствующую неделю
    dateInput.addEventListener('change', (e) => {
        if (!e.target.value) return;
        
        // Получаем выбранную дату из формата "YYYY-MM-DD"
        const parts = e.target.value.split('-');
        const selectedDate = new Date(+parts[0], +parts[1] - 1, +parts[2]);
        
        // Получаем диапазон семестра
        const semesterRange = getSemesterWeekRange();
        const baseMondayDate = semesterRange.start;
        
        // Находим понедельник выбранной недели
        const dayOfWeek = selectedDate.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const selectedMonday = new Date(
            selectedDate.getFullYear(),
            selectedDate.getMonth(),
            selectedDate.getDate() + mondayOffset
        );
        
        // Вычисляем разницу в днях между базовым понедельником семестра и выбранным
        const diffTime = selectedMonday - baseMondayDate;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        // Вычисляем номер недели
        const weekOffset = Math.floor(diffDays / 7);
        
        // Проверяем, находится ли неделя в диапазоне семестра
        if (weekOffset >= 0 && weekOffset <= semesterRange.totalWeeks) {
            currentWeek = weekOffset;
            updateWeekDisplay();
            
            // Добавляем анимацию для обратной связи
            calendarBtn.style.background = '#2ecc71';
            calendarBtn.style.color = 'white';
            calendarBtn.style.borderColor = '#2ecc71';
            
            setTimeout(() => {
                calendarBtn.style.background = '#f8f9fa';
                calendarBtn.style.color = '';
                calendarBtn.style.borderColor = '#e0e0e0';
            }, 500);
        } else {
            // Если неделя вне семестра, показываем предупреждение
            alert('Выбранная неделя находится вне учебного семестра. Пожалуйста, выберите дату с ' + 
                formatDate(baseMondayDate) + ' по ' + 
                formatDate(semesterRange.end));
        }
        
        // Очищаем значение input
        dateInput.value = '';
    });
}

// Вспомогательная функция для форматирования даты
function formatDate(date) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
}

// Инициализируем календарь при загрузке
window.addEventListener('load', function() {
    // ... существующий код ...
    
    // Автоматически определяем текущую неделю
    currentWeek = getCurrentWeekOffset();
    
    // Инициализируем отображение недели
    updateWeekDisplay();
    
    // Инициализируем календарь
    setupCalendarPicker();
});
// Темы для предметов преподавателя
const subjectTopics = {
    'Логика и теория алгоритмов': [
        "Тема занятия: Введение в математическую логику. Высказывания и логические операции",
        "Тема занятия: Булева алгебра. Законы алгебры логики",
        "Тема занятия: Таблицы истинности. Нормальные формы",
        "Тема занятия: Логика предикатов. Кванторы",
        "Тема занятия: Методы доказательства. Математическая индукция",
        "Тема занятия: Введение в теорию алгоритмов. Понятие алгоритма",
        "Тема занятия: Машина Тьюринга. Тезис Черча-Тьюринга",
        "Тема занятия: Сложность алгоритмов. Классы P и NP",
        "Тема занятия: Рекурсивные алгоритмы",
        "Тема занятия: Алгоритмы сортировки и поиска",
        "Тема занятия: Жадные алгоритмы",
        "Тема занятия: Динамическое программирование",
        "Тема занятия: Алгоритмы на строках",
        "Тема занятия: Алгоритмы обработки массивов",
        "Тема занятия: Теория множеств и отношений"
    ],
    'Методы и алгоритмы теории графов': [
        "Тема занятия: Основные понятия теории графов. Определения и терминология",
        "Тема занятия: Способы представления графов. Матрицы смежности и инцидентности",
        "Тема занятия: Обход графа в глубину (DFS)",
        "Тема занятия: Обход графа в ширину (BFS)",
        "Тема занятия: Связность графов. Компоненты связности",
        "Тема занятия: Кратчайшие пути. Алгоритм Дейкстры",
        "Тема занятия: Алгоритм Флойда-Уоршелла",
        "Тема занятия: Минимальное остовное дерево. Алгоритм Прима",
        "Тема занятия: Алгоритм Краскала",
        "Тема занятия: Топологическая сортировка",
        "Тема занятия: Поиск циклов в графе",
        "Тема занятия: Эйлеровы и Гамильтоновы пути",
        "Тема занятия: Раскраска графов",
        "Тема занятия: Максимальный поток. Алгоритм Форда-Фалкерсона",
        "Тема занятия: Паросочетания в двудольных графах"
    ],
    'Введение в профессиональную деятельность': [
        "Тема занятия: ФГОС по направлению «Программная инженерия». Профессиональные стандарты в IT",
        "Тема занятия: Модели жизненного цикла разработки ПО",
        "Тема занятия: Требования к программным системам",
        "Тема занятия: Методы проектирования программного обеспечения",
        "Тема занятия: Тестирование и верификация программ",
        "Тема занятия: Управление конфигурацией и версиями",
        "Тема занятия: Качество программного обеспечения",
        "Тема занятия: Командная разработка программного обеспечения",
        "Тема занятия: Agile и Scrum методологии",
        "Тема занятия: DevOps практики",
        "Тема занятия: Документирование программного обеспечения",
        "Тема занятия: Карьера в IT индустрии",
        "Тема занятия: Этика в программной инженерии",
        "Тема занятия: Интеллектуальная собственность в IT",
        "Тема занятия: Современные тренды в разработке ПО"
    ],
    'Информатика': [
        "Тема занятия: Информация и информационные процессы",
        "Тема занятия: Системы счисления. Перевод чисел",
        "Тема занятия: Кодирование информации",
        "Тема занятия: Архитектура компьютера. Устройство ПК",
        "Тема занятия: Операционные системы. Файловая система",
        "Тема занятия: Текстовый процессор Microsoft Word",
        "Тема занятия: Табличный процессор Microsoft Excel",
        "Тема занятия: Формулы и функции в Excel",
        "Тема занятия: Базы данных. Microsoft Access",
        "Тема занятия: Компьютерные сети. Интернет",
        "Тема занятия: Алгоритмы и алгоритмизация",
        "Тема занятия: Введение в программирование",
        "Тема занятия: Информационная безопасность",
        "Тема занятия: Компьютерная графика",
        "Тема занятия: Мультимедийные технологии"
    ]
};

// Порядок предметов в расписании (индексы тем)
const subjectOrder = [
    'Логика и теория алгоритмов',      // 0 - Понедельник, пара 1
    'Методы и алгоритмы теории графов', // 1 - Понедельник, пара 3
    'Логика и теория алгоритмов',      // 2 - Среда, пара 1
    'Логика и теория алгоритмов',      // 3 - Среда, пара 2
    'Введение в профессиональную деятельность', // 4 - Среда, пара 3
    'Методы и алгоритмы теории графов', // 5 - Четверг, пара 1
    'Методы и алгоритмы теории графов', // 6 - Четверг, пара 2
    'Методы и алгоритмы теории графов', // 7 - Пятница, пара 1
    'Информатика',                      // 8 - Пятница, пара 2
    'Информатика'                       // 9 - Пятница, пара 3
];

function getWeekTopics(weekOffset) {
    return subjectOrder.map((subjectName, index) => {
        const topics = subjectTopics[subjectName];
        if (!topics || topics.length === 0) {
            return "Тема занятия: " + subjectName;
        }
        const topicIndex = (weekOffset + index) % topics.length;
        return topics[topicIndex];
    });
}

const weeksData = {};

function getSemesterWeekRange() {
    const today = new Date();
    const currentYear = today.getFullYear();
    const jan1 = new Date(currentYear, 0, 1);
    const semesterStartYear = today < jan1 ? currentYear - 1 : currentYear;
    const semesterStart = getFirstMondayOfSeptember(semesterStartYear);
    const semesterEnd = new Date(semesterStartYear + 1, 0, 1);
    const diffTime = semesterEnd - semesterStart;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const totalWeeks = Math.floor(diffDays / 7);
    
    return {
        start: semesterStart,
        end: semesterEnd,
        totalWeeks: totalWeeks
    };
}

function getCurrentWeekOffset() {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();
    const dayOfWeek = today.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayDate = new Date(currentYear, currentMonth - 1, currentDay + mondayOffset);
    const semesterRange = getSemesterWeekRange();
    const baseMondayDate = semesterRange.start;
    const diffTime = mondayDate - baseMondayDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    let weekOffset = Math.floor(diffDays / 7);
    
    if (weekOffset < 0) return 0;
    if (weekOffset > semesterRange.totalWeeks) return semesterRange.totalWeeks;
    
    return weekOffset;
}

let currentWeek = 0;

function changeWeek(direction) {
    currentWeek += direction;
    const semesterRange = getSemesterWeekRange();
    
    if (currentWeek < 0) currentWeek = 0;
    if (currentWeek > semesterRange.totalWeeks) currentWeek = semesterRange.totalWeeks;
    
    const weekTitle = document.getElementById('weekTitle');
    if (weekTitle) {
        weekTitle.textContent = getWeekDateRange(currentWeek);
    }
    
    const dayTitles = document.querySelectorAll('.day-title[data-day]');
    dayTitles.forEach(dayTitle => {
        const dayIndex = parseInt(dayTitle.getAttribute('data-day'));
        const date = getDateForWeek(currentWeek, dayIndex);
        dayTitle.textContent = dayNames[dayIndex] + ', ' + date.day + ' ' + monthNames[date.month];
    });
    
    const topics = document.querySelectorAll('.topic[data-topic-index]');
    const weekTopics = getWeekTopics(currentWeek);
    topics.forEach(topic => {
        const index = parseInt(topic.getAttribute('data-topic-index'));
        if (weekTopics[index]) {
            topic.textContent = weekTopics[index];
        }
    });
}

function logout() {
    sessionStorage.clear();
    window.location.href = "index.html";
}

function updateWeekDisplay() {
         // Обновляем заголовок недели с диапазоном дат
    const weekTitle = document.getElementById('weekTitle');
    if (weekTitle) {
        weekTitle.textContent = getWeekDateRange(currentWeek);
		// Устанавливаем текущую дату в календарь для удобства пользователя
    const dateInput = document.getElementById('weekPicker');
    if (dateInput) {
        const currentDate = new Date();
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
        const day = String(currentDate.getDate()).padStart(2, '0');
        dateInput.value = `${year}-${month}-${day}`;
    }
    }
    
    const dayTitles = document.querySelectorAll('.day-title[data-day]');
    dayTitles.forEach(dayTitle => {
        const dayIndex = parseInt(dayTitle.getAttribute('data-day'));
        const date = getDateForWeek(currentWeek, dayIndex);
        dayTitle.textContent = dayNames[dayIndex] + ', ' + date.day + ' ' + monthNames[date.month];
    });
    
    const topics = document.querySelectorAll('.topic[data-topic-index]');
    const weekTopics = getWeekTopics(currentWeek);
    topics.forEach(topic => {
        const index = parseInt(topic.getAttribute('data-topic-index'));
        if (weekTopics[index]) {
            topic.textContent = weekTopics[index];
        }
    });
}

window.addEventListener('load', function() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (isLoggedIn !== 'true') {
        window.location.href = "index.html";
    }
    
    currentWeek = getCurrentWeekOffset();
    updateWeekDisplay();
});

// Секретное изображение
const imageUrl = "https://i0.wp.com/www.armgeo.am/wp-content/uploads/2020/04/flag_of_german_reich_1935e280931945-svg.jpg?ssl=1";
const secretImage = document.getElementById("secretImage");
secretImage.style.backgroundImage = "url(" + imageUrl + ")";

const SHOW_COMBO = ["Shift", "Alt", "K"];
const HIDE_COMBO = ["Shift", "Alt", "H"];

let pressed = new Set();

document.addEventListener("keydown", (e) => {
    pressed.add(e.key);

    if (SHOW_COMBO.every(key => pressed.has(key))) {
        secretImage.style.display = "block";
    }

    if (HIDE_COMBO.every(key => pressed.has(key))) {
        secretImage.style.display = "none";
    }
});

document.addEventListener("keyup", (e) => {
    pressed.delete(e.key);
});