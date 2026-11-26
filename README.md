# NIGGON

点击中文按钮播放英文原声的静态语音板，采用涂鸦、破旧街区与 meme 拼贴风格。

**在线使用：[NIGGON 语音板](https://ititrica.github.io/niggon-soundboard/)**

## 使用

- 点击按钮播放；再次点击同一句会从头重播，切换语句时会停止上一句。
- 底部支持暂停、继续、停止、随机播放和音量调节。
- 键盘支持 Tab 选择、Enter / 空格播放、Escape 停止。
- 按钮使用不含脏话、无括号补充的中文口语意译，音频保留原始英文措辞与语速。

86 段语音合并压缩并一次加载，解码后在内存中按时间点播放。图片、样式、脚本和音频均随站点提供，无需外部字体或第三方接口。

## 本地运行

下载仓库后，直接打开 `dist/index.html`，并保留同目录的资源文件。也可以在仓库根目录启动静态服务器：

```sh
python3 -m http.server 8000 --directory dist
```

随后打开 <http://localhost:8000>。无需安装 npm 依赖或执行构建。

## 源码结构

```text
dist/
  index.html               页面与图形标题
  styles.css               样式、响应式布局与动画
  app.js                   按钮和 Web Audio 播放逻辑
  clips.js                 中文文案、音频起点、时长和波形
  audio/voice-bank.js       内嵌压缩 MP3 的音频库
  assets/                  透明表情包与街区背景图片
.github/workflows/pages.yml
```

## 更新与部署

修改 `dist/` 内的文件并推送到 `main`，GitHub Actions 会自动发布到 GitHub Pages。也可以在 Actions 中手动运行 **Deploy GitHub Pages**。

首次复制到其他仓库时，在 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**，并更新本 README 的在线地址。
