# TaskFlow Pro - セットアップガイド

## 🚀 クイックスタート

### ステップ1: ファイルの準備
```bash
# ZIPファイルを解凍
unzip taskflow-app.zip
cd taskflow-app
```

### ステップ2: 依存パッケージのインストール
```bash
npm install
```

**必要なパッケージ:**
- express: Webサーバー
- bcryptjs: パスワードの暗号化
- express-session: セッション管理
- body-parser: リクエストボディの解析

### ステップ3: サーバーの起動
```bash
npm start
```

**成功時の出力:**
```
TaskFlow Pro server running on http://localhost:3000
データ保存先: /path/to/taskflow-app/data
```

### ステップ4: ブラウザでアクセス
ブラウザで以下のURLを開きます:
```
http://localhost:3000
```

## 🔍 トラブルシューティング

### 問題1: 「新規登録ができません」

#### 確認項目:

1. **サーバーが起動しているか確認**
   ```bash
   # ターミナルで以下のメッセージが表示されているか確認
   TaskFlow Pro server running on http://localhost:3000
   ```

2. **ブラウザのコンソールを確認**
   - ブラウザでF12キーを押す
   - 「Console」タブを開く
   - エラーメッセージがないか確認

3. **入力内容を確認**
   - ユーザー名: 3文字以上
   - パスワード: 4文字以上
   - パスワード確認: パスワードと一致

#### よくあるエラーと対処法:

**エラー: "Failed to fetch" または "サーバーに接続できません"**
- 原因: サーバーが起動していない
- 対処: `npm start` でサーバーを起動

**エラー: "このユーザー名は既に使用されています"**
- 原因: 同じユーザー名で既に登録済み
- 対処: 別のユーザー名を使用するか、`data/users.json` を削除

**エラー: "ユーザー名は3文字以上である必要があります"**
- 原因: ユーザー名が短すぎる
- 対処: 3文字以上のユーザー名を入力

**エラー: "パスワードが一致しません"**
- 原因: パスワードと確認用パスワードが異なる
- 対処: 同じパスワードを2回入力

### 問題2: 「ポート3000が使用中です」

**エラーメッセージ:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**対処法1: 別のポートを使用**
`server.js` の3行目を編集:
```javascript
const PORT = 3001; // 3000から3001に変更
```

**対処法2: ポート3000を使用しているプロセスを終了**
```bash
# Macの場合
lsof -ti:3000 | xargs kill -9

# Windowsの場合
netstat -ano | findstr :3000
taskkill /PID <PID番号> /F
```

### 問題3: 「npm install が失敗する」

**対処法:**

1. **Node.jsのバージョンを確認**
   ```bash
   node --version  # v14以上が必要
   npm --version
   ```

2. **npmキャッシュをクリア**
   ```bash
   npm cache clean --force
   npm install
   ```

3. **node_modulesを削除して再インストール**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

### 問題4: 「データが保存されない」

**確認項目:**

1. **dataディレクトリが作成されているか**
   ```bash
   ls -la data/
   # users.json が存在するはず
   ```

2. **ファイルの権限を確認**
   ```bash
   # 書き込み権限があるか確認
   ls -l data/
   ```

3. **ディスクの空き容量を確認**
   ```bash
   df -h
   ```

### 問題5: 「ログインできない」

**確認項目:**

1. **登録が正常に完了したか確認**
   - 「登録が完了しました」メッセージが表示されたか
   - `data/users.json` にユーザー名が追加されているか

2. **入力内容を確認**
   - 登録時と同じユーザー名とパスワードを入力
   - 大文字小文字を正確に入力

3. **セッションをクリア**
   - ブラウザのキャッシュとCookieをクリア
   - ページをリロード

## 🔧 手動でのデータ確認

### ユーザー情報の確認
```bash
cat data/users.json
```

**正常な出力例:**
```json
{
  "testuser": {
    "password": "$2a$10$...(ハッシュ化されたパスワード)",
    "createdAt": "2026-01-31T10:30:00.000Z"
  }
}
```

### タスクデータの確認
```bash
cat data/testuser_tasks.json
```

### メモデータの確認
```bash
cat data/testuser_memo.txt
```

## 🧪 動作テスト手順

### 1. 新規登録のテスト
1. ブラウザで `http://localhost:3000` を開く
2. 「新規登録」タブをクリック
3. 以下の情報を入力:
   - ユーザー名: `testuser`
   - パスワード: `test1234`
   - パスワード確認: `test1234`
4. 「登録」ボタンをクリック
5. 「登録が完了しました」メッセージが表示されるのを確認
6. 2秒後に自動的にログインタブに切り替わる

### 2. ログインのテスト
1. ログインタブで以下を入力:
   - ユーザー名: `testuser`
   - パスワード: `test1234`
2. 「ログイン」ボタンをクリック
3. アプリのメイン画面が表示されるのを確認

### 3. タスク作成のテスト
1. 「新規タスク作成」ボタンをクリック
2. タスク情報を入力
3. 「保存」ボタンをクリック
4. タスク一覧に表示されるのを確認

## 📊 ログの確認

サーバーのログを確認して、何が起きているかを把握できます:

```bash
# サーバーを起動したターミナルで以下のようなログが表示されます
Registration request received: { username: 'testuser' }
Registration successful for user: testuser
Login request received: { username: 'testuser' }
Login successful for user: testuser
```

## 🆘 それでも解決しない場合

1. **サーバーを再起動**
   - Ctrl+C でサーバーを停止
   - `npm start` で再起動

2. **ブラウザのキャッシュをクリア**
   - Ctrl+Shift+Delete でキャッシュクリア画面を開く
   - すべてのデータをクリア

3. **データをリセット**
   ```bash
   rm -rf data/
   npm start
   ```
   ※注意: 全ユーザーのデータが削除されます

4. **依存パッケージを再インストール**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   npm start
   ```

## 📞 サポート情報

問題が解決しない場合、以下の情報を記録してください:

1. エラーメッセージ（ブラウザとサーバーの両方）
2. 実行した操作の手順
3. 環境情報:
   ```bash
   node --version
   npm --version
   cat package.json
   ```

これらの情報があると、問題の原因を特定しやすくなります。
