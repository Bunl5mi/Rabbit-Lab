# Rabbit Studio · 公共图形与原版素材规范

## 核心原则

Rabbit Studio 是手机端成品排版工作室。编辑器界面可以重新设计，模板成品则优先忠实还原原版。未经用户确认，不用近似造型替换特殊曲率、原版图标、原版素材和经过校准的定位。

## 一、公共 iOS 风格连续圆角

公共文件：studio/core/squircle.js。

该模块属于整个工作室，不属于任何特定模板。所有旧模板迁移及新增模板均可以调用。它使用贝塞尔曲线和圆弧生成平滑轮廓，再通过内嵌 SVG 遮罩实现裁切。

模板中使用：

```js
import {applySquircle,squirclePath} from '../../studio/core/squircle.js';

applySquircle(element,34,.70);
```

参数：

- element：已经挂载且具有有效尺寸的 DOM 元素。
- radius：逻辑画布内的圆角半径，单位 px。
- smoothing：平滑度，通常在 0 到 1 之间。
- squirclePath(width,height,radius,smoothing)：生成独立 SVG 路径。

公共实现包含 WeakMap 尺寸缓存。尺寸、半径、平滑度没有变化时无需重新计算。不要在各模板中重复创建相同算法。

### 调用注意事项

1. 在元素挂载之后调用，避免 offsetWidth 或 offsetHeight 为零。
2. 使用逻辑尺寸，不要使用工作室缩放后的屏幕尺寸。
3. 正文变化、图片加载、字体加载、字号变化、固定高度切换后需要更新遮罩。
4. 高清导出重新测量成品副本时，可以通过模板的 prepareExport 回调重新调用 applySquircle。
5. 普通 border-radius 可以作为不支持遮罩时的基础回退，不应直接替换原版连续曲率。
6. 特殊原版图片轮廓与算法生成的连续圆角并不等价。已有专属原版素材时应优先保留。
7. 使用 SVG 作为遮罩时，注意 Safari foreignObject 内的高清导出兼容性，必须以实际 PNG 检查结果为准。

## 二、已确认的苹果翻译参数

| 区域 | 半径 | 平滑度 | 基础回退圆角 |
|---|---:|---:|---:|
| 页面外层 | 34px | 0.70 | 24px |
| 翻译内层卡片 | 30px | 0.68 | 20px |

其他设计参数：

- 页面逻辑宽度 430px。
- 浅色页面背景 #f2f2f6、卡片 #ffffff。
- 深色页面背景 #1c1c1e、卡片 #2c2c2e。
- 原生浅色译文 #00C3CF，深色译文 #00D2E0。
- 长文本默认在基础字号上减小 6px，最小保留 12px。
- 底部浅色素材高度 68px，水平移动 3.5px。
- 底部深色素材高度 59px，水平、垂直各移动 3.4px。
- 关闭按钮深色模式具有专属渐变弧光和复合遮罩。

## 三、原版固定素材

统一存放在 assets/模板标识/ 目录，不将用户上传的私人图片提交到公共仓库。

模板资源使用相对于模块文件的 URL：

```js
const src=new URL('../../assets/translate/default-light.png',import.meta.url).href;
```

不要在模板中写死 Rabbit-Lab 的网页域名和仓库名称，方便迁移至正式仓库。

外部图床图片即使可以在网页中显示，也不一定能够通过 fetch 读取并嵌入 PNG。固定素材优先使用仓库同源资源。

## 四、通用素材同步

- 工作流：.github/workflows/sync-assets.yml
- 清单：tools/asset-manifest.json
- 程序：tools/sync-assets.py
- 工作流名称：Rabbit 通用素材同步

新增素材时，读取最新素材清单，通过 Ruru Studio 修改清单，再由用户手动启动 GitHub Actions。任务成功后检查最新项目地图，确认文件已经存在，再切换模板引用。

现有同步程序仅允许指定图床的符合格式的图片路径，支持 PNG、JPG、JPEG、WEBP。默认不覆盖已有文件，不自动删除旧图片。需要替换已有素材时，优先使用新的文件名，验证成功后再确认是否清理旧文件。

当前素材组：推文 10 张、备忘录 4 张、苹果翻译 4 张。

## 五、模板导出接入

- exportStyles：模板成品 CSS 路径数组。
- prepareExport：成品副本的可选预处理回调。
- 高倍率导出使用逻辑尺寸与实际输出尺寸分离的方案。
- 复杂图形可进行局部高清预合成，不应为了单一模板破坏公共导出流程。
- 更多信息参见 studio/export/EXPORT-GUIDE.md。

## 六、维护要求

正式仓库 Bunl5mi/Rabbit 在用户明确同意之前只读。开发更新只提交 Bunl5mi/Rabbit-Lab。保留原始资源及旧版视觉细节，不要求用户重复发送超大旧版 HTML。
