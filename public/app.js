// API クライアント
class APIClient {
    async request(endpoint, options = {}) {
        try {
            const response = await fetch(`/api${endpoint}`, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                credentials: 'same-origin'
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                const errorMessage = data.error || `リクエストエラー (${response.status})`;
                throw new Error(errorMessage);
            }

            return data;
        } catch (error) {
            if (error.message === 'Failed to fetch') {
                throw new Error('サーバーに接続できません。サーバーが起動しているか確認してください。');
            }
            throw error;
        }
    }

    async login(username, password) {
        return this.request('/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
    }

    async register(username, password) {
        return this.request('/register', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
    }

    async logout() {
        return this.request('/logout', {
            method: 'POST'
        });
    }

    async getCurrentUser() {
        return this.request('/me');
    }

    async getTasks() {
        return this.request('/tasks');
    }

    async saveTasks(tasks) {
        return this.request('/tasks', {
            method: 'POST',
            body: JSON.stringify(tasks)
        });
    }

    async getMemo() {
        return this.request('/memo');
    }

    async saveMemo(memo) {
        return this.request('/memo', {
            method: 'POST',
            body: JSON.stringify({ memo })
        });
    }

    async getCategories() {
        return this.request('/categories');
    }

    async saveCategories(categories) {
        return this.request('/categories', {
            method: 'POST',
            body: JSON.stringify({ categories })
        });
    }

    async getAttendance() {
        return this.request('/attendance');
    }

    async saveAttendance(attendance) {
        return this.request('/attendance', {
            method: 'POST',
            body: JSON.stringify({ attendance })
        });
    }
}

// アプリケーション
class TaskFlowApp {
    constructor() {
        this.api = new APIClient();
        this.tasks = [];
        this.categories = [];
        this.attendance = {}; // 勤怠データ {date: {workType, entries: [{start, end, content}]}}
        this.currentTask = null;
        this.currentDate = new Date();
        this.selectedDate = null; // カレンダーで選択された日付
        this.currentUser = null;
        this.authTab = 'login';
        this.filters = {
            category: '',
            priority: '',
            status: '',
            dueDate: ''
        };
        this.init();
    }

    async init() {
        this.initTheme();
        this.setupEventListeners();
        await this.checkAuth();
    }

    initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        if (savedTheme === 'light') {
            document.body.classList.add('light-mode');
            this.updateThemeIcon('light');
        }
    }

    updateThemeIcon(theme) {
        const loginIcon = document.getElementById('themeToggleLogin');
        const appIcon = document.getElementById('themeToggleApp');
        const icon = theme === 'light' ? '☀️' : '🌙';
        if (loginIcon) loginIcon.textContent = icon;
        if (appIcon) appIcon.textContent = icon;
    }

    toggleTheme() {
        document.body.classList.toggle('light-mode');
        const theme = document.body.classList.contains('light-mode') ? 'light' : 'dark';
        localStorage.setItem('theme', theme);
        this.updateThemeIcon(theme);
    }

    setupEventListeners() {
        // テーマ切り替え
        const themeToggleLogin = document.getElementById('themeToggleLogin');
        const themeToggleApp = document.getElementById('themeToggleApp');
        if (themeToggleLogin) {
            themeToggleLogin.addEventListener('click', () => this.toggleTheme());
        }
        if (themeToggleApp) {
            themeToggleApp.addEventListener('click', () => this.toggleTheme());
        }

        // ログインフォーム
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // 登録フォーム
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        // ログアウト
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.handleLogout();
        });

        // タブ切り替え
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchTab(link.dataset.tab);
            });
        });

        // タスク作成
        document.getElementById('newTaskBtn').addEventListener('click', () => {
            this.openTaskModal();
        });

        // テンプレートから作成
        document.getElementById('templateBtn').addEventListener('click', () => {
            this.openTemplateModal();
        });

        // モーダル閉じる
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeTaskModal();
        });

        document.getElementById('cancelTaskBtn').addEventListener('click', () => {
            this.closeTaskModal();
        });

        document.getElementById('closeTemplateModal').addEventListener('click', () => {
            this.closeTemplateModal();
        });

        document.getElementById('cancelTemplateBtn').addEventListener('click', () => {
            this.closeTemplateModal();
        });

        // タスクフォーム送信
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });

        // フィルター
        document.getElementById('applyFilter').addEventListener('click', () => {
            this.applyFilters();
        });

        document.getElementById('clearFilter').addEventListener('click', () => {
            this.clearFilters();
        });

        // カレンダーナビゲーション
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.changeMonth(-1);
        });

        document.getElementById('nextMonth').addEventListener('click', () => {
            this.changeMonth(1);
        });

        // メモ保存
        document.getElementById('saveMemoBtn').addEventListener('click', () => {
            this.saveMemo();
        });

        document.getElementById('clearMemoBtn').addEventListener('click', () => {
            this.clearMemo();
        });

        // カテゴリ管理
        document.getElementById('addCategoryBtn').addEventListener('click', () => {
            this.addCategory();
        });

        // Excel出力
        document.getElementById('exportTasksExcel').addEventListener('click', () => {
            this.exportTasksToExcel();
        });

        document.getElementById('exportCalendarExcel').addEventListener('click', () => {
            this.exportCalendarToExcel();
        });

        // 日詳細モーダル
        document.getElementById('closeDayDetailModal').addEventListener('click', () => {
            this.closeDayDetailModal();
        });

        document.getElementById('cancelDayDetailBtn').addEventListener('click', () => {
            this.closeDayDetailModal();
        });

        document.getElementById('saveDayDetailBtn').addEventListener('click', () => {
            this.saveDayDetail();
        });

        document.getElementById('addWorkEntryBtn').addEventListener('click', () => {
            this.addWorkEntry();
        });

        // 勤務タイプ選択
        document.querySelectorAll('.work-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.work-type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    async checkAuth() {
        try {
            const data = await this.api.getCurrentUser();
            this.currentUser = data.username;
            this.showApp();
        } catch (error) {
            this.showLogin();
        }
    }

    switchAuthTab(tab) {
        this.authTab = tab;
        const tabs = document.querySelectorAll('.form-tab');
        tabs.forEach(t => t.classList.remove('active'));
        
        if (tab === 'login') {
            tabs[0].classList.add('active');
            document.getElementById('loginForm').style.display = 'block';
            document.getElementById('registerForm').style.display = 'none';
        } else {
            tabs[1].classList.add('active');
            document.getElementById('loginForm').style.display = 'none';
            document.getElementById('registerForm').style.display = 'block';
        }

        this.clearMessages();
    }

    validatePassword(password) {
        if (password.length < 8) {
            return { valid: false, message: 'パスワードは8文字以上である必要があります' };
        }
        
        const hasLetter = /[a-zA-Z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        
        if (!hasLetter || !hasNumber) {
            return { valid: false, message: 'パスワードは英字と数字の両方を含む必要があります' };
        }
        
        return { valid: true };
    }

    async handleLogin() {
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value.trim();

        if (!username || !password) {
            this.showError('ユーザー名とパスワードを入力してください');
            return;
        }

        this.setLoading('loginBtn', true);

        try {
            const result = await this.api.login(username, password);
            this.currentUser = result.username || username;
            this.clearMessages();
            this.showApp();
        } catch (error) {
            this.showError(error.message || 'ログインに失敗しました');
            console.error('Login error:', error);
        } finally {
            this.setLoading('loginBtn', false);
        }
    }

    async handleRegister() {
        const username = document.getElementById('registerUsername').value.trim();
        const password = document.getElementById('registerPassword').value.trim();
        const passwordConfirm = document.getElementById('registerPasswordConfirm').value.trim();

        if (!username || !password || !passwordConfirm) {
            this.showError('すべての項目を入力してください');
            return;
        }

        if (username.length < 3) {
            this.showError('ユーザー名は3文字以上である必要があります');
            return;
        }

        const passwordValidation = this.validatePassword(password);
        if (!passwordValidation.valid) {
            this.showError(passwordValidation.message);
            return;
        }

        if (password !== passwordConfirm) {
            this.showError('パスワードが一致しません');
            return;
        }

        this.setLoading('registerBtn', true);

        try {
            const result = await this.api.register(username, password);
            this.showSuccess('登録が完了しました。ログインしてください。');
            
            // 登録フォームをクリア
            document.getElementById('registerUsername').value = '';
            document.getElementById('registerPassword').value = '';
            document.getElementById('registerPasswordConfirm').value = '';

            // ログインタブに切り替え
            setTimeout(() => {
                this.switchAuthTab('login');
                // ログインフォームにユーザー名を自動入力
                document.getElementById('loginUsername').value = username;
            }, 2000);
        } catch (error) {
            this.showError(error.message || '登録に失敗しました');
            console.error('Registration error:', error);
        } finally {
            this.setLoading('registerBtn', false);
        }
    }

    async handleLogout() {
        try {
            await this.api.logout();
            this.currentUser = null;
            this.tasks = [];
            this.categories = [];
            this.showLogin();
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    showLogin() {
        document.getElementById('loginContainer').style.display = 'flex';
        document.getElementById('appContainer').classList.remove('active');
        this.clearMessages();
        
        // フォームをクリア
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
    }

    async showApp() {
        document.getElementById('loginContainer').style.display = 'none';
        document.getElementById('appContainer').classList.add('active');
        document.getElementById('currentUser').textContent = this.currentUser;
        
        await this.loadData();
        this.updateCategorySelectors();
        this.renderTasks();
        this.renderCalendar();
        this.renderAlerts();
        await this.loadMemo();
        this.renderCategories();
    }

    async loadData() {
        try {
            this.tasks = await this.api.getTasks();
            this.categories = await this.api.getCategories() || this.getDefaultCategories();
            this.attendance = await this.api.getAttendance() || {};
        } catch (error) {
            console.error('Load data error:', error);
            this.tasks = [];
            this.categories = this.getDefaultCategories();
            this.attendance = {};
        }
    }

    getDefaultCategories() {
        return [
            'マーケティング',
            'コンテンツ制作',
            'SNS運用',
            '広告運用',
            '分析・レポート',
            'ミーティング',
            'その他'
        ];
    }

    updateCategorySelectors() {
        const taskCategory = document.getElementById('taskCategory');
        const filterCategory = document.getElementById('filterCategory');

        // タスクフォームのカテゴリセレクタ
        taskCategory.innerHTML = '<option value="">選択してください</option>';
        this.categories.forEach(cat => {
            taskCategory.innerHTML += `<option value="${this.escapeHtml(cat)}">${this.escapeHtml(cat)}</option>`;
        });

        // フィルターのカテゴリセレクタ
        filterCategory.innerHTML = '<option value="">すべて</option>';
        this.categories.forEach(cat => {
            filterCategory.innerHTML += `<option value="${this.escapeHtml(cat)}">${this.escapeHtml(cat)}</option>`;
        });
    }

    switchTab(tabName) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.tab === tabName) {
                link.classList.add('active');
            }
        });

        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });

        const tabMap = {
            'tasks': 'tasksTab',
            'calendar': 'calendarTab',
            'alerts': 'alertsTab',
            'memo': 'memoTab',
            'categories': 'categoriesTab'
        };

        document.getElementById(tabMap[tabName]).classList.add('active');

        if (tabName === 'calendar') {
            this.renderCalendar();
        }

        if (tabName === 'alerts') {
            this.renderAlerts();
        }

        if (tabName === 'categories') {
            this.renderCategories();
        }
    }

    applyFilters() {
        this.filters.category = document.getElementById('filterCategory').value;
        this.filters.priority = document.getElementById('filterPriority').value;
        this.filters.status = document.getElementById('filterStatus').value;
        this.filters.dueDate = document.getElementById('filterDueDate').value;
        this.renderTasks();
    }

    clearFilters() {
        this.filters = {
            category: '',
            priority: '',
            status: '',
            dueDate: ''
        };
        document.getElementById('filterCategory').value = '';
        document.getElementById('filterPriority').value = '';
        document.getElementById('filterStatus').value = '';
        document.getElementById('filterDueDate').value = '';
        this.renderTasks();
    }

    filterTasks() {
        let filtered = [...this.tasks];

        // カテゴリフィルター
        if (this.filters.category) {
            filtered = filtered.filter(t => t.category === this.filters.category);
        }

        // 優先度フィルター
        if (this.filters.priority) {
            filtered = filtered.filter(t => t.priority === this.filters.priority);
        }

        // 進行状況フィルター
        if (this.filters.status) {
            filtered = filtered.filter(t => t.status === this.filters.status);
        }

        // 期日フィルター
        if (this.filters.dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            filtered = filtered.filter(t => {
                const dueDate = new Date(t.dueDate);
                const diffTime = dueDate - today;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                switch (this.filters.dueDate) {
                    case 'today':
                        return diffDays === 0;
                    case 'week':
                        return diffDays >= 0 && diffDays <= 7;
                    case 'month':
                        return diffDays >= 0 && diffDays <= 30;
                    case 'overdue':
                        return diffDays < 0;
                    default:
                        return true;
                }
            });
        }

        return filtered;
    }

    openTaskModal(task = null) {
        this.currentTask = task;
        const modal = document.getElementById('taskModal');
        const form = document.getElementById('taskForm');
        
        if (task) {
            document.getElementById('modalTitle').textContent = 'タスク編集';
            document.getElementById('taskName').value = task.name;
            document.getElementById('taskCategory').value = task.category;
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskStatus').value = task.status || '未着手';
            document.getElementById('taskCreatedDate').value = task.createdDate;
            document.getElementById('taskDueDate').value = task.dueDate;
            document.getElementById('taskDescription').value = task.description || '';
        } else {
            document.getElementById('modalTitle').textContent = '新規タスク作成';
            form.reset();
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('taskCreatedDate').value = today;
            document.getElementById('taskStatus').value = '未着手';
        }

        modal.classList.add('active');
    }

    closeTaskModal() {
        document.getElementById('taskModal').classList.remove('active');
        this.currentTask = null;
    }

    openTemplateModal() {
        const modal = document.getElementById('templateModal');
        const templateList = document.getElementById('templateList');

        if (this.tasks.length === 0) {
            templateList.innerHTML = `
                <div class="empty-state">
                    <h3>テンプレートがありません</h3>
                    <p>過去に作成したタスクがテンプレートとして表示されます</p>
                </div>
            `;
        } else {
            templateList.innerHTML = this.tasks.map(task => `
                <div class="template-item">
                    <div class="template-item-content" onclick="app.useTemplate(${task.id})">
                        <h4>${this.escapeHtml(task.name)}</h4>
                        <p>${this.escapeHtml(task.category)} | 期日: ${task.dueDate}</p>
                    </div>
                    <button class="btn-icon" onclick="app.deleteTemplateTask(${task.id})" 
                            title="削除" style="flex-shrink: 0;">🗑️</button>
                </div>
            `).join('');
        }

        modal.classList.add('active');
    }

    closeTemplateModal() {
        document.getElementById('templateModal').classList.remove('active');
    }

    useTemplate(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            this.closeTemplateModal();
            
            document.getElementById('taskName').value = task.name;
            document.getElementById('taskCategory').value = task.category;
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskStatus').value = '未着手';
            document.getElementById('taskDescription').value = task.description || '';
            
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('taskCreatedDate').value = today;
            document.getElementById('taskDueDate').value = '';

            document.getElementById('taskModal').classList.add('active');
        }
    }

    async saveTask() {
        const taskData = {
            id: this.currentTask ? this.currentTask.id : Date.now(),
            name: document.getElementById('taskName').value,
            category: document.getElementById('taskCategory').value,
            priority: document.getElementById('taskPriority').value,
            status: document.getElementById('taskStatus').value,
            createdDate: document.getElementById('taskCreatedDate').value,
            dueDate: document.getElementById('taskDueDate').value,
            description: document.getElementById('taskDescription').value
        };

        if (this.currentTask) {
            const index = this.tasks.findIndex(t => t.id === this.currentTask.id);
            this.tasks[index] = taskData;
        } else {
            this.tasks.push(taskData);
        }

        try {
            await this.api.saveTasks(this.tasks);
            this.renderTasks();
            this.closeTaskModal();
        } catch (error) {
            alert('タスクの保存に失敗しました: ' + error.message);
        }
    }

    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            this.openTaskModal(task);
        }
    }

    async deleteTask(taskId) {
        if (confirm('このタスクを削除しますか?')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            try {
                await this.api.saveTasks(this.tasks);
                this.renderTasks();
            } catch (error) {
                alert('タスクの削除に失敗しました: ' + error.message);
            }
        }
    }

    async deleteTemplateTask(taskId) {
        if (confirm('このテンプレートを削除しますか？\n※タスクそのものが削除されます')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            try {
                await this.api.saveTasks(this.tasks);
                this.openTemplateModal(); // モーダルを再表示
                this.renderTasks(); // タスク一覧も更新
            } catch (error) {
                alert('テンプレートの削除に失敗しました: ' + error.message);
            }
        }
    }

    getStatusClass(status) {
        const statusMap = {
            '未着手': 'status-not-started',
            '進行中': 'status-in-progress',
            '完了': 'status-completed',
            '保留': 'status-on-hold'
        };
        return statusMap[status] || '';
    }

    renderTasks() {
        const taskList = document.getElementById('taskList');
        const filteredTasks = this.filterTasks();

        if (filteredTasks.length === 0) {
            taskList.innerHTML = `
                <div class="empty-state">
                    <h3>タスクがありません</h3>
                    <p>「新規タスク作成」ボタンからタスクを追加しましょう</p>
                </div>
            `;
            return;
        }

        const sortedTasks = [...filteredTasks].sort((a, b) => 
            new Date(a.dueDate) - new Date(b.dueDate)
        );

        taskList.innerHTML = sortedTasks.map(task => {
            const daysUntilDue = this.getDaysUntilDue(task.dueDate);
            const urgencyClass = daysUntilDue <= 3 ? 'urgent' : '';
            const statusClass = this.getStatusClass(task.status);

            return `
                <div class="task-card">
                    <div class="task-card-header">
                        <div>
                            <div class="task-title">${this.escapeHtml(task.name)}</div>
                            <div class="task-badges">
                                <span class="task-badge badge-category">${this.escapeHtml(task.category)}</span>
                                <span class="task-badge badge-status ${statusClass}">${this.escapeHtml(task.status || '未着手')}</span>
                            </div>
                        </div>
                        <div class="task-actions-btn">
                            <button class="btn-icon" onclick="app.editTask(${task.id})" title="編集">✏️</button>
                            <button class="btn-icon" onclick="app.deleteTask(${task.id})" title="削除">🗑️</button>
                        </div>
                    </div>
                    
                    ${task.description ? `<p style="color: var(--text-secondary); margin-top: 8px;">${this.escapeHtml(task.description)}</p>` : ''}
                    
                    <div class="task-meta">
                        <div class="task-meta-item">
                            📅 期日: ${task.dueDate}
                        </div>
                        <div class="task-meta-item">
                            ⚡ 優先度: ${task.priority}
                        </div>
                        <div class="task-meta-item ${urgencyClass}">
                            ⏰ ${daysUntilDue >= 0 ? `あと${daysUntilDue}日` : `${Math.abs(daysUntilDue)}日超過`}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        document.getElementById('calendarMonth').textContent = 
            `${year}年${month + 1}月`;

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startDayOfWeek = firstDay.getDay();

        const calendarGrid = document.getElementById('calendarGrid');
        let html = '';

        const dayHeaders = ['日', '月', '火', '水', '木', '金', '土'];
        dayHeaders.forEach(day => {
            html += `<div class="calendar-day-header">${day}</div>`;
        });

        for (let i = 0; i < startDayOfWeek; i++) {
            html += '<div></div>';
        }

        const today = new Date();
        for (let day = 1; day <= daysInMonth; day++) {
            const currentDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = 
                day === today.getDate() && 
                month === today.getMonth() && 
                year === today.getFullYear();

            const tasksForDay = this.tasks.filter(t => t.dueDate === currentDateStr);
            const attendanceForDay = this.attendance[currentDateStr];

            // 勤怠アイコン
            let attendanceIcon = '';
            if (attendanceForDay) {
                if (attendanceForDay.workType === '出勤') attendanceIcon = '🏢';
                else if (attendanceForDay.workType === 'テレワーク') attendanceIcon = '🏠';
                else if (attendanceForDay.workType === '休暇') attendanceIcon = '🌴';
            }

            html += `
                <div class="calendar-day ${isToday ? 'today' : ''}" onclick="app.openDayDetail('${currentDateStr}')">
                    ${attendanceIcon ? `<span class="attendance-indicator">${attendanceIcon}</span>` : ''}
                    <div class="calendar-day-number">${day}</div>
                    ${tasksForDay.slice(0, 2).map(task => `
                        <div style="font-size: 11px; color: var(--text-secondary); margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" 
                             title="${this.escapeHtml(task.name)}">
                            <span class="calendar-task-dot"></span>
                            ${this.escapeHtml(task.name).substring(0, 6)}...
                        </div>
                    `).join('')}
                    ${tasksForDay.length > 2 ? `<div style="font-size: 11px; color: var(--text-secondary); margin-top: 4px;">+${tasksForDay.length - 2}件</div>` : ''}
                </div>
            `;
        }

        calendarGrid.innerHTML = html;
    }

    changeMonth(delta) {
        this.currentDate.setMonth(this.currentDate.getMonth() + delta);
        this.renderCalendar();
    }

    renderAlerts() {
        const alertList = document.getElementById('alertList');
        
        const upcomingTasks = this.tasks
            .filter(task => task.status !== '完了')
            .map(task => ({
                ...task,
                daysUntil: this.getDaysUntilDue(task.dueDate)
            }))
            .filter(task => task.daysUntil <= 7)
            .sort((a, b) => a.daysUntil - b.daysUntil);

        if (upcomingTasks.length === 0) {
            alertList.innerHTML = `
                <div class="empty-state">
                    <h3>アラートはありません</h3>
                    <p>期日が近いタスクがここに表示されます</p>
                </div>
            `;
            return;
        }

        alertList.innerHTML = upcomingTasks.map(task => `
            <div class="alert-item ${task.daysUntil <= 3 ? 'urgent' : ''}">
                <div class="alert-info">
                    <h3>${this.escapeHtml(task.name)}</h3>
                    <p>${this.escapeHtml(task.category)} | ${this.escapeHtml(task.status || '未着手')} | 期日: ${task.dueDate} 
                       ${task.daysUntil >= 0 ? `(あと${task.daysUntil}日)` : `(${Math.abs(task.daysUntil)}日超過)`}
                    </p>
                </div>
                <button class="btn btn-primary btn-small" onclick="app.editTask(${task.id})">
                    確認
                </button>
            </div>
        `).join('');
    }

    async loadMemo() {
        try {
            const data = await this.api.getMemo();
            document.getElementById('memoEditor').value = data.memo;
        } catch (error) {
            console.error('Load memo error:', error);
        }
    }

    async saveMemo() {
        const memo = document.getElementById('memoEditor').value;
        try {
            await this.api.saveMemo(memo);
            alert('メモを保存しました');
        } catch (error) {
            alert('メモの保存に失敗しました: ' + error.message);
        }
    }

    async clearMemo() {
        if (confirm('メモをクリアしますか?')) {
            document.getElementById('memoEditor').value = '';
            try {
                await this.api.saveMemo('');
            } catch (error) {
                alert('メモのクリアに失敗しました: ' + error.message);
            }
        }
    }

    renderCategories() {
        const categoryList = document.getElementById('categoryList');
        categoryList.innerHTML = this.categories.map(cat => `
            <div class="category-item">
                <span>${this.escapeHtml(cat)}</span>
                <button onclick="app.deleteCategory('${this.escapeHtml(cat)}')">削除</button>
            </div>
        `).join('');
    }

    async addCategory() {
        const input = document.getElementById('newCategoryInput');
        const newCategory = input.value.trim();

        if (!newCategory) {
            alert('カテゴリ名を入力してください');
            return;
        }

        if (this.categories.includes(newCategory)) {
            alert('このカテゴリは既に存在します');
            return;
        }

        this.categories.push(newCategory);
        
        try {
            await this.api.saveCategories(this.categories);
            this.renderCategories();
            this.updateCategorySelectors();
            input.value = '';
        } catch (error) {
            alert('カテゴリの追加に失敗しました: ' + error.message);
        }
    }

    async deleteCategory(category) {
        // カテゴリを使用しているタスクがあるか確認
        const hasTasksWithCategory = this.tasks.some(t => t.category === category);
        
        if (hasTasksWithCategory) {
            alert('このカテゴリは使用中のため削除できません');
            return;
        }

        if (!confirm(`「${category}」を削除しますか?`)) {
            return;
        }

        this.categories = this.categories.filter(c => c !== category);
        
        try {
            await this.api.saveCategories(this.categories);
            this.renderCategories();
            this.updateCategorySelectors();
        } catch (error) {
            alert('カテゴリの削除に失敗しました: ' + error.message);
        }
    }

    getDaysUntilDue(dueDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(dueDate);
        const diffTime = due - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // 日詳細モーダル
    openDayDetail(dateStr) {
        this.selectedDate = dateStr;
        const modal = document.getElementById('dayDetailModal');
        
        // タイトル設定
        const date = new Date(dateStr + 'T00:00:00');
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const dayOfWeek = ['日', '月', '火', '水', '木', '金', '土'][date.getDay()];
        document.getElementById('dayDetailTitle').textContent = 
            `${year}年${month}月${day}日（${dayOfWeek}）`;

        // タスク表示
        const tasksForDay = this.tasks.filter(t => t.dueDate === dateStr);
        const dayTasks = document.getElementById('dayTasks');
        
        if (tasksForDay.length === 0) {
            dayTasks.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">この日のタスクはありません</p>';
        } else {
            dayTasks.innerHTML = tasksForDay.map(task => `
                <div class="task-item-compact">
                    <h4>${this.escapeHtml(task.name)}</h4>
                    <p>${this.escapeHtml(task.category)} | ${this.escapeHtml(task.status || '未着手')} | 優先度: ${task.priority}</p>
                    ${task.description ? `<p style="margin-top: 4px;">${this.escapeHtml(task.description)}</p>` : ''}
                </div>
            `).join('');
        }

        // 勤怠情報表示
        const attendanceData = this.attendance[dateStr] || { workType: '', entries: [] };
        
        // 勤務タイプボタン
        document.querySelectorAll('.work-type-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.type === attendanceData.workType) {
                btn.classList.add('active');
            }
        });

        // 稼働内容表示
        this.renderWorkEntries(attendanceData.entries || []);

        modal.classList.add('active');
    }

    closeDayDetailModal() {
        document.getElementById('dayDetailModal').classList.remove('active');
        this.selectedDate = null;
    }

    renderWorkEntries(entries) {
        const container = document.getElementById('workEntriesContainer');
        
        if (entries.length === 0) {
            container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 10px;">稼働内容がありません</p>';
            return;
        }

        container.innerHTML = entries.map((entry, index) => `
            <div class="work-entry">
                <div class="work-entry-header">
                    <span style="font-weight: 600;">稼働 ${index + 1}</span>
                    <button class="btn-icon" onclick="app.removeWorkEntry(${index})" style="padding: 4px 8px;">🗑️</button>
                </div>
                <div class="time-inputs">
                    <input type="time" class="time-input" value="${entry.start || ''}" 
                           onchange="app.updateWorkEntry(${index}, 'start', this.value)">
                    <span>〜</span>
                    <input type="time" class="time-input" value="${entry.end || ''}" 
                           onchange="app.updateWorkEntry(${index}, 'end', this.value)">
                </div>
                <textarea class="form-group input" placeholder="稼働内容を入力" 
                          style="margin-top: 10px; width: 100%; min-height: 60px;"
                          onchange="app.updateWorkEntry(${index}, 'content', this.value)">${entry.content || ''}</textarea>
            </div>
        `).join('');
    }

    addWorkEntry() {
        if (!this.selectedDate) return;
        
        if (!this.attendance[this.selectedDate]) {
            this.attendance[this.selectedDate] = { workType: '', entries: [] };
        }

        this.attendance[this.selectedDate].entries.push({
            start: '',
            end: '',
            content: ''
        });

        this.renderWorkEntries(this.attendance[this.selectedDate].entries);
    }

    removeWorkEntry(index) {
        if (!this.selectedDate || !this.attendance[this.selectedDate]) return;
        
        this.attendance[this.selectedDate].entries.splice(index, 1);
        this.renderWorkEntries(this.attendance[this.selectedDate].entries);
    }

    updateWorkEntry(index, field, value) {
        if (!this.selectedDate || !this.attendance[this.selectedDate]) return;
        
        this.attendance[this.selectedDate].entries[index][field] = value;
    }

    async saveDayDetail() {
        if (!this.selectedDate) return;

        // 選択された勤務タイプを取得
        const activeBtn = document.querySelector('.work-type-btn.active');
        const workType = activeBtn ? activeBtn.dataset.type : '';

        if (!this.attendance[this.selectedDate]) {
            this.attendance[this.selectedDate] = { workType: '', entries: [] };
        }

        this.attendance[this.selectedDate].workType = workType;

        try {
            await this.api.saveAttendance(this.attendance);
            this.closeDayDetailModal();
            this.renderCalendar(); // カレンダーを再描画
        } catch (error) {
            alert('勤怠情報の保存に失敗しました: ' + error.message);
        }
    }

    // Excel出力
    exportTasksToExcel() {
        if (this.tasks.length === 0) {
            alert('出力するタスクがありません');
            return;
        }

        // CSVデータ作成
        const headers = ['タスク名', 'タスク分類', '優先度', '進行状況', '登録日', '期日', '説明'];
        const rows = this.tasks.map(task => [
            task.name,
            task.category,
            task.priority,
            task.status || '未着手',
            task.createdDate,
            task.dueDate,
            task.description || ''
        ]);

        const csv = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        // BOM付きUTF-8で出力（Excelで文字化けしないように）
        const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
        const blob = new Blob([bom, csv], { type: 'text/csv;charset=utf-8;' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `タスク一覧_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    }

    exportCalendarToExcel() {
        // カレンダーと勤怠データをCSV出力
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const headers = ['日付', '曜日', '勤務形態', '開始時刻', '終了時刻', '稼働内容', 'タスク'];
        const rows = [];

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const date = new Date(dateStr + 'T00:00:00');
            const dayOfWeek = ['日', '月', '火', '水', '木', '金', '土'][date.getDay()];
            
            const tasksForDay = this.tasks.filter(t => t.dueDate === dateStr);
            const attendanceForDay = this.attendance[dateStr];

            if (attendanceForDay && attendanceForDay.entries && attendanceForDay.entries.length > 0) {
                // 勤怠エントリごとに行を追加
                attendanceForDay.entries.forEach((entry, index) => {
                    rows.push([
                        index === 0 ? `${month + 1}/${day}` : '',
                        index === 0 ? dayOfWeek : '',
                        index === 0 ? (attendanceForDay.workType || '') : '',
                        entry.start || '',
                        entry.end || '',
                        entry.content || '',
                        index === 0 && tasksForDay.length > 0 ? tasksForDay.map(t => t.name).join('; ') : ''
                    ]);
                });
            } else if (tasksForDay.length > 0 || attendanceForDay) {
                // 勤怠エントリはないがタスクまたは勤務形態がある場合
                rows.push([
                    `${month + 1}/${day}`,
                    dayOfWeek,
                    attendanceForDay ? (attendanceForDay.workType || '') : '',
                    '',
                    '',
                    '',
                    tasksForDay.map(t => t.name).join('; ')
                ]);
            }
        }

        if (rows.length === 0) {
            alert('出力するデータがありません');
            return;
        }

        const csv = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
        const blob = new Blob([bom, csv], { type: 'text/csv;charset=utf-8;' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `カレンダー_${year}年${month + 1}月.csv`;
        link.click();
    }

    showError(message) {
        const errorDiv = document.getElementById('errorMessage');
        errorDiv.innerHTML = `<div class="error-message">${message}</div>`;
        setTimeout(() => {
            errorDiv.innerHTML = '';
        }, 5000);
    }

    showSuccess(message) {
        const successDiv = document.getElementById('successMessage');
        successDiv.innerHTML = `<div class="success-message">${message}</div>`;
        setTimeout(() => {
            successDiv.innerHTML = '';
        }, 5000);
    }

    clearMessages() {
        document.getElementById('errorMessage').innerHTML = '';
        document.getElementById('successMessage').innerHTML = '';
    }

    setLoading(btnId, loading) {
        const btn = document.getElementById(btnId);
        btn.disabled = loading;
        if (loading) {
            btn.textContent = '処理中...';
        } else {
            if (btnId === 'loginBtn') {
                btn.textContent = 'ログイン';
            } else if (btnId === 'registerBtn') {
                btn.textContent = '登録';
            }
        }
    }
}

// アプリケーション初期化
const app = new TaskFlowApp();
