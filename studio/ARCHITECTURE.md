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

## 发布约定

测试仓库 Bunl5mi/Rabbit-Lab。正式仓库 Bunl5mi/Rabbit。测试阶段只提交 LAB 仓库。正式发布前需要验证旧草稿、旧收藏、酒馆通信及回退机制。