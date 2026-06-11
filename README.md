# to-do · 名片板

一個把待辦事項做成**可拖曳名片**的桌面待辦應用 —— 卡片按天分欄,拖動改日期,點擊切換狀態。基於 [Wails](https://wails.io)(Go + React)構建,資料存於本地 SQLite,完全離線、無需帳號。

> Todos as draggable cards, grouped by day. A local-first desktop to-do app built with Wails (Go + React).

## 截圖

![看板總覽](docs/todo-go.png)

![卡片與操作](docs/todo-go2.png)

## 功能

- 🗂 **按天看板** —— 每個待辦是一張名片,按截止日(DueDate)分到「今天 / 明天 / …」各欄
- 🖐 **拖曳改日期** —— 把卡片拖到另一欄即改其所屬的那一天
- 🔄 **點擊切換狀態** —— 待辦 → 進行中 → 完成,循環切換,帶顏色標識
- 📝 **行內編輯** —— 卡片上直接改描述、刪除
- 🔍 **即時搜尋** —— 按標題/描述過濾,命中高亮
- 🔁 **重複任務** —— 一次性產生「每 N 天直到某日」的整組任務,可整組刪除
- 📤 **匯出** —— 一鍵匯出為 Markdown 或 JSON

## 技術棧

- **後端**:Go,分層架構 Controller → Service → Repository
- **ORM / 儲存**:GORM + SQLite(純 Go 驅動 `glebarez/sqlite`,無需 CGO)
- **前端**:React + TypeScript,拖曳使用 [`@dnd-kit`](https://dndkit.com)
- **桌面外殼**:Wails v2

## 快速開始

### 前置依賴

- [Go](https://go.dev) 1.24+
- [Node.js](https://nodejs.org) 16+
- [Wails CLI](https://wails.io/docs/gettingstarted/installation):
  ```bash
  go install github.com/wailsapp/wails/v2/cmd/wails@latest
  ```

### 開發

在專案根目錄執行,熱重載:

```bash
wails dev
```

會啟動一個桌面視窗,前端改動即時刷新。也可在瀏覽器開啟 `http://localhost:34115` 偵錯(能呼叫到 Go 方法)。

### 建置

打包成可分發的桌面應用:

```bash
wails build
```

產物在 `build/bin/` 下。

## 專案結構

```
.
├── app.go              # Controller 層:暴露給前端的方法(Wails Bind)
├── main.go             # 組裝各層 + 啟動 Wails
├── database/           # SQLite 連線 + AutoMigrate
├── todo/               # 業務核心
│   ├── model.go        #   Todo 實體
│   ├── repository.go   #   資料存取層(GORM)
│   └── service.go      #   業務邏輯層
└── frontend/src/       # React 前端
    ├── components/      #   Board / DayColumn / TodoCard
    └── api/             #   後端綁定封裝 + 匯出器
```

## License

[MIT](LICENSE)
