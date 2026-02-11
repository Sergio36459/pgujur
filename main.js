function showSection(section) {
    const infoCard = document.getElementById('infoCard');
    const loginContainer = document.getElementById('loginContainer');
    const infoTitle = document.getElementById('infoTitle');
    const infoText = document.getElementById('infoText');
    const navButtons = document.querySelectorAll('.nav-button');

    navButtons.forEach(btn => {
        btn.classList.remove('active');
    });

    if (section === 'main') {
        navButtons[0].classList.add('active');
        infoCard.style.display = 'none';
        loginContainer.style.display = 'block';
    } else if (section === 'parents') {
        navButtons[1].classList.add('active');
        infoTitle.textContent = 'Инструкция по работе с дневником для Преподавателей';
        infoText.textContent = 'Электронный классный журнал для школы — это новейшая система учета успеваемости. Прекрасный инструмент для администрации и учителей, который облегчает их каждодневную бумажную рутину.';
        loginContainer.style.display = 'none';
        infoCard.style.display = 'block';
    } else if (section === 'teachers') {
        navButtons[2].classList.add('active');
        infoTitle.textContent = 'Инструкция по работе с журналом студентам';
        infoText.textContent = 'Для регистрации в Электронном журнале вам необходимо получить приглашение с индивидуальным кодом у куратора Электронного журнала. Далее следуя инструкции пройти процедуру регистрации.';
        loginContainer.style.display = 'none';
        infoCard.style.display = 'block';
    }
}

// Функция загрузки пользователей из data/json/accounts.json
async function loadUsers() {
    try {
        const response = await fetch('../data/json/accounts.json');
        if (!response.ok) {
            throw new Error('Ошибка загрузки пользователей');
        }
        return await response.json();
    } catch (error) {
        console.error('Ошибка загрузки accounts.json:', error);
        return [];
    }
}

// Функция обработки входа
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');
    
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';
    
    console.log('🔐 Попытка входа:', { email, password });
    
    // Загружаем пользователей из accounts.json
    const users = await loadUsers();
    
    console.log('👥 Загружены пользователи:', users);
    
    // Проверяем существование пользователя
    const user = users.find(u => u.email === email && u.password === password);
    
    console.log('🔍 Найденный пользователь:', user);
    
    if (user) {
        console.log('✅ Авторизация успешна для:', email);
        successMessage.style.display = 'block';
        errorMessage.style.display = 'none';
        
        // Сохраняем данные в localStorage (более надежно, чем sessionStorage)
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', email);
        localStorage.setItem('userData', JSON.stringify(user));
        
        console.log('💾 Данные сохранены в localStorage');
        
        // Определяем страницу для перенаправления
        let redirectPage = '../main.html'; // По умолчанию
        
        // Проверяем роль пользователя
        if (user.access === 'ADMIN' || user.access === 'admin') {
            redirectPage = '../main.html';
        } else if (user.access === 'TEACHER' || user.access === 'teacher' || user.access === 'prepod') {
            redirectPage = '../pr-attendance.html';
        } else if (user.access === 'STUDENT' || user.access === 'student') {
            redirectPage = '../main.html';
        }
        
        console.log('🔄 Перенаправление на:', redirectPage);
        
        setTimeout(() => {
            window.location.href = redirectPage;
        }, 1000);
    } else {
        console.log('❌ Ошибка авторизации');
        errorMessage.style.display = 'block';
        successMessage.style.display = 'none';
        document.getElementById('password').value = '';
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 Страница index.html загружена');
    document.getElementById('infoCard').style.display = 'none';
    showSection('main');
    
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        console.log('📝 Форма входа найдена');
        loginForm.addEventListener('submit', handleLogin);
    } else {
        console.error('❌ Форма входа не найдена!');
    }
    
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';
});