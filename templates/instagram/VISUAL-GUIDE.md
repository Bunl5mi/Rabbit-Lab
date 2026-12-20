# Instagram Classic · 视觉开发交接

## 开发边界

- 仅在 Bunl5mi/Rabbit-Lab 开发，不修改正式仓库 Bunl5mi/Rabbit。
- 当前为独立视觉实验室，尚未注册到 Bunny Doll。
- 优先精修经典版，再开发新版。当前先完成推荐帖子，之后制作个人主页。
- 不迁移旧版私信 DM、通知触发器、旧版独立储存和全局缩放逻辑。
- 实验室是开发工具，正式模板不得依赖 lab 目录。

## 文件职责

- templates/instagram/model.js：独立测试数据。
- templates/instagram/preview.js：成品渲染入口、公共超圆角。
- templates/instagram/preview.css：独立成品基础样式与主题。
- templates/instagram/icons.js：Instagram 专属 SVG。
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
- 原版字标目前允许从手机原始 TXT 提取 SVG 路径，尚未作为固定模块收录。
- 保留原版爱心、评论、分享及收藏的主要路径。
- 测试图片使用本地对象 URL，刷新后重置，不上传、不存入正式草稿。
- 支持参考截图叠加及局部放大。

## 后续待办

- 根据兔兔实机截图精确校准颜色、尺寸、字重、间距和 SVG。
- 原版 Instagram 字标固定资源归档。
- 个人主页、精选快拍、九宫格与新版视觉。
- 补全正式图片构图、角色同步、富文本、编辑器和工作室模板注册。
- 验证 Safari 实机 PNG、3×、长图与素材嵌入。
- 正式接入前读取最新 PROJECT-MAP.md 并同步模板目录登记。
