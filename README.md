# 创作阅读助手

创作阅读助手是一套本地优先的创作与阅读应用。本仓维护 Electron 桌面创作工作台。原生 Android 的现行源码与 CI 位于 [独立 Android 仓库](https://github.com/luoshuizhiwei/creation-reading-assistant-android)。Windows 与 Android 的安装包从 [公开下载仓库](https://github.com/luoshuizhiwei/creation-reading-assistant-releases/releases)分版本领取。

华为、Redmi 等兼容 Android 设备使用同一份正式 APK。通用包的覆盖升级条件见 [GitHub 发布流程](docs/GITHUB_RELEASE_PROCESS.md)。

## 产品线

| 产品线 | 目录 | 当前定位 |
|---|---|---|
| Electron 桌面端 | `src/`、`electron/` | **当前桌面主线**：项目、正文写作、大纲、卡片、版本历史与资料阅读 |
| 独立原生 Android | [独立仓库](https://github.com/luoshuizhiwei/creation-reading-assistant-android) | Kotlin + Jetpack Compose + Room，本仓 `android/` 保留拆仓前的历史 |
| Capacitor 历史存档 | `archives/frozen-mobile/` | 已删除产品线的许可证、上游归属与冻结说明；不可构建 |

深入的目录边界和命令见 [AGENTS.md](AGENTS.md)，文档状态见 [docs/README.md](docs/README.md)。

## 主要能力

- 桌面端：本地创作项目、正文编辑、大纲与场景规划、创作卡片、统计、快照/回收站和项目导入导出。
- 桌面端：本地 TXT、Markdown、EPUB 资料阅读，以及灵感与收件箱迁移入口。
- Android：中文分页/滚动阅读、目录、搜索、进度恢复、书签、笔记、高亮、系统 TTS 与阅读设置。
- AI 接口由用户自行配置，密钥只保存在本机安全存储。

## 本地开发

桌面端：

```powershell
npm install
npm test
npm run build
npm run verify:beta -- --scope=desktop
```

在独立 Android 仓库的根目录运行：

```powershell
.\gradlew.bat :app:testDebugUnitTest
.\gradlew.bat :app:lintDebug
.\gradlew.bat :app:assembleDebug
```

需要 UI 或设备行为验证时，只使用已连接的真实 Android 手机；先用 `adb devices` 确认设备，再用 `adb -s <serial>` 明确指定目标。不要使用 MuMu 模拟器。长时间测试临时修改常亮设置后，必须恢复设备原值。

旧 Capacitor 实现已归档，许可证和上游来源见 [`archives/frozen-mobile/FROZEN.md`](archives/frozen-mobile/FROZEN.md)。

## 当前交付状态

- Windows 由本仓的 `v` 开头标签触发发布，提供安装版和免安装版。 [Windows v0.3.1 下载](https://github.com/luoshuizhiwei/creation-reading-assistant-releases/releases/tag/v0.3.1)
- 原生 Android 的构建、Room 迁移检查和 `android-v` 标签由独立 Android 仓库维护。[Android 0.5.1 正式下载](https://github.com/luoshuizhiwei/creation-reading-assistant-releases/releases/tag/android-v0.5.1)

## 安全与数据

- 不提交 API Key、账号凭证、真实书籍内容或本地私密数据。
- 测试报告和截图说明只使用“测试 EPUB”“测试 TXT”等中性名称，不记录真实测试书名。
- 不使用破坏性数据库迁移；导入、同步、恢复和升级都必须保留用户已有数据。
