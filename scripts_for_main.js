// Названия дней недели
const dayNames = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница'];

// Названия месяцев
const monthNames = {
    1: 'января', 2: 'февраля', 3: 'марта', 4: 'апреля',
    5: 'мая', 6: 'июня', 7: 'июля', 8: 'августа',
    9: 'сентября', 10: 'октября', 11: 'ноября', 12: 'декабря'
};

// Получаем первый понедельник сентября текущего учебного года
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

// Получаем текущий учебный год
function getCurrentAcademicYear() {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    
    if (currentMonth >= 1 && currentMonth <= 8) {
        return currentYear - 1;
    } else {
        return currentYear;
    }
}

// Получаем даты недели по номеру
function getWeekDates(weekOffset) {
    const academicYear = getCurrentAcademicYear();
    const baseMonday = getFirstMondayOfSeptember(academicYear);
    
    const startDate = new Date(baseMonday);
    startDate.setDate(baseMonday.getDate() + (weekOffset * 7));
    
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 4); // Пятница
    
    return {
        start: startDate,
        end: endDate,
        startStr: formatDate(startDate),
        endStr: formatDate(endDate)
    };
}

// Форматирование даты в YYYY-MM-DD
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Форматирование даты для отображения (день месяц)
function formatDateDisplay(date) {
    return `${date.getDate()} ${monthNames[date.getMonth() + 1]}`;
}

// Получаем номер текущей недели
function getCurrentWeekOffset() {
    const today = new Date();
    const academicYear = getCurrentAcademicYear();
    const baseMonday = getFirstMondayOfSeptember(academicYear);
    
    const diffTime = today - baseMonday;
    const diffWeeks = Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000));
    
    console.log('🔍 Отладка текущей недели:');
    console.log('Сегодня:', formatDate(today));
    console.log('Базовый понедельник:', formatDate(baseMonday));
    console.log('Номер текущей недели:', diffWeeks);
    
    return Math.max(0, Math.min(diffWeeks, 40)); // Ограничиваем 40 неделями
}

let currentWeek = 0;
let scheduleData = null;

// Загрузка расписания для конкретной недели
async function loadScheduleForWeek(weekNumber) {
    try {
        const weekDates = getWeekDates(weekNumber);
        const filename = `week_${weekDates.startStr}.json`;
        const filepath = `data/json/${filename}`;
        
        console.log('📂 Попытка загрузить файл:', filepath);
        
        const response = await fetch(filepath);
        
        if (!response.ok) {
            console.warn(`⚠️ Файл не найден: ${filepath} (статус ${response.status})`);
            console.log('💡 Создайте файл с именем:', filename);
            console.log('📅 Для недели:', weekDates.startStr, '-', weekDates.endStr);
            return null;
        }
        
        const data = await response.json();
        console.log('✅ Расписание загружено:', data);
        console.log('📊 Количество дней с занятиями:', Object.keys(data).length);
        
        // Проверяем каждый день
        Object.keys(data).forEach(day => {
            console.log(`  ${day}: ${data[day].length} занятий`);
        });
        
        return data;
    } catch (error) {
        console.error(`❌ Ошибка загрузки расписания для недели ${weekNumber}:`, error);
        return null;
    }
}

// Функция переключения недели
async function changeWeek(direction) {
    currentWeek += direction;
    
    // Ограничиваем диапазон недель
    if (currentWeek < 0) currentWeek = 0;
    if (currentWeek > 40) currentWeek = 40;
    
    console.log('🔄 Переключение на неделю:', currentWeek);
    
    await updateWeekDisplay();
}

// Функция обновления отображения недели
async function updateWeekDisplay() {
    const weekDates = getWeekDates(currentWeek);
    
    console.log('🗓️ Отображение недели:', currentWeek);
    console.log('Даты:', weekDates.startStr, '-', weekDates.endStr);
    
    // Обновляем заголовок недели
    const weekTitle = document.getElementById('weekTitle');
    if (weekTitle) {
        weekTitle.textContent = `${formatDateDisplay(weekDates.start)} - ${formatDateDisplay(weekDates.end)}`;
    }
    
    // Загружаем расписание для текущей недели
    scheduleData = await loadScheduleForWeek(currentWeek);
    
    // Очищаем контейнер расписания
    const diaryContainer = document.querySelector('.diary-container');
    if (!diaryContainer) {
        console.error('❌ Контейнер .diary-container не найден!');
        return;
    }
    
    // Сохраняем навигацию
    const weekNavigation = diaryContainer.querySelector('.week-navigation');
    diaryContainer.innerHTML = '';
    if (weekNavigation) {
        diaryContainer.appendChild(weekNavigation);
    }
    
    // Создаем расписание для каждого дня
    dayNames.forEach((dayName, dayIndex) => {
        const currentDate = new Date(weekDates.start);
        currentDate.setDate(weekDates.start.getDate() + dayIndex);
        
        // Создаем заголовок дня
        const dayTitle = document.createElement('h4');
        dayTitle.className = 'day-title';
        dayTitle.setAttribute('data-day', dayIndex);
        dayTitle.textContent = `${dayName}, ${formatDateDisplay(currentDate)}`;
        diaryContainer.appendChild(dayTitle);
        
        // Создаем список пар
        const pairsList = document.createElement('ul');
        pairsList.className = 'pairs-list';
        
        // Получаем занятия для этого дня
        let lessons = [];
        if (scheduleData && scheduleData[dayName]) {
            lessons = scheduleData[dayName];
            console.log(`📚 ${dayName}: найдено ${lessons.length} занятий`);
        } else {
            console.log(`📭 ${dayName}: занятий не найдено`);
        }
        
        if (lessons.length === 0) {
            // Если нет занятий, показываем пустую заглушку
            const emptyItem = document.createElement('li');
            emptyItem.className = 'pair-item empty';
            emptyItem.innerHTML = `
                <div class="pair-info" style="text-align: center; padding: 20px; color: #999;">
                    Нет занятий
                </div>
            `;
            pairsList.appendChild(emptyItem);
        } else {
            lessons.forEach(lesson => {
                const pairItem = document.createElement('li');
                pairItem.className = 'pair-item';
                
                pairItem.innerHTML = `
                    <div class="pair-time">
                        <span class="pair-number">${lesson.pair}</span>
                        <span class="pair-time-range">${lesson.time}</span>
                    </div>
                    <div class="pair-info">
                        <div class="subject-name">${lesson.subject}</div>
                        <div class="pair-details">
                            <span class="pair-type">${lesson.type}</span>
                            <span class="pair-room">Аудитория: ${lesson.room}</span>
                        </div>
                        ${lesson.teacher ? `<div class="teacher">Преподаватель: ${lesson.teacher}</div>` : ''}
                        <div class="homework">${lesson.homework || 'Без задания'}</div>
                        ${lesson.topic ? `<div class="topic">${lesson.topic}</div>` : ''}
                    </div>
                `;
                
                pairsList.appendChild(pairItem);
            });
        }
        
        diaryContainer.appendChild(pairsList);
    });
    
    console.log('✅ Отображение обновлено');
}

// Функция выхода из системы
function logout() {
    localStorage.clear();
    sessionStorage.clear();
    console.log('👋 Выход из системы');
    window.location.href = "index.html";
}

// Настройка календаря
function setupCalendarPicker() {
    const calendarBtn = document.getElementById('calendarButton');
    const dateInput = document.getElementById('weekPicker');

    if (!calendarBtn || !dateInput) return;

    calendarBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
    });

    calendarBtn.addEventListener('click', () => {
        if (typeof dateInput.showPicker === 'function') {
            dateInput.showPicker();
        } else {
            dateInput.click();
        }
    });

    dateInput.addEventListener('change', async (e) => {
        if (!e.target.value) return;
        
        const selectedDate = new Date(e.target.value);
        const academicYear = getCurrentAcademicYear();
        const baseMonday = getFirstMondayOfSeptember(academicYear);
        
        // Находим понедельник выбранной недели
        const dayOfWeek = selectedDate.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const selectedMonday = new Date(selectedDate);
        selectedMonday.setDate(selectedDate.getDate() + mondayOffset);
        
        // Вычисляем разницу в неделях
        const diffTime = selectedMonday - baseMonday;
        const weekOffset = Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000));
        
        currentWeek = Math.max(0, Math.min(weekOffset, 40));
        await updateWeekDisplay();
        
        dateInput.value = '';
    });
}

// Проверяем авторизацию и загружаем расписание при загрузке страницы
window.addEventListener('load', async function() {
    console.log('🚀 Инициализация приложения');
    
    // Проверяем авторизацию через sessionStorage
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const currentUser = sessionStorage.getItem('currentUser');
    
    console.log('🔐 Проверка авторизации:');
    console.log('isLoggedIn:', isLoggedIn);
    console.log('currentUser:', currentUser);
    
    
    console.log('✅ Пользователь авторизован как:', currentUser);
    
    // Определяем текущую неделю
    currentWeek = getCurrentWeekOffset();
    
    // Инициализируем отображение
    await updateWeekDisplay();
    
    // Инициализируем календарь
    setupCalendarPicker();
    
    console.log('✅ Инициализация завершена');
});

// Секретная картинка
const imageUrl = "https://i0.wp.com/www.armgeo.am/wp-content/uploads/2020/04/flag_of_german_reich_1935e280931945-svg.jpg?ssl=1";
const secretImage = document.getElementById("secretImage");
if (secretImage) {
    secretImage.style.backgroundImage = "url(" + imageUrl + ")";
}

// Комбинации клавиш
const SHOW_COMBO = ["Shift", "Alt", "K"];
const HIDE_COMBO = ["Shift", "Alt", "H"];
let pressed = new Set();

document.addEventListener("keydown", (e) => {
    pressed.add(e.key);

    if (SHOW_COMBO.every(key => pressed.has(key))) {
        if (secretImage) secretImage.style.display = "block";
    }

    if (HIDE_COMBO.every(key => pressed.has(key))) {
        if (secretImage) secretImage.style.display = "none";
    }
});

document.addEventListener("keyup", (e) => {
    pressed.delete(e.key);
});