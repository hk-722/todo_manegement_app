const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;

// データディレクトリのパス
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// ミドルウェア
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(session({
    secret: 'taskflow-secret-key-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // 本番環境ではtrueにする（HTTPS必須）
        maxAge: 24 * 60 * 60 * 1000 // 24時間
    }
}));

// データディレクトリの初期化
async function initDataDirectory() {
    try {
        await fs.access(DATA_DIR);
    } catch {
        await fs.mkdir(DATA_DIR, { recursive: true });
    }

    try {
        await fs.access(USERS_FILE);
    } catch {
        await fs.writeFile(USERS_FILE, JSON.stringify({}));
    }
}

// ユーザーデータの読み込み
async function loadUsers() {
    try {
        const data = await fs.readFile(USERS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {};
    }
}

// ユーザーデータの保存
async function saveUsers(users) {
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

// ユーザーのタスクファイルパス
function getUserTasksFile(username) {
    return path.join(DATA_DIR, `${username}_tasks.json`);
}

// ユーザーのメモファイルパス
function getUserMemoFile(username) {
    return path.join(DATA_DIR, `${username}_memo.txt`);
}

// ユーザーのカテゴリファイルパス
function getUserCategoriesFile(username) {
    return path.join(DATA_DIR, `${username}_categories.json`);
}

// ユーザーの勤怠ファイルパス
function getUserAttendanceFile(username) {
    return path.join(DATA_DIR, `${username}_attendance.json`);
}

// タスクの読み込み
async function loadTasks(username) {
    try {
        const data = await fs.readFile(getUserTasksFile(username), 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

// タスクの保存
async function saveTasks(username, tasks) {
    await fs.writeFile(getUserTasksFile(username), JSON.stringify(tasks, null, 2));
}

// メモの読み込み
async function loadMemo(username) {
    try {
        return await fs.readFile(getUserMemoFile(username), 'utf8');
    } catch (error) {
        return '';
    }
}

// メモの保存
async function saveMemo(username, memo) {
    await fs.writeFile(getUserMemoFile(username), memo);
}

// カテゴリの読み込み
async function loadCategories(username) {
    try {
        const data = await fs.readFile(getUserCategoriesFile(username), 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return null;
    }
}

// カテゴリの保存
async function saveCategories(username, categories) {
    await fs.writeFile(getUserCategoriesFile(username), JSON.stringify(categories, null, 2));
}

// 勤怠の読み込み
async function loadAttendance(username) {
    try {
        const data = await fs.readFile(getUserAttendanceFile(username), 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {};
    }
}

// 勤怠の保存
async function saveAttendance(username, attendance) {
    await fs.writeFile(getUserAttendanceFile(username), JSON.stringify(attendance, null, 2));
}

// 認証ミドルウェア
function requireAuth(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
}

// ===== API エンドポイント =====

// ユーザー登録
app.post('/api/register', async (req, res) => {
    try {
        console.log('Registration request received:', { username: req.body.username });
        
        const { username, password } = req.body;

        if (!username || !password) {
            console.log('Registration failed: Missing username or password');
            return res.status(400).json({ error: 'ユーザー名とパスワードが必要です' });
        }

        if (username.length < 3) {
            console.log('Registration failed: Username too short');
            return res.status(400).json({ error: 'ユーザー名は3文字以上である必要があります' });
        }

        if (password.length < 8) {
            console.log('Registration failed: Password too short');
            return res.status(400).json({ error: 'パスワードは8文字以上である必要があります' });
        }

        // パスワードに英字と数字が含まれているか確認
        const hasLetter = /[a-zA-Z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        if (!hasLetter || !hasNumber) {
            console.log('Registration failed: Password must contain letters and numbers');
            return res.status(400).json({ error: 'パスワードは英字と数字の両方を含む必要があります' });
        }

        const users = await loadUsers();

        if (users[username]) {
            console.log('Registration failed: Username already exists');
            return res.status(400).json({ error: 'このユーザー名は既に使用されています' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        users[username] = {
            password: hashedPassword,
            createdAt: new Date().toISOString()
        };

        await saveUsers(users);

        // 初期データファイルを作成
        await saveTasks(username, []);
        await saveMemo(username, '');
        await saveCategories(username, [
            'マーケティング',
            'コンテンツ制作',
            'SNS運用',
            '広告運用',
            '分析・レポート',
            'ミーティング',
            'その他'
        ]);
        await saveAttendance(username, {});

        console.log('Registration successful for user:', username);
        res.json({ success: true, message: 'ユーザー登録が完了しました' });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'サーバーエラーが発生しました: ' + error.message });
    }
});

// ログイン
app.post('/api/login', async (req, res) => {
    try {
        console.log('Login request received:', { username: req.body.username });
        
        const { username, password } = req.body;

        if (!username || !password) {
            console.log('Login failed: Missing credentials');
            return res.status(400).json({ error: 'ユーザー名とパスワードが必要です' });
        }

        const users = await loadUsers();
        const user = users[username];

        if (!user) {
            console.log('Login failed: User not found');
            return res.status(401).json({ error: 'ユーザー名またはパスワードが正しくありません' });
        }

        const isValidPassword = await bcrypt.compare(password, user.password);

        if (!isValidPassword) {
            console.log('Login failed: Invalid password');
            return res.status(401).json({ error: 'ユーザー名またはパスワードが正しくありません' });
        }

        req.session.userId = username;
        console.log('Login successful for user:', username);
        res.json({ success: true, username });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'サーバーエラーが発生しました: ' + error.message });
    }
});

// ログアウト
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// 現在のユーザー情報取得
app.get('/api/me', requireAuth, (req, res) => {
    res.json({ username: req.session.userId });
});

// タスク一覧取得
app.get('/api/tasks', requireAuth, async (req, res) => {
    try {
        const tasks = await loadTasks(req.session.userId);
        res.json(tasks);
    } catch (error) {
        console.error('Get tasks error:', error);
        res.status(500).json({ error: 'タスクの読み込みに失敗しました' });
    }
});

// タスク保存
app.post('/api/tasks', requireAuth, async (req, res) => {
    try {
        const tasks = req.body;
        await saveTasks(req.session.userId, tasks);
        res.json({ success: true });
    } catch (error) {
        console.error('Save tasks error:', error);
        res.status(500).json({ error: 'タスクの保存に失敗しました' });
    }
});

// メモ取得
app.get('/api/memo', requireAuth, async (req, res) => {
    try {
        const memo = await loadMemo(req.session.userId);
        res.json({ memo });
    } catch (error) {
        console.error('Get memo error:', error);
        res.status(500).json({ error: 'メモの読み込みに失敗しました' });
    }
});

// メモ保存
app.post('/api/memo', requireAuth, async (req, res) => {
    try {
        const { memo } = req.body;
        await saveMemo(req.session.userId, memo);
        res.json({ success: true });
    } catch (error) {
        console.error('Save memo error:', error);
        res.status(500).json({ error: 'メモの保存に失敗しました' });
    }
});

// カテゴリ一覧取得
app.get('/api/categories', requireAuth, async (req, res) => {
    try {
        const categories = await loadCategories(req.session.userId);
        res.json(categories);
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ error: 'カテゴリの読み込みに失敗しました' });
    }
});

// カテゴリ保存
app.post('/api/categories', requireAuth, async (req, res) => {
    try {
        const { categories } = req.body;
        await saveCategories(req.session.userId, categories);
        res.json({ success: true });
    } catch (error) {
        console.error('Save categories error:', error);
        res.status(500).json({ error: 'カテゴリの保存に失敗しました' });
    }
});

// 勤怠一覧取得
app.get('/api/attendance', requireAuth, async (req, res) => {
    try {
        const attendance = await loadAttendance(req.session.userId);
        res.json(attendance);
    } catch (error) {
        console.error('Get attendance error:', error);
        res.status(500).json({ error: '勤怠の読み込みに失敗しました' });
    }
});

// 勤怠保存
app.post('/api/attendance', requireAuth, async (req, res) => {
    try {
        const { attendance } = req.body;
        await saveAttendance(req.session.userId, attendance);
        res.json({ success: true });
    } catch (error) {
        console.error('Save attendance error:', error);
        res.status(500).json({ error: '勤怠の保存に失敗しました' });
    }
});

// サーバー起動
async function startServer() {
    await initDataDirectory();
    app.listen(PORT, () => {
        console.log(`TaskFlow Pro server running on http://localhost:${PORT}`);
        console.log(`データ保存先: ${DATA_DIR}`);
    });
}

startServer();
