# GitHub 发布流程

更新日期：2026-12-11。

| 产品 | 源码与发布 | 公开下载 |
|---|---|---|
| Windows | 本仓 `codex/desktop-settings-20260927`，以 `v<版本>` 标签触发发布工作流 | [Windows v0.3.1](https://github.com/luoshuizhiwei/creation-reading-assistant-releases/releases/tag/v0.3.1) |
| Android | [独立 Android 仓库](https://github.com/luoshuizhiwei/creation-reading-assistant-android) 的 `main`，使用 `android-v<版本>` 标签 | [Android 0.5.1](https://github.com/luoshuizhiwei/creation-reading-assistant-releases/releases/tag/android-v0.5.1) |

两端共用 [公开下载仓库](https://github.com/luoshuizhiwei/creation-reading-assistant-releases/releases)。Android 采用「私有源码仓库 + 公开下载仓库」，发布 APK 时同时公开同一版本的完整对应源代码、GPL 许可证、上游归属与 SHA-256 校验文件。

## Android 安装与升级

华为、Redmi 等兼容 Android 设备共用通用正式 APK，应用 ID 为 `com.creationreadingassistant`。已安装的正式版包名和签名一致，且新包版本号更高时，走系统覆盖安装。旧 Capacitor 版使用独立包名，可在旧版导出书籍和阅读记录的备份，再在原生 Android 端导入。保留旧应用及备份，直到确认导入正确。

界面验收可以使用隔离包与合成数据。记录包名、版本和证据，只有与实际验证目标一致的结果才能作为覆盖升级验收。

## Windows 发布

1. 在桌面开发分支更新 `CHANGELOG.md`、`package.json` 和 `package-lock.json` 的版本。
2. 运行桌面发布校验。确认候选范围后，按当前授权提交，并将 `v<版本>` 标签推送到候选提交。
3. [发布工作流](../.github/workflows/release.yml) 自动生成 Windows 安装版与免安装版。确认 GitHub Release 已公开并核对资产的 SHA-256。

```powershell
npm run verify:release-readiness
npm run verify:beta -- --scope=desktop
```

## Android 发布

从独立仓库根目录构建并核对 APK。构建参数、源码标签和签名配置见 [独立仓发布说明](https://github.com/luoshuizhiwei/creation-reading-assistant-android#发布)。发行时校验包名、版本、签名、APK 与对应源码的 SHA-256。构建与签名密钥保存在授权的本地环境或 Secret 中。

将签名 APK、同一源码树的归档、GPL 许可证、第三方归属、`SHA256SUMS-android.txt` 和更新说明发布至公开下载仓库。应用内更新以该仓库的 `android-v` 标签识别 Android 版本。

旧 Capacitor 发布资料见 [历史归档](archive/mobile-legacy/mobile-release-v0.2.0-regression-2026-07-19.md)。
