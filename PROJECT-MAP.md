# Rabbit Studio 项目地图

## 开发约定
- 测试仓库：Bunl5mi/Rabbit-Lab，main 分支。
- 正式仓库：Bunl5mi/Rabbit，已有用户，未经明确允许禁止修改。
- GitHub Pages 静态网页，原生 HTML、CSS、JavaScript ES Modules，无构建工具。
- 用户昵称兔兔，只有手机，不懂编程，通过 Ruru Studio 导出 TXT 和执行自动更新 JSON。
- 禁止要求用户重复发送正式版完整 HTML 或整个项目。
- 每次根据需求指定最少的相关文件，依据最新源码制作精确匹配更新。
- 所有更新 JSON 指定 project 为 Bunl5mi/Rabbit-Lab。
- 界面风格：黑白极简、细线、直角、轻磨砂、底部抽屉、实时预览。
- 保留已有草稿、角色、收藏及正式版成品视觉。

## 当前进度
- LAB 01：工作室框架、模板注册、独立草稿。
- LAB 02：点击成品编辑、专注正文编辑。
- LAB 03：公共排版面板、字号、字距、行高、段距、对齐、撤回重做。
- LAB 03.1：正文段落规范化、Aa 按钮简化。
- LAB 04：头像、角色库、认证、互动数据、时间同步。
- LAB 05：推文图片、构图裁剪、双图、多条评论、评论排序及互动。
- LAB 05.1：组件排序、公共 visibleWhen 条件字段。
- LAB 06：推文原版视觉、素材配置、SVG、连续圆角、回复底栏、字体系统。用户反馈视觉效果满意。
- 最近提出：清理更多面板重复入口、修复光标处格式切换，提交及测试情况待确认。

## 工作室公共文件
- index.html：页面结构、样式引用、工具栏。
- studio/app.js：工作室启动、模板切换、抽屉导航、缩放、预览、键盘视口。
- studio/registry.js：模板注册中心。
- studio/icons.js：工作室公共 SVG、相机图标。
- studio/ARCHITECTURE.md：详细架构及接口说明。
- studio/core/state.js：草稿读写、不可变数组、撤回重做、批量 patch。
- studio/core/preferences.js：独立本机工作室偏好、最近模板、画布缩放与滚动位置、排版分类及抽屉高度。
- studio/core/library.js：IndexedDB 作品、草稿、作品目录、回收站、上次编辑前版本及旧维基词条兼容导入。
- studio/core/backup.js：本机全局 .bunny 备份、分条工程封装、分块 SHA-256 完整性检查、导入预检、角色编号映射、非覆盖合并及恢复进度。通过作品库按需加载。
- studio/ui/library.js：全局作品库、筛选、搜索、收藏、复制、重命名、单份工程导入导出、完整备份与恢复面板、紧急工程导出。
- studio/styles/library.css：作品库与顶部文件夹入口样式。
- templates/wiki/entries.js：旧维基词条读取与兼容迁移，保留原数据库。
- studio/core/characters.js：公共角色库 IndexedDB 储存、旧角色兼容复制、收藏、回收站、并发版本检查及备份合并。
- studio/core/role-sync.js：公共角色按字段同步、独立修改、资料读取、解除同步及人物快照。支持推文主账号、评论、微信读书书评、豆瓣用户及维基人物关系。
- studio/ui/characters.js：公共角色管理及 characterPicker 轻量选择组件。角色仅名称必填，头像、备注、收藏为基础设置；英文名、社交账号与蓝 V 认证收纳至可折叠的更多资料。支持搜索、收藏、调用、另存当前资料及新建并使用。
- studio/styles/characters.css：角色库抽屉、头像、人物列表、角色选择器、顶部入口及手机端适配。
- studio/core/images.js：图片压缩、方形裁剪、图片校验。
- studio/core/fonts.js：字体配置、按需加载、字重匹配。
- studio/core/squircle.js：公共连续轮廓算法。squirclePath、applySquircle 用于矩形连续圆角；capsulePath、applyCapsule 用于连续曲率胶囊。两者独立保留，不自动替换。
- studio/core/GRAPHICS-GUIDE.md：公共图形、连续圆角、连续胶囊、固定素材与高清导出规范。
- studio/ui/fields.js：公共表单、开关、滑块、条件显示、导航行。
- studio/ui/profile.js：推文账号资料、公共角色调用、手机本地头像上传与移除。
- studio/ui/rich-editor.js：正文编辑、选区、粗斜体、粘贴、段落、专注模式。
- studio/ui/typography.js：排版分类、选项、抽屉拖动。

## 公共样式 studio/styles/
- studio.css：整体布局、顶部导航、底部工具栏、表单及预览画布。
- rich-editor.css：富文本工具栏、专注编辑、键盘适配。
- typography.css：排版面板及抽屉。
- profile.css：账号、头像、角色及互动设置面板。
- media.css：图片面板、裁剪、图片布局。
- fonts.css：字体文件声明。

## 推文模板 templates/tweet/
- index.js：默认数据、组件排序、面板配置、功能入口、草稿规范化。
- preview.js：推文成品渲染、顶栏、账号、翻译、正文、互动、底栏。
- preview.css：推文成品尺寸、颜色、间距、数字位置、深浅色外观。
- assets.js：推文图片素材及深浅色资源地址。
- icons.js：推文专属 SVG，包括 Grok、认证及评论图标。
- comments.js：评论编辑、角色选择、排序、删除、评论渲染。
- comments.css：评论编辑和成品样式、互动数字定位。
- media.js：图片上传、单图双图、拖动构图、缩放、交换及删除。
- social.js：主推文与评论 ROLL 算法、发布时间、自动同步、互动编辑面板。

## Instagram 独立视觉实验室 templates/instagram/
- 当前独立开发，尚未注册到 Bunny Doll 工作室，不计入已有七款正式模板。
- 推荐帖子支持经典版与新版切换，共享图片及内容。个人主页已进入独立视觉实验室首轮校准。两页面保留独立账号和图片数据，不迁移旧版私信与通知横幅。
- VISUAL-GUIDE.md：原版视觉保护原则、已确认参数、版本差异及后续开发交接。
- model.js：测试数据、页面版本、音乐、声音、互动状态和图片配置。
- preview.js：430px 成品渲染入口与连续轮廓应用。
- preview.css：成品基础样式、深浅色变量及独立作用域。
- feed.js：导航、快拍、发帖账号、音乐、轮播、互动及正文结构。经典版保留下拉箭头，新版不显示。
- feed.css：推荐页视觉尺寸、字体、渐变、图片及互动样式。
- profile-model.js：个人主页默认资料、示例头像、精选封面及照片墙数据。
- profile-icons.js：个人主页专属原版及校准 SVG 图标。
- profile.js：个人主页独立成品渲染。
- profile.css：个人主页视觉布局及独立样式。
- lab/profile-panel.js：个人主页编辑测试、相册、精选及照片墙管理。
- icons.js：专属 SVG、音乐、静音、有声及经典版图标。
- wordmark.js：经典版手写字标完整 SVG，非字标修改无需重复导出。
- modern.js：新版字标、圆角收藏及双横线菜单，非相关修改无需重复导出。
- assets.js：原版头像、快拍及帖子示例图片地址。
- lab/index.html：独立手机视觉实验室入口。
- lab/lab.js：测试面板、手机图片选择、轮播手势、参考截图叠加、放大校准。
- lab/lab.css：独立实验室样式，不进入正式模板导出。
- 关注按钮使用 Squircle，半径 8px、平滑度 0.9。轮播页码使用 Capsule，平滑度 0.7，用户反馈轮廓满意。
- 视觉实验室使用临时测试数据，正式接入前需完成公共编辑器、角色同步、草稿、作品库和高清导出适配。

## Shape Lab 独立圆角实验室 tools/shape-lab/
- index.html：手机连续轮廓实验室入口。
- app.js：普通圆角、Squircle、Capsule 算法对比、参数调节、预设、参考截图及参数复制。
- style.css：实验室界面、局部放大与对照布局。
- 公共算法位于 studio/core/squircle.js。实验室仅供开发校准，正式模板不依赖实验室页面。
- 选择算法时以目标轮廓为准：正圆用 50%，矩形按钮用 Squircle，胶囊页码及角标用 Capsule。

## 主要接口
模板通过 registry.js 注册，包含 id、name、width、defaults、tools、panels、render，可选 normalize、tick。
自定义面板 render(root,api)，支持 read、change、patch、open、back、refresh、current、toast、detail。
点击成品通过 data-edit 指向面板，data-field 定位字段或评论图片 ID。
公共表单支持 visibleWhen 条件显示。数组更新使用不可变方式。
LAB 旧草稿键 rabbitLabDraft:v1:模板ID。角色库使用独立 IndexedDB rabbitLabCharacterLibrary v1，characters 与 meta 对象仓库。首次兼容读取 rabbitLabCharacters:v1，保留原始 localStorage 数据；新版调用均为异步接口。角色使用 roleId 和 roleSync 记录关联关系；旧资料没有同步标识时保留原有内容，重新选择后启用同步。

## 公共角色调用约定
- 顶部角色图标始终打开完整角色管理，不根据模板改变用途；保留原编辑面板。
- 模板使用 characterPicker(api,{read,apply,account,label,className}) 创建轻量角色选择按钮。read 返回当前资料，apply 接收需要一次性写入的资料。
- account:true 用于推文账号和评论，复制 roleId、name、avatar、handle、verified；默认只复制 roleId、name、avatar，用于微信读书等人物资料。
- account:true 的选择器新建与另存角色时默认展开更多资料；公共管理及非社交模板默认收起。折叠仅影响显示，不清空扩展资料。
- 列表不展示认证勾选图标；选择器仅使用小圆点标识当前人物。公共列表摘要优先备注、账号、英文名；账号模板优先账号；普通人物选择器优先备注与英文名。认证仍由支持的成品模板正常渲染。
- 模板自由编辑不反向更新角色库。roleSync 使用前缀 1，n 代表名称、a 代表头像、h 代表账号、v 代表认证；单独修改字段移除对应同步标识，重新选择角色恢复同步。选择器内另存当前资料只创建独立新角色；空白新建角色保存后直接调用。
- 角色库保存后使用 state.rebase 同步当前资料与撤回重做快照；其他作品打开时按需读取角色，不批量重写已有作品。旧版无 roleSync 的人物保留原有资料。
- 永久删除前使用 preserveRoleBeforeErase 在作品库事务内保留关联资料并解除同步；角色数据库与作品数据库为独立事务，删除失败时提示检查。回收站内角色仍保留资料。
- 完整备份保留人物关联及字段同步标记，恢复时映射角色编号。独立工程及紧急工程保留人物资料快照但解除角色关联，避免跨设备误绑定。
- 新增人物模板时需同时维护 role-sync.js 的模板遍历、模板数据规范化及本地编辑接口。当前已接入推文、微信读书、豆瓣用户和维基人物关系。
- 角色修改、复制、回收站和永久删除统一由完整管理界面提供；选择器仅保留全部、收藏、搜索、选择、收藏切换及新建操作。

## 全局备份约定
- 完整备份导出 BunnyDollBackup v2，扩展名 .bunny，兼容读取 v1。v2 将角色作为独立分条记录保存在头部和作品记录之间，包含角色收藏、回收站、英文名与备注。单份工程仍为 BunnyDollWork v1 JSON。
- 备份包含作品、回收站、已有独立草稿、历史记录、角色、编辑会话及工作室视图偏好。图片随工程本身保存。
- 使用带长度的分条记录和分块完整性校验。单条记录最大 64MB，头部最大 16MB，最多 20000 份内容；仍需考虑 iOS 本机可用内存。
- 恢复采用逐份事务合并，冲突创建独立副本，草稿不覆盖本机草稿。migration 的 backup:v1: 前缀用于记录已恢复工程，保留原 wiki: 迁移记录。
- 恢复不自动切换正在编辑的作品。编辑会话通过恢复结果中的入口主动打开，视图偏好仅可选补充缺失项。
- 备份不加密，完整性校验不等于来源认证。仅导入可信文件。角色使用独立 IndexedDB，恢复时非覆盖合并并映射作品引用。旧版工作室不支持读取新版 v2 完整备份。
- 功能上线后需实测七模板富文本、本地图片、备份下载、恢复、重复导入以及空间不足场景。

## 待开发方向
- 公共收藏夹、草稿管理、查找替换、酒馆脚本联动。
- 大图片存储升级，避免 localStorage 容量不足。
- 已注册推文、备忘录、苹果翻译、豆瓣、微信读书、Kindle、维基百科，继续验证模板编辑体验与成品一致性。
- 正式发布前验证旧数据兼容、字体素材、移动端适配及回退方案。

## 维护要求
本文件是项目索引，不代替实际源码。新增模块时同步更新索引。每次只读取必要文件，避免大规模重复导出。未确认的功能进度不得当作已完成。