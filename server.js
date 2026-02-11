const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

let PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 5000;

// MIME типы для разных файлов
const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain',
    '.pdf': 'application/pdf'
};

const PUBLIC_HTML_PATHS = new Set([
    '/',
    '/index.html',
    '/registration.html',
    '/forgot-password.html',
    '/create-account.html'
]);

function resolveDataFile(fileName) {
    const candidates = [
        path.join(__dirname, '..', 'data', 'json', fileName),
        path.join(__dirname, 'data', 'json', fileName),
        path.join(__dirname, '..', fileName),
        path.join(__dirname, fileName)
    ];

    return candidates.find(candidate => fs.existsSync(candidate)) || candidates[0];
}

function parseCookies(cookieHeader = '') {
    return cookieHeader.split(';').reduce((acc, rawCookie) => {
        const [key, ...rest] = rawCookie.trim().split('=');
        if (!key) return acc;
        acc[key] = decodeURIComponent(rest.join('='));
        return acc;
    }, {});
}

function isUserAuthorized(email) {
    if (!email) return false;

    const accountsPath = resolveDataFile('accounts.json');
    if (!fs.existsSync(accountsPath)) return false;

    try {
        const accountsData = fs.readFileSync(accountsPath, 'utf8');
        const accounts = JSON.parse(accountsData);
        return Array.isArray(accounts) && accounts.some(account => account.email === email);
    } catch (error) {
        console.error('Ошибка проверки пользователя:', error);
        return false;
    }
}

function resolveStaticRoot() {
    const candidates = [
        __dirname,
        path.join(__dirname, '..')
    ];

    return candidates.find(candidate => fs.existsSync(path.join(candidate, 'index.html'))) || candidates[0];
}

// Получить локальный IP
function getLocalIP() {
    try {
        const interfaces = os.networkInterfaces();
        const candidates = [];
        
        for (const name of Object.keys(interfaces)) {
            const ifaces = interfaces[name];
            if (!ifaces) continue;

            for (const iface of ifaces) {
                if (iface.family === 'IPv4') {
                    const addr = iface.address;
                    const isApipa = addr.startsWith('169.254.');
                    const isLoopback = addr.startsWith('127.');
                    candidates.push({ 
                        iface: name, 
                        address: addr, 
                        internal: !!iface.internal, 
                        isApipa, 
                        isLoopback 
                    });
                }
            }
        }

        for (const c of candidates) {
            if (!c.internal && !c.isLoopback && !c.isApipa) return c.address;
        }
        
        for (const c of candidates) {
            if (!c.isLoopback && !c.isApipa) return c.address;
        }
        
        if (candidates.length) return candidates[0].address;
    } catch(e) {
        console.error('Ошибка при получении IP:', e);
    }
    
    return '127.0.0.1';
}

// Функция для обработки API запросов
function handleApiRequest(req, res) {
    // Устанавливаем CORS заголовки
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Обработка OPTIONS для CORS
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }
    
    // Путь к данным студентов (из data/json)
    const dataPath = resolveDataFile('1_kurs.json');
    
    // Читаем данные студентов
    fs.readFile(dataPath, 'utf8', (err, data) => {
        if (err) {
            console.error('Ошибка чтения файла данных:', err);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ 
                error: 'Не удалось загрузить данные студентов',
                details: err.message 
            }));
            return;
        }
        
        let studentsData = [];
        try {
            const jsonData = JSON.parse(data);
            // Извлекаем данные из структуры phpMyAdmin
            if (Array.isArray(jsonData)) {
                const tableData = jsonData.find(item => item.type === 'table' && item.data);
                if (tableData) {
                    studentsData = tableData.data;
                } else if (jsonData[0] && jsonData[0].id) {
                    studentsData = jsonData;
                }
            }
        } catch (e) {
            console.error('Ошибка парсинга JSON:', e);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Ошибка парсинга данных студентов' }));
            return;
        }
        
        // API для проверки кода (регистрация)
        if (req.url === '/api/check-code' && req.method === 'POST') {
            let body = '';
            req.on('data', chunk => {
                body += chunk.toString();
            });
            
            req.on('end', () => {
                try {
                    const { code } = JSON.parse(body);
                    console.log('Проверка кода:', code);
                    
                    // Ищем студента по коду
                    const student = studentsData.find(s => 
                        s.КодВхода == code || 
                        s.КодВхода === parseInt(code)
                    );
                    
                    if (student) {
                        // Преобразуем данные студента
                        const cleanStudent = {
                            id: parseInt(student.id) || student.id,
                            name: student.Имя || student.name,
                            surname: student.Фамилия || student.surname,
                            patronymic: student.Отчество || student.patronymic,
                            code: parseInt(student.КодВхода) || student.КодВхода,
                            access: student.Access || student.access || 'STUDENT',
                            email: student.eMail || student.email || ''
                        };
                        
                        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                        res.end(JSON.stringify({
                            success: true,
                            student: cleanStudent,
                            message: 'Код подтвержден'
                        }));
                    } else {
                        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
                        res.end(JSON.stringify({ 
                            success: false, 
                            error: 'Неверный пригласительный код' 
                        }));
                    }
                } catch (e) {
                    console.error('Ошибка парсинга тела запроса:', e);
                    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ 
                        error: 'Неверный формат запроса',
                        details: e.message 
                    }));
                }
            });
            
        } 
        // API для создания аккаунта
        else if (req.url === '/api/create-account' && req.method === 'POST') {
            let body = '';
            req.on('data', chunk => {
                body += chunk.toString();
            });
            
            req.on('end', () => {
                try {
                    const { code, email, password, studentId } = JSON.parse(body);
                    console.log('Создание аккаунта для студента ID:', studentId);
                    
                    // Проверяем, что студент существует
                    const student = studentsData.find(s => 
                        s.id == studentId && 
                        (s.КодВхода == code || s.КодВхода === parseInt(code))
                    );
                    
                    if (!student) {
                        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
                        res.end(JSON.stringify({ 
                            success: false, 
                            error: 'Студент не найден' 
                        }));
                        return;
                    }
                    
                    // Путь к файлу с аккаунтами
                    const accountsPath = resolveDataFile('accounts.json');
                    let accounts = [];
                    
                    // Читаем существующие аккаунты
                    try {
                        if (fs.existsSync(accountsPath)) {
                            const accountsData = fs.readFileSync(accountsPath, 'utf8');
                            accounts = JSON.parse(accountsData);
                        }
                    } catch (e) {
                        console.log('Создаем новый файл аккаунтов');
                    }
                    
                    // Проверяем, не занят ли email
                    const emailExists = accounts.find(a => a.email === email);
                    if (emailExists) {
                        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                        res.end(JSON.stringify({ 
                            success: false, 
                            error: 'Этот email уже зарегистрирован' 
                        }));
                        return;
                    }
                    
                    // Создаем новый аккаунт
                    const newAccount = {
                        studentId: studentId,
                        code: code,
                        email: email,
                        password: password,
                        createdAt: new Date().toISOString(),
                        fullName: `${student.Фамилия || student.surname} ${student.Имя || student.name} ${student.Отчество || student.patronymic}`,
                        access: student.Access || student.access
                    };
                    
                    accounts.push(newAccount);
                    
                    // Сохраняем аккаунты
                    fs.writeFileSync(accountsPath, JSON.stringify(accounts, null, 2));
                    
                    // Обновляем email студента в основном файле
                    const updatedStudents = studentsData.map(s => {
                        if (s.id == studentId) {
                            return { ...s, eMail: email };
                        }
                        return s;
                    });
                    
                    // Обновляем основную базу данных
                    const updatedData = JSON.parse(data);
                    if (Array.isArray(updatedData) && updatedData[2]?.type === 'table') {
                        updatedData[2].data = updatedData[2].data.map(s => {
                            if (s.id == studentId) {
                                return { ...s, eMail: email };
                            }
                            return s;
                        });
                    }
                    
                    fs.writeFileSync(dataPath, JSON.stringify(updatedData, null, 2));
                    
                    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({
                        success: true,
                        message: 'Аккаунт успешно создан',
                        account: {
                            email: email,
                            fullName: newAccount.fullName,
                            access: newAccount.access
                        }
                    }));
                    
                } catch (e) {
                    console.error('Ошибка создания аккаунта:', e);
                    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ 
                        success: false, 
                        error: 'Ошибка сервера при создании аккаунта' 
                    }));
                }
            });
            
        }
        // API для входа (авторизации)
        else if (req.url === '/api/login' && req.method === 'POST') {
            let body = '';
            req.on('data', chunk => {
                body += chunk.toString();
            });
            
            req.on('end', () => {
                try {
                    const { email, password } = JSON.parse(body);
                    
                    // Путь к файлу с аккаунтами
                    const accountsPath = resolveDataFile('accounts.json');
                    
                    if (!fs.existsSync(accountsPath)) {
                        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
                        res.end(JSON.stringify({ 
                            success: false, 
                            error: 'Нет зарегистрированных аккаунтов' 
                        }));
                        return;
                    }
                    
                    const accountsData = fs.readFileSync(accountsPath, 'utf8');
                    const accounts = JSON.parse(accountsData);
                    
                    // Ищем аккаунт по email и паролю
                    const account = accounts.find(a => 
                        a.email === email && 
                        a.password === password
                    );
                    
                    if (account) {
                        // Находим студента по ID из аккаунта
                        const student = studentsData.find(s => s.id == account.studentId);
                        
                        if (student) {
                            const cleanStudent = {
                                id: parseInt(student.id) || student.id,
                                name: student.Имя || student.name,
                                surname: student.Фамилия || student.surname,
                                patronymic: student.Отчество || student.patronymic,
                                code: parseInt(student.КодВхода) || student.КодВхода,
                                access: student.Access || student.access || 'STUDENT',
                                email: account.email
                            };
                            
                            res.setHeader('Set-Cookie', `authEmail=${encodeURIComponent(account.email)}; Path=/; HttpOnly; SameSite=Lax`);
                            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                            res.end(JSON.stringify({
                                success: true,
                                student: cleanStudent,
                                message: 'Авторизация успешна'
                            }));
                        } else {
                            res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
                            res.end(JSON.stringify({ 
                                success: false, 
                                error: 'Данные студента не найдены' 
                            }));
                        }
                    } else {
                        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
                        res.end(JSON.stringify({ 
                            success: false, 
                            error: 'Неверный email или пароль' 
                        }));
                    }
                } catch (e) {
                    console.error('Ошибка авторизации:', e);
                    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ 
                        success: false, 
                        error: 'Ошибка сервера при авторизации' 
                    }));
                }
            });
            
        }
        // API для получения всех студентов
        else if (req.url === '/api/students' && req.method === 'GET') {
            const cleanStudents = studentsData.map(student => ({
                id: parseInt(student.id) || student.id,
                name: student.Имя || student.name,
                surname: student.Фамилия || student.surname,
                patronymic: student.Отчество || student.patronymic,
                code: parseInt(student.КодВхода) || student.КодВхода,
                access: student.Access || student.access || 'STUDENT',
                email: student.eMail || student.email || ''
            }));
            
            res.writeHead(200, { 
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-cache'
            });
            res.end(JSON.stringify(cleanStudents, null, 2));
            
        }
        // API для статистики
        else if (req.url === '/api/stats' && req.method === 'GET') {
            const stats = {
                total: studentsData.length,
                byAccess: {},
                registeredAccounts: 0
            };
            
            studentsData.forEach(student => {
                const access = student.Access || student.access || 'UNKNOWN';
                stats.byAccess[access] = (stats.byAccess[access] || 0) + 1;
            });
            
            // Проверяем количество зарегистрированных аккаунтов
            const accountsPath = resolveDataFile('accounts.json');
            if (fs.existsSync(accountsPath)) {
                try {
                    const accountsData = fs.readFileSync(accountsPath, 'utf8');
                    const accounts = JSON.parse(accountsData);
                    stats.registeredAccounts = accounts.length;
                } catch (e) {
                    stats.registeredAccounts = 0;
                }
            }
            
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(stats, null, 2));
            
        } else {
            // Неизвестный API маршрут
            res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ 
                error: 'API маршрут не найден',
                availableRoutes: [
                    'POST /api/check-code - проверка пригласительного кода',
                    'POST /api/create-account - создание аккаунта',
                    'POST /api/login - авторизация по email/паролю',
                    'GET /api/students - все студенты',
                    'GET /api/stats - статистика'
                ]
            }));
        }
    });
}

// Создаем сервер
const httpServer = http.createServer((req, res) => {
    const remote = req.socket.remoteAddress || 'unknown';
    console.log(`${req.method} ${req.url} from ${remote}`);
    const requestPath = new URL(req.url, 'http://localhost').pathname;
    
    // Обработка API маршрутов
    if (requestPath.startsWith('/api/')) {
        handleApiRequest(req, res);
        return;
    }
    
    // Статус сервера
    if (requestPath === '/_status') {
        const addresses = [];
        const ifaces = os.networkInterfaces();
        for (const name of Object.keys(ifaces)) {
            for (const iface of ifaces[name]) {
                if (iface.family === 'IPv4') {
                    const addr = iface.address;
                    const isApipa = addr.startsWith('169.254.');
                    const isLoopback = addr.startsWith('127.');
                    const reachable = !iface.internal && !isLoopback && !isApipa;
                    addresses.push({ 
                        iface: name, 
                        address: addr, 
                        internal: !!iface.internal, 
                        isApipa, 
                        isLoopback, 
                        reachable 
                    });
                }
            }
        }

        let suggested = null;
        for (const a of addresses) if (a.reachable) { suggested = a.address; break; }
        if (!suggested) {
            for (const a of addresses) if (!a.isLoopback && !a.isApipa) { suggested = a.address; break; }
        }
        if (!suggested && addresses.length) suggested = addresses[0].address;

        const payload = { 
            ok: true, 
            port: httpServer.address() ? httpServer.address().port : PORT, 
            suggested, 
            addresses,
            timestamp: new Date().toISOString()
        };
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(payload, null, 2));
        return;
    }

    const staticRoot = resolveStaticRoot();

    // Определяем путь к статическому файлу
    const safeRelativePath = requestPath.replace(/^\/+/, '');
    let filePath = path.join(staticRoot, safeRelativePath);
    
    // Если корневой запрос, открываем index.html
    if (requestPath === '/' || requestPath === '') {
        filePath = path.join(staticRoot, 'index.html');
    }
    
    // Если путь заканчивается на слэш, добавляем index.html
    if (filePath.endsWith(path.sep)) {
        filePath = path.join(filePath, 'index.html');
    }
    
    console.log(`Ищем файл: ${filePath}`);
    
    // Определяем тип контента
    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = mimeTypes[extname] || 'application/octet-stream';

    const isHtmlRequest = extname === '.html' || requestPath === '/';
    if (isHtmlRequest && !PUBLIC_HTML_PATHS.has(requestPath)) {
        const cookies = parseCookies(req.headers.cookie);
        const emailFromCookie = cookies.authEmail;

        if (!isUserAuthorized(emailFromCookie)) {
            res.writeHead(302, { Location: '/index.html' });
            res.end();
            return;
        }
    }
    
    // Читаем файл
    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                // Файл не найден - показываем 404
                res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end(`
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <meta charset="UTF-8">
                        <title>404 - Страница не найдена</title>
                        <style>
                            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
                            h1 { color: #ff4444; }
                        </style>
                    </head>
                    <body>
                        <h1>404 - Страница не найдена</h1>
                        <p>Запрошенный файл: ${req.url}</p>
                        <p><a href="/">Вернуться на главную</a></p>
                    </body>
                    </html>
                `, 'utf-8');
            } else {
                console.error('Ошибка чтения файла:', error);
                res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('Ошибка сервера: ' + error.code);
            }
        } else {
            // Файл найден - отправляем
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

// Обработчик ошибок сервера
httpServer.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
        console.error(`Порт ${PORT} уже занят. Попробую порт ${PORT + 1}...`);
        PORT = PORT + 1;
        setTimeout(() => {
            httpServer.listen(PORT, '0.0.0.0');
        }, 500);
    } else {
        console.error('Ошибка сервера:', err);
    }
});

// Запускаем сервер
httpServer.listen(PORT, '0.0.0.0', () => {
    const actualPort = httpServer.address()?.port || PORT;
    const localIP = getLocalIP();
    
    console.log('='.repeat(60));
    console.log('🚀 СЕРВЕР ЗАПУЩЕН!');
    console.log('='.repeat(60));
    console.log(`На этом компьютере:     http://localhost:${actualPort}`);
    console.log(`Из локальной сети:      http://${localIP}:${actualPort}`);
    console.log('='.repeat(60));
    console.log('📡 API эндпоинты:');
    console.log('  POST /api/check-code     - проверка пригласительного кода');
    console.log('  POST /api/create-account - создание аккаунта');
    console.log('  POST /api/login          - вход по email/паролю');
    console.log('  GET  /api/students       - все студенты');
    console.log('  GET  /api/stats          - статистика');
    console.log('  GET  /_status            - статус сервера');
    console.log('='.repeat(60));
    console.log('📁 Статические файлы:');
    console.log('  GET  /                 - главная страница (index.html)');
    console.log('  GET  /registration.html - регистрация');
    console.log('  GET  /create-account.html - создание аккаунта');
    console.log('  GET  /main.html        - основная страница');
    console.log('='.repeat(60));
    console.log('📂 Структура проекта:');
    console.log('  tools/server.js          - этот сервер');
    console.log('  *.html                   - HTML файлы в корне');
    console.log('  data/json/1_kurs.json    - данные студентов');
    console.log('  data/json/accounts.json  - аккаунты пользователей');
    console.log('='.repeat(60));
    console.log('Для остановки нажмите Ctrl+C');
    console.log('='.repeat(60));
});
