# Electron Desktop Widget

一个基于 Electron 的桌面背景应用，提供日历和待办事项管理功能。

未完成。。。

之后可能用 C#  重做。

## 截图

![WindowsDesktop](Screenshots/WindowsDesktop.jpeg)

## 项目结构

```
electron-desktop-widget/
├── main.js                 # 主进程入口点
├── package.json            # 项目配置和依赖
├── README.md              # 项目说明文档
└── renderer/              # 渲染进程文件
    ├── index.html         # 主 HTML 文件
    ├── preload.js         # 预加载脚本（IPC 安全层）
    ├── js/
    │   └── main.js        # 渲染进程主 JavaScript
    └── styles/
        └── main.css       # 主样式文件
```

## 开发环境设置

1. 安装依赖：
```bash
npm install
```

2. 启动开发模式：
```bash
npm run dev
```

3. 启动生产模式：
```bash
npm start
```

## 构建

- 构建所有平台：`npm run build`
- 构建 Windows：`npm run build:win`
- 构建 macOS：`npm run build:mac`
- 构建 Linux：`npm run build:linux`

## 测试

```bash
npm test
```

## 功能特性

- 桌面背景模式运行
- 透明背景和毛玻璃效果
- 日历显示功能
- 待办事项管理
- 系统托盘集成
- 数据持久化

## 开发状态

当前已完成：
- [x] 项目初始化和基础结构
- [ ] 桌面背景窗口管理
- [ ] 系统托盘功能
- [ ] 基础 UI 结构和样式
- [ ] 日历组件
- [ ] 待办事项组件
- [ ] 数据持久化
- [ ] 进程间通信 (IPC)
- [ ] 用户体验优化
- [ ] 集成测试和最终优化