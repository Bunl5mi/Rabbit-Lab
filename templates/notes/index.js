import {render,tick} from './preview.js';
import {fontOptions} from '../../studio/core/fonts.js';
const text=(key,label)=>({key,label,type:'text'});
const toggle=(key,label)=>({key,label,type:'toggle'});
const link=(label,to)=>({type:'link',label,to});
const range=(key,label,min,max,step)=>({type:'range',key,label,min,max,step});
const today=new Date();
const pad=n=>String(n).padStart(2,'0');
export default {
 id:'notes',name:'备忘录',width:430,render,tick,
 defaults:{
  notesFolder:'备忘录',notesTitle:'',showDate:true,timeSync:true,
  date:today.getFullYear()+'/'+(today.getMonth()+1)+'/'+today.getDate(),time:pad(today.getHours())+':'+pad(today.getMinutes()),
  body:'月亮落在兔子的耳朵上。\n今天也是很温柔的一天。',bodyHtml:'',
  font:'system',size:16,weight:'400',line:1.55,gap:.55,tracking:0,align:'left',indent:false,
  dark:false,height:932,autoHeight:false
 },
 tools:[['components','组件','plus'],['typography','排版','type'],['appearance','外观','appearance'],['page','页面','page'],['more','更多','more']],
 panels:{
  components:{title:'组件',fields:[link('文件夹名称','folder'),link('正文标题','title'),link('日期与时间','date'),link('编辑正文','body')]},
  folder:{title:'文件夹名称',fields:[text('notesFolder','文件夹名称')]},
  title:{title:'正文标题',fields:[text('notesTitle','标题 · 留空隐藏')]},
  date:{title:'日期与时间',fields:[toggle('showDate','显示日期和时间'),{...toggle('timeSync','自动同步当前时间'),visibleWhen:{showDate:true}},{...text('date','日期 · 例如 2026/10/12'),visibleWhen:{showDate:true,timeSync:false}},{...text('time','时间 · 例如 12:00'),visibleWhen:{showDate:true,timeSync:false}}]},
  typography:{title:'正文排版',tabs:[
   ['字体',[{type:'chips',key:'font',label:'页面字体',options:fontOptions},{type:'chips',key:'weight',label:'正文字重',options:[['100','极细'],['200','纤细'],['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体'],['800','特粗'],['900','黑体']]}]],
   ['字号',[{...range('size','字号 · px',10,32,.5),presets:[12,14,16,18,20]}]],
   ['间距',[range('line','行高 · 倍',1.3,3,.05),range('gap','段距 · em',0,3,.05),range('tracking','字距 · px',-1,5,.1)]],
   ['对齐',[{type:'chips',key:'align',label:'段落对齐',options:[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']]},{type:'chips',key:'indent',label:'首行缩进',options:[[false,'不缩进'],[true,'两字符']]}]]
  ]},
  appearance:{title:'外观',fields:[toggle('dark','深色模式')]},
  page:{title:'页面',fields:[toggle('autoHeight','根据内容自动缩短页面'),{...range('height','页面最小高度 · px',320,1600,10),visibleWhen:{autoHeight:false}},{type:'hint',label:'正文较长时页面自动延伸，保留完整内容。'}]},
  more:{title:'更多',fields:[link('专注编辑正文','focusBody'),{type:'hint',label:'点正文进入编辑。选中文字后使用马克笔，点击插入的图片可以调整宽度。'}]}
 }
};
