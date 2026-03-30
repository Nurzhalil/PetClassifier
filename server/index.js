import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3001;

// Настройка CORS для доступа из локальной сети
app.use(cors({
  origin: '*', // Разрешаем доступ с любого устройства в локальной сети
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

// Middleware для парсинга JSON и form-data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Создаем директории для хранения файлов
const trainingDataDir = path.join(__dirname, 'src', 'training-data');
const catsDir = path.join(trainingDataDir, 'cats');
const dogsDir = path.join(trainingDataDir, 'dogs');
const tempDir = path.join(trainingDataDir, 'temp');
const modelDir = path.join(__dirname, 'src', 'model');

[trainingDataDir, catsDir, dogsDir, tempDir, modelDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Настройка Multer для загрузки файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const fileName = `${Date.now()}_${Math.round(Math.random() * 1E9)}${ext}`;
    cb(null, fileName);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Маршрут для загрузки файлов
app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('req.body:', req.body);
    console.log('req.file:', req.file);

    const { classification } = req.body;
    
    if (!classification || !['cat', 'dog'].includes(classification)) {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ error: 'Invalid classification' });
    }

    const targetDir = classification === 'cat' ? catsDir : dogsDir;
    const ext = path.extname(req.file.originalname);
    const newFileName = `${Date.now()}${ext}`;
    const targetPath = path.join(targetDir, newFileName);

    try {
      fs.renameSync(req.file.path, targetPath);
    } catch (err) {
      console.error('Error moving file:', err);
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({ error: 'Failed to move file', details: err.message });
    }

    // Обновляем статистику после загрузки
    const stats = {
      cats: fs.readdirSync(catsDir).length,
      dogs: fs.readdirSync(dogsDir).length
    };

    res.json({
      message: 'File uploaded successfully',
      filePath: `/images/${classification}/${newFileName}`,
      stats
    });
  } catch (error) {
    console.error('Upload error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message });
  }
});

// Маршрут для получения статистики
app.get('/stats', (req, res) => {
  try {
    const cats = fs.readdirSync(catsDir).length;
    const dogs = fs.readdirSync(dogsDir).length;
    res.json({ cats, dogs });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// Маршрут для получения списка всех изображений
app.get('/images', (req, res) => {
  try {
    const cats = fs.readdirSync(catsDir).map(file => ({
      path: `/images/cats/${file}`,
      classification: 'cat'
    }));
    const dogs = fs.readdirSync(dogsDir).map(file => ({
      path: `/images/dogs/${file}`,
      classification: 'dog'
    }));
    res.json([...cats, ...dogs]);
  } catch (error) {
    console.error('Images list error:', error);
    res.status(500).json({ error: 'Failed to get images list' });
  }
});

// Маршрут для очистки временных файлов
app.post('/cleanup', (req, res) => {
  try {
    const files = fs.readdirSync(tempDir);
    files.forEach(file => {
      fs.unlinkSync(path.join(tempDir, file));
    });
    res.json({ message: 'Temporary files cleaned up' });
  } catch (error) {
    console.error('Cleanup error:', error);
    res.status(500).json({ error: 'Failed to cleanup' });
  }
});

// Настройка статических файлов для доступа к изображениям
app.use('/images', express.static(path.join(__dirname, 'src', 'training-data')));

// Запуск сервера
app.listen(port, '0.0.0.0', () => {
  console.log(`Server started on http://localhost:${port}`);
  console.log('Training data directories:');
  console.log(`- Cats: ${catsDir}`);
  console.log(`- Dogs: ${dogsDir}`);
  console.log(`- Temp: ${tempDir}`);
  console.log(`- Model: ${modelDir}`);
  console.log('\nTo access from other devices in your network:');
  console.log('1. Find your computer\'s IP address');
  console.log('2. Use http://YOUR_IP_ADDRESS:3001 in your browser');
}); 