import {render,tick,prepareExport} from './preview.js';
import {fontOptions} from '../../studio/core/fonts.js';
import {createPagePanel} from '../../studio/ui/page.js';
import {toolbox} from '../../studio/ui/toolbox.js';
import {initial,normalize} from './model.js';
import {range} from './common.js';
import {richExtension} from './rich.js';
import {basicPanel,topPanel,coverPanel,footerPanel,blocksPanel,sourcesPanel,addBlock} from './editor.js';
import {entriesPanel} from './entries.js';
const choice=(key,label,options)=>({type:'chips',key,label,options});
const add=type=>api=>addBlock(api,type);
export default {
 id:'wiki',name:'维基百科',width:430,render,tick,prepareExport,normalize,defaults:initial(),
 templateIcon:'book',description:'词条 · 图文 · 事实速览 · 人物关系 · 引用',
 exportStyles:['/templates/wiki/preview.css'],richExtension,
 richFields(key,data){
  if(key==='body')return {textKey:'body',htmlKey:'bodyHtml',gapKey:'gap',label:'词条开篇正文',typeTab:1};
  const index=data.blocks.findIndex(b=>b.id===key&&b.type==='paragraph');
  if(index<0)return null;
  return {textKey:{list:'blocks',id:key},htmlKey:'bodyHtml',gapKey:'gap',label:'普通正文 · '+(index+1),typeTab:1};
 },
 panelGroups:{entries:'components',top:'components',basic:'components',cover:'components',blocks:'components',sources:'components',footer:'components'},
 panels:{
  components:toolbox([
   ['词条设置',[
    ['词条管理','folder','entries'],['顶栏搜索','language','top'],['文章头图','picture','cover'],['标题引言','heading','basic']
   ]],
   ['文章内容',[
    ['开篇正文','write','focusBody','body'],['板块管理','menu','blocks'],['注释引用','note','sources'],['页脚修订','clock','footer']
   ]],
   ['快速添加板块',[
    ['普通正文','write',add('paragraph')],['普通图片','picture',add('image')],['大章节','heading',add('section')],['小章节','footer',add('subsection')],
    ['维护提示','info',add('notice')],['事实速览','page',add('facts')],['人物关系','profile',add('relations')]
   ]]
  ]),
  entries:{title:'词条管理',render:entriesPanel,expandable:true},
  top:{title:'顶栏与搜索',render:topPanel},
  basic:{title:'标题、引言与顶注',render:basicPanel,expandable:true},
  cover:{title:'文章头图',render:coverPanel,expandable:true},
  blocks:{title:'文章板块',render:blocksPanel,expandable:true},
  sources:{title:'注释与引用',render:sourcesPanel,expandable:true},
  footer:{title:'修订时间与页脚',render:footerPanel,expandable:true},
  typography:{title:'正文排版',tabs:[
   ['字体',[choice('font','页面字体',fontOptions),choice('weight','正文字重',[['100','极细'],['200','纤细'],['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体'],['800','特粗'],['900','黑体']])]],
   ['字号',[{...range('size','正文大小 · px',8,32,.5),presets:[11,12,14,16,18,20]}]],
   ['间距',[range('line','行高 · 倍',1,3,.05),range('gap','段距 · em',0,5,.05),range('tracking','字距 · px',-1,5,.1)]],
   ['对齐',[choice('align','段落对齐',[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']])]]
  ]},
  page:createPagePanel()
 }
};
