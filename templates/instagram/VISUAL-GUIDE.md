# Instagram Classic · 视觉开发交接

## 开发边界

- 仅在 Bunl5mi/Rabbit-Lab 开发，不修改正式仓库 Bunl5mi/Rabbit。
- 当前为独立视觉实验室，尚未注册到 Bunny Doll。
- 优先精修经典版，再开发新版。当前先完成推荐帖子，之后制作个人主页。
- 不迁移旧版私信 DM、通知触发器、旧版独立储存和全局缩放逻辑。
- 实验室是开发工具，正式模板不得依赖 lab 目录。

## 原版视觉保护原则

- 原始视觉源码是基准。架构适配不能擅自改变最终视觉。
- 默认保留原始 SVG 路径、viewBox、描边、变换、字体、间距、颜色、构图及动画。
- 未经兔兔确认，禁止使用普通字体、通用图标或近似素材替代原版视觉。
- 已确认保留第一轮环形渐变、经典转发图标、公共 Squircle 关注按钮。
- 彩虹圈固定 2.9px，不加粗；外径 83px，内间隔 3px。
- 新增能力不得强制改变原版默认构图。

## 文件职责

- templates/instagram/model.js：独立测试数据。
- templates/instagram/preview.js：成品渲染入口、公共超圆角。
- templates/instagram/preview.css：独立成品基础样式与主题。
- templates/instagram/icons.js：Instagram 专属 SVG。
- templates/instagram/wordmark.js：原版 Instagram 完整矢量字标，独立归档。
- templates/instagram/assets.js：原版默认头像、快拍及帖子示例图片地址。
- templates/instagram/feed.js：推荐帖子视觉结构。
- templates/instagram/feed.css：推荐帖子视觉参数。
- templates/instagram/lab/index.html：独立实验入口。
- templates/instagram/lab/lab.js：本地测试、图片选择、校准面板。
- templates/instagram/lab/lab.css：实验室界面，不参与成品导出。

## 第一轮制作

- 430px 逻辑画布，独立 render(root,data)。
- 用户明确要求彩虹圈不要加粗。外径暂保留 83px，环厚固定 2.9px，白色间隔 3px。
- 提供原版、环形、斜向三种渐变，等待兔兔实机确认。
- 关注按钮复用 studio/core/squircle.js 的 applySquircle，初始 70×32px，半径 8px，平滑度 0.9。
- 转发图标重新绘制，中心旋转对称，提供三套候选路径。
- 已独立内置原版 Instagram SVG 字标，不再依赖临时字体和 TXT 导入。
- 保留原版爱心、评论、分享及收藏的主要路径。
- 默认使用原版图床示例图片，支持清空示例及补回空缺，不覆盖用户上传图片。
- 用户上传的测试图片使用本地对象 URL，刷新后重置，不上传、不存入正式草稿。
- 帖子默认采用原图高度，最大 600px，保留多种可选比例。
- 已恢复指针方向判断、跟手拖动、边缘阻力与翻页过渡。
- 已恢复点赞与收藏动画、普通整数点赞数字联动。
- 支持参考截图叠加及局部放大。

## 后续待办

- 根据兔兔实机截图精确校准颜色、尺寸、字重、间距和 SVG。
- 确认示例图床可用性，正式接入前评估固定素材同源归档。
- 个人主页、精选快拍、九宫格与新版视觉。
- 补全正式图片构图、角色同步、富文本、编辑器和工作室模板注册。
- 验证 Safari 实机 PNG、3×、长图与素材嵌入。
- 正式接入前读取最新 PROJECT-MAP.md 并同步模板目录登记。
