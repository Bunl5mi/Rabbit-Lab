import {render,prepareExport,refreshRich} from './preview.js';
import {fontOptions} from '../../studio/core/fonts.js';
import {createPagePanel} from '../../studio/ui/page.js';
import {renderContent} from './editor.js';
const text=(key,label)=>({key,label,type:'text'});
const toggle=(key,label)=>({key,label,type:'toggle'});
const range=(key,label,min,max,step)=>({key,label,type:'range',min,max,step});
const choices=(key,label,options)=>({key,label,type:'chips',options});
function typeFields(prefix){
 return [
  choices(prefix+'Shrink','长文本自动缩小',[[true,'开启'],[false,'关闭']]),
  {...range(prefix+'Size','基础字号 · px',12,40,.5),presets:[17,20,23,26]},
  range(prefix+'Line','行高 · 倍',1,3,.05),
  range(prefix+'Gap','段距 · em',0,3,.05),
  range(prefix+'Tracking','字距 · px',-1,5,.1),
  choices(prefix+'Align','对齐方式',[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']])
 ];
}
export default {
 id:'translate',name:'苹果翻译',width:430,render,prepareExport,refreshRich,
 richFields:{
  sourceText:{textKey:'sourceText',htmlKey:'sourceHtml',gapKey:'sourceGap',label:'原文编辑',typeTab:1},
  resultText:{textKey:'resultText',htmlKey:'resultHtml',gapKey:'resultGap',label:'译文编辑',typeTab:2}
 },
 exportStyles:['/templates/translate/preview.css'],
 defaults:{
  title:'Favorites',languageTitle:'',fromLanguage:'Chinese (Mandarin, Simplified)',toLanguage:'Russian',
  sourceText:'我爱你。',sourceHtml:'',resultText:'Я тебя люблю.',resultHtml:'',
  font:'system',weight:'600',dark:false,native:false,
  sourceSize:23,sourceLine:1.3,sourceGap:.45,sourceTracking:0,sourceAlign:'left',sourceShrink:true,
  resultSize:23,resultLine:1.3,resultGap:.45,resultTracking:0,resultAlign:'left',resultShrink:true,
  height:600,autoHeight:true
 },
 tools:[['components','内容','plus'],['typography','排版','type'],['appearance','外观','appearance'],['page','页面','page'],['more','更多','more']],
 panels:{
  components:{title:'内容',render:renderContent},
  title:{title:'页面标题',fields:[text('title','标题 · 留空显示 Favorites')]},
  languages:{title:'语言名称',fields:[
   text('languageTitle','语言组合标题'),
   {type:'hint',label:'留空时根据原文和译文语言自动生成。自定义标题不会随语言交换而改变。'},
   text('fromLanguage','原文语言'),
   text('toLanguage','译文语言')
  ]},
  source:{title:'原文',richKey:'sourceText'},
  result:{title:'译文',richKey:'resultText'},
  typography:{title:'双语排版',tabs:[
   ['字体',[choices('font','页面字体',fontOptions),choices('weight','正文字重',[['100','极细'],['200','纤细'],['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体'],['800','特粗'],['900','黑体']])]],
   ['原文',typeFields('source')],
   ['译文',typeFields('result')]
  ]},
  appearance:{title:'外观',fields:[toggle('dark','深色模式'),toggle('native','原生色彩'),{type:'hint',label:'原生色彩使用青色译文、播放按钮及对应的原版底部图标。'}]},
  page:createPagePanel(),
  more:{title:'更多',render(root,api){
   for(const [key,label] of [['sourceText','专注编辑原文'],['resultText','专注编辑译文']]){
    const b=document.createElement('button');b.type='button';b.className='action-row';b.textContent=label;b.onclick=()=>api.open('focusBody',key);root.append(b);
   }
   const hint=document.createElement('p');hint.className='hint';hint.textContent='点击成品直接写字，原文和译文分别保存格式。长文本默认自动缩小 6px。';root.append(hint);
  }}
 }
};
