import {render} from './preview.js';
const text=(key,label)=>({key,label,type:'text'});
const toggle=(key,label,open)=>({key,label,type:'toggle',open});
const range=(key,label,min,max,step)=>({key,label,type:'range',min,max,step});
const link=(label,to)=>({label,to,type:'link'});
export default {
 id:'tweet',name:'推文',width:430,render,
 defaults:{bodyHtml:'',editMode:'inline',name:'Rabbit',handle:'rabbit',body:'月亮落在兔子的耳朵上。\n今天也是很温柔的一天。',verified:false,translation:false,language:'英语',rate:false,time:'12:00',date:'2026/10/12',views:'32万',reply:'26',retweet:'35',like:'263',bookmark:'18',size:16,line:1.55,gap:0.55,weight:'400',font:'system',dark:false,height:560},
 tools:[['components','组件','plus'],['typography','排版','type'],['appearance','外观','appearance'],['page','页面','page'],['more','更多','more']],
 panels:{
  components:{title:'组件',fields:[toggle('verified','蓝 V 认证'),toggle('translation','显示翻译提示','translation'),toggle('rate','显示评价此翻译'),link('账号资料','account'),link('发布时间与浏览量','meta'),link('互动数据','metrics')]},
  account:{title:'账号资料',fields:[text('name','用户名'),text('handle','用户 ID'),toggle('verified','蓝 V 认证')]},
  body:{title:'正文内容',fields:[{type:'textarea',key:'body',label:'正文 · 换行另起一段'},link('调整正文排版','typography')]},
  translation:{title:'翻译提示',fields:[toggle('translation','显示翻译提示'),text('language','翻译源语言'),toggle('rate','显示评价此翻译')]},
  meta:{title:'发布时间与浏览量',fields:[text('time','时间'),text('date','日期'),text('views','浏览量')]},
  metrics:{title:'互动数据',fields:[text('reply','回复'),text('retweet','转发'),text('like','点赞'),text('bookmark','书签')]},
  typography:{title:'正文排版',fields:[{type:'select',key:'font',label:'字体',options:[['system','系统默认'],['serif','系统宋体'],['mono','等宽字体']]},{type:'select',key:'weight',label:'字重',options:[['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体']]},range('size','字号 · px',10,30,0.5),range('line','行距',1,3,0.05),range('gap','段距 · em',0,3,0.05)]},
  appearance:{title:'外观',fields:[toggle('dark','深色模式')]},
  page:{title:'页面',fields:[range('height','页面最小高度 · px',320,1200,10),{type:'hint',label:'页面会随正文自动延伸，底部的缩放按钮只改变工作室内的显示大小。'}]},
  more:{title:'更多',fields:[{type:'select',key:'editMode',label:'正文编辑方式',options:[['inline','直接在成品中编辑'],['drawer','底部编辑模式']]},link('编辑正文','body'),link('账号资料','account'),link('翻译提示','translation'),link('互动数据','metrics'),{type:'hint',label:'LAB 02 · 两种编辑方式共用一份正文。选中文字后使用格式栏，点击展开可专注编辑。'}]}
 }
};