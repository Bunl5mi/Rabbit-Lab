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

## 发布约定

测试仓库 Bunl5mi/Rabbit-Lab。正式仓库 Bunl5mi/Rabbit。测试阶段只提交 LAB 仓库。正式发布前需要验证旧草稿、旧收藏、酒馆通信及回退机制。