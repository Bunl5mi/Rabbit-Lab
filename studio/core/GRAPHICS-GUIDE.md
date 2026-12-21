# Rabbit Studio · 公共图形与原版素材规范

## 核心原则

Rabbit Studio 是手机端成品排版工作室。编辑器界面可以重新设计，模板成品则优先忠实还原原版。未经用户确认，不用近似造型替换特殊曲率、原版图标、原版素材和经过校准的定位。

## 一、公共连续轮廓系统

公共文件：studio/core/squircle.js。

该模块属于整个工作室，不属于任何特定模板。所有旧模板迁移及新增模板均可以调用。它使用贝塞尔曲线和圆弧生成平滑轮廓，再通过内嵌 SVG 遮罩实现裁切。

### 轮廓选择规范

公共图形系统保留三种独立轮廓。根据真实元素的轮廓特征选择，不根据尺寸大小强制替换。

| 类型 | 实现方式 | 适用场景 |
|---|---|---|
| Circle 正圆 | CSS border-radius:50% | 头像、状态圆点、圆形声音按钮 |
| Squircle 连续圆角 | applySquircle | 矩形按钮、卡片、通知横幅、图片容器 |
| Capsule 连续胶囊 | applyCapsule | 轮播页码、数字角标、小标签、胶囊式搜索框 |

原版 Squircle 和新版 Capsule 是并列能力，不存在自动升级替换关系。未经确认，不改变已有模板经过校准的曲率参数。

### 1. Squircle 连续圆角

适合需要保留矩形轮廓及左右直边的元素。算法按照短边可用空间约束四个角的平滑度，半径接近短边一半时有效平滑度会降低。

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

### 2. Capsule 连续曲率胶囊

与四角独立计算的 Squircle 不同，Capsule 根据长边剩余空间计算两端曲线，使用贝塞尔曲线与圆弧衔接。适合不需要保留端部垂直直线的轮廓。

公共接口：

```js
import {applyCapsule,capsulePath} from '../../studio/core/squircle.js';

applyCapsule(element,.7);
const path=capsulePath(35,26,.7);
```

- capsulePath(width,height,smoothing)：返回 SVG 路径，支持横向及纵向胶囊。
- applyCapsule(element,smoothing)：按照元素实际逻辑尺寸计算 SVG 遮罩。
- smoothing：0 到 1，默认 0.7。兔兔已在 Shape Lab 确认 70% 适合 IG 页码等小型胶囊。
- 半径由短边自动决定，不另外传入 radius。
- 宽高相等时退回正圆；长边剩余空间不足时自动限制过渡程度。
- 使用独立 WeakMap 缓存。尺寸或平滑度变化后重新调用即可。
- CSS 基础回退使用 border-radius:999px。
- 不将 Capsule 用于需要明显矩形轮廓的关注按钮。
- 本算法为项目自定义连续胶囊实现，不是苹果官方内部算法。

### 3. 已确认的 Instagram 轮廓参数

| 元素 | 尺寸 | 类型 | 参数 |
|---|---|---|---|
| 推荐页关注按钮 | 70×32px | Squircle | radius=8，smoothing=0.9 |
| 图片轮播页码 | 自适应宽度×26px | Capsule | smoothing=0.7 |
| 图片声音按钮 | 26×26px | Circle | 50% |
| 快拍彩虹圈 | 90×90px | Circle | 环厚2.9px，内间隔3px |

轮播页码数字位数变化后需重新计算轮廓。字体加载完成、成品重新挂载及高清导出副本重新测量时，也应重新应用对应算法。

### 4. Shape Lab 手机视觉实验室

- 独立入口：tools/shape-lab/index.html。
- 界面样式：tools/shape-lab/style.css。
- 交互与预设：tools/shape-lab/app.js。
- 支持普通圆角、原版 Squircle、新版 Capsule 实时对比。
- 支持尺寸、曲率、字号、字重、不透明度和颜色调节，支持局部放大与参考截图叠加。
- 参考截图仅本地读取，不写入仓库或作品数据。
- 新模板需要校准特殊轮廓时，优先使用实验室确认参数，再接入模板。
- 实验室为开发辅助工具，正式模板不得依赖其实验页面代码。

### 调用注意事项

1. 在元素挂载之后调用，避免 offsetWidth 或 offsetHeight 为零。
2. 使用逻辑尺寸，不要使用工作室缩放后的屏幕尺寸。
3. 正文变化、图片加载、字体加载、字号变化、固定高度切换后需要更新遮罩。
4. 高清导出重新测量成品副本时，可以通过模板的 prepareExport 回调重新调用 applySquircle 或 applyCapsule。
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
