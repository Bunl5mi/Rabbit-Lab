import {toolbox} from '../../studio/ui/toolbox.js';
import {defaults,normalize,fontChoices} from './model.js';
import {richExtension} from './rich.js';
import {paperPanel,materialPanel,layoutPanel,pagePanel,contentTools} from './editor.js';
import {render,refreshRich,tick,prepareExport} from './preview.js?v=138';
const text=(key,label)=>({type:'text',key,label});
const toggle=(key,label)=>({type:'toggle',key,label});
const chips=(key,label,options)=>({type:'chips',key,label,options});
const range=(key,label,min,max,step)=>({type:'range',key,label,min,max,step});
export default {
 id:'kindle',name:'Kindle',runtimeVersion:'13.8',width:430,defaults,normalize,render,tick,prepareExport,refreshRich,richExtension,
 templateIcon:'note',exportStyles:['/templates/kindle/preview.css'],
 modes:{key:'device',items:[['device','整机'],['screen','屏幕']],select:(api,value)=>api.patch({device:value})},
 richFields:{body:{textKey:'body',htmlKey:'bodyHtml',label:'Kindle 正文',gapKey:'gap'}},
 panelGroups:{header:'components',footer:'components',layouts:'components',paper:'components',material:'components',writing:'components'},
 panels:{
  components:toolbox([
   ['阅读内容',[
    ['页眉','clock','header'],['章节模板','book','layouts'],['正文工具','write','writing']
   ]],
   ['阅读设备',[
    ['纸张墨色','appearance','paper'],['设备质感','picture','material'],['页脚','footer','footer']
   ]]
  ]),
  header:{title:'页眉',fields:[{type:'select',key:'header',label:'顶部内容',options:[['time','当前时间'],['custom','自定义文字'],['hidden','不显示']]},{...text('headerText','自定义文字'),visibleWhen:{header:'custom'}}]},
  footer:{title:'页码与进度',fields:[toggle('showPage','显示页码'),{...text('page','页码'),visibleWhen:{showPage:true}},toggle('showProgress','显示阅读进度'),{...text('progress','阅读进度'),visibleWhen:{showProgress:true}},{type:'hint',label:'页码自动补充「第」「页」，阅读进度自动补充百分号。'}]},
  layouts:{title:'章节模板',expandable:true,render:layoutPanel},
  writing:{title:'正文工具',render:contentTools},
  paper:{title:'纸张与墨色',expandable:true,render:paperPanel},
  material:{title:'设备质感',expandable:true,render:materialPanel},
  page:{title:'画布',render:pagePanel},
  typography:{title:'全书排版',tabs:[
   ['字体',[chips('font','正文字体',fontChoices),chips('weight','全书基础字重',[['100','极细'],['200','纤细'],['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体'],['800','特粗'],['900','黑体']]),chips('uiFont','时间与页脚字体',[['device','设备苹方'],['original','原版苹方']]),chips('logoFont','机身标志字体',[['original','原版字体'],['device','设备字体']])]],
   ['字号',[{...range('size','正文字号 · px',8,24,.5),presets:[10,11,12,13,14,16]}]],
   ['间距',[range('line','行高 · 倍',1,3,.01),range('gap','段距 · em',0,3,.01),range('tracking','字距 · px',-1,5,.1),range('margin','左右页边距 · px',0,100,1)]],
   ['布局',[chips('indent','首行缩进',[[true,'两字符'],[false,'不缩进']]),chips('align','正文对齐',[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']]),chips('vertical','纵向位置',[['top','靠上'],['center','居中'],['bottom','贴底']])]]
  ]}
 }
};
