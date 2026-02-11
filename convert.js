const fs = require('fs');
const path = require('path');

// абсолютные пути
const TXT_DIR = path.join(__dirname, '../data/txt');
const JSON_DIR = path.join(__dirname, '../data/json');

// гарантируем существование папки json
if (!fs.existsSync(JSON_DIR)) {
  fs.mkdirSync(JSON_DIR, { recursive: true });
}

// парсинг расписания
function parseSchedule(text) {
  const schedule = {};
  const lines = text.split('\n');

  lines.forEach((line, index) => {
    if (!line.trim()) return;

    const parts = line.trim().split('/');

    if (parts.length !== 7) {
      console.error(`Ошибка формата в строке ${index + 1}`);
      return;
    }

    const [
      day,
      pair,
      time,
      subject,
      type,      // лекция / лаба / практика
      teacher,
      room
    ] = parts;

    if (!schedule[day]) {
      schedule[day] = [];
    }

    schedule[day].push({
      pair: Number(pair),
      time,
      subject,
      type,
      teacher,
      room
    });
  });

  return schedule;
}

// конвертация всех файлов
function convertAll() {
  if (!fs.existsSync(TXT_DIR)) {
    console.error('Папка data/txt не найдена');
    return;
  }

  const files = fs.readdirSync(TXT_DIR);

  files.forEach(file => {
    if (!file.endsWith('.txt')) return;

    const txtPath = path.join(TXT_DIR, file);
    const jsonPath = path.join(
      JSON_DIR,
      file.replace(/\.txt$/i, '.json')
    );

    const text = fs.readFileSync(txtPath, 'utf-8');
    const data = parseSchedule(text);

    fs.writeFileSync(
      jsonPath,
      JSON.stringify(data, null, 2),
      'utf-8'
    );

    console.log(`✔ ${file} → data/json/${path.basename(jsonPath)}`);
  });
}

convertAll();
console.log('Все JSON-файлы успешно обновлены');
