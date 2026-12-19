# Rabbit Studio LAB

手机端模块化排版工作室。使用原生 ES Modules，不依赖构建工具。

## 目录职责

- index.html：工作室外框与样式入口。
- studio/app.js：模板生命周期、面板导航、实时预览、视口管理。
- studio/registry.js：注册可用模板。
- studio/core/state.js：独立测试草稿、撤回和重做。
- studio/ui/fields.js：公共输入控件。
- studio/icons.js：公共 SVG 图标。
- studio/styles/studio.css：工作室外观。
- templates/：各模板独立代码与成品样式。

## 新增模板

模板导出对象包含 id、name、width、defaults、tools、panels、render。注册到 registry.js，并在 HTML 引入模板专属 CSS。

render(root,data) 只负责渲染当前成品。可点击元素使用 data-edit 指向面板标识，data-field 可定位具体输入项。用户输入通过 textContent 写入。独立模板 CSS 使用专属前缀。

面板支持 text、textarea、select、range、toggle、link、hint。开关使用 open 指定打开后的设置面板。关闭组件保留其设置。

## 数据约定

LAB 01 使用 rabbitLabDraft:v1: 加模板 id 存储平面基础字段。历史最多 40 步，相邻输入合并。新增数组、图片、富文本之前应扩展为深复制、数据校验和版本迁移机制。

## LAB 04 · 公共能力

- studio/core/images.js：本地图片压缩、居中方形裁剪和图片数据校验。
- studio/core/characters.js：独立角色库，存储键 rabbitLabCharacters:v1。
- studio/ui/profile.js：账号资料与角色选择面板。
- templates/tweet/social.js：互动算法、时间计算、数据面板。
- state.patch(values)：多个基础字段组成一次历史记录，适用于切换角色和 ROLL。当前头像为字符串，仍使用平面状态。新增数组前需扩展历史快照机制。
- 模板可声明 tick(root,data)，只更新实时元素，不应重建正文或写入撤回历史。
- 自定义面板使用 render(root,api)，可调用 read、change、patch、refresh、open、current、toast。异步图片处理完成后须检查 current()。
- 角色库与当前作品独立保存，删除角色不删除当前作品资料。测试阶段不使用正式版存储键。

## LAB 05 · 数组、图片与评论

- 模板 normalize(data) 负责恢复草稿时的结构校验及旧数据兼容。
- 状态数组和内部对象按不可变数据处理。修改时使用 map、filter 或展开运算符生成新数组，不直接修改原数组。
- 自定义面板 api.detail 用于定位图片和评论 ID，api.open(key,detail) 打开子面板，api.back() 返回。
- templates/tweet/media.js：图片管理及非破坏性构图。保存压缩图片、位置和缩放参数。
- templates/tweet/comments.js：评论编辑、排序、角色选择和预览。
- templates/tweet/social.js：集中维护主推文与评论的互动生成算法。
- 当前图片和评论仍保存在 LAB 本地草稿中，后续应将大图片资源迁入独立 IndexedDB 资源库。

## 公共表单条件显示

公共 renderFields 支持 visibleWhen，例如 `{type:'text',key:'language',label:'翻译源语言',visibleWhen:{translation:true}}`。

- 条件字段与控制字段应在同一次 renderFields 调用中传入。
- 多个条件同时满足时显示。
- 隐藏时不清空原有数据。
- 支持输入框、开关、下拉菜单、数值控件、链接和说明文字。
- 组件首页优先使用统一的导航入口，具体开关放入对应功能的二级面板，避免重复配置。

## LAB 06 · 成品与公共资源

- templates/tweet/assets.js：统一管理原版推文图片素材与双主题地址。
- templates/tweet/icons.js：推文专属 SVG，包括 Grok、认证图标和评论图标。
- studio/core/fonts.js：公共字体目录、可用字重和按需加载。
- studio/styles/fonts.css：原版仓库本地字体声明。
- studio/core/squircle.js：公共连续圆角路径及 SVG 遮罩。
- 推文预览保持 430px 逻辑宽度，编辑与沉浸预览共用同一份结构。
- 成品素材失败时保留部分基础 SVG 和文字作为后备显示。
- 字体与原版图片均为外部引用，正式发布前应检查网络可用性及资源路径。

## 工作室偏好记忆

- studio/core/preferences.js 独立管理工作室使用偏好，不写入作品内容或撤回历史。
- rabbitLabWorkspace:last:v1 保存最后使用的模板标识，失效时回到第一个可用模板。
- rabbitLabWorkspace:view:v1: 加模板 ID，分别保存缩放、画布位置、内部滚动、排版分类及抽屉高度。
- 主动触摸或操作时停止位置恢复，不自动打开键盘、弹窗或编辑面板。
- Kindle 高级导出保留原版屏幕整体渲染及光影检测入口，默认收起，不改变原有默认渲染路线。
- 同一页面内仅复用全部通过的浏览器基础绘制能力结果，每张成品仍独立检查完整性。

## 发布约定

测试仓库 Bunl5mi/Rabbit-Lab。正式仓库 Bunl5mi/Rabbit。测试阶段只提交 LAB 仓库。正式发布前需要验证旧草稿、旧收藏、酒馆通信及回退机制。