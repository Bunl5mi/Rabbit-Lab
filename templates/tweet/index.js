import {fontOptions} from '../../studio/core/fonts.js';
import {render} from './preview.js';
import {renderProfile} from '../../studio/ui/profile.js';
import {renderMetrics,renderTime,refreshTweetTime} from './social.js';
import {renderMediaPanel,renderCropPanel,normalizeMedia} from './media.js';
import {renderCommentsPanel,renderCommentPanel,normalizeComments} from './comments.js';
const text=(key,label)=>({key,label,type:'text'});
const toggle=(key,label,open)=>({key,label,type:'toggle',open});
const range=(key,label,min,max,step)=>({key,label,type:'range',min,max,step});
const link=(label,to)=>({label,to,type:'link'});
export default {
 id:'tweet',name:'推文',width:430,render,tick:refreshTweetTime,
 normalize(data){return {...data,media:normalizeMedia(data.media),comments:normalizeComments(data.comments)};},
 defaults:{replyText:'发布你的回复',showBottom:true,media:[],comments:[],commentsEnabled:false,roleId:'',avatar:'',timeSync:false,bodyHtml:'',tracking:0,align:'left',name:'Rabbit',handle:'rabbit',body:'月亮落在兔子的耳朵上。\n今天也是很温柔的一天。',verified:false,translation:false,language:'英语',rate:false,time:'12:00',date:'2026/10/12',views:'32万',reply:'26',retweet:'35',like:'263',bookmark:'18',size:14,line:1.55,gap:0.55,weight:'580',font:'system',dark:false,height:600},
 tools:[['components','组件','plus'],['typography','排版','type'],['appearance','外观','appearance'],['page','页面','page'],['more','更多','more']],
 panels:{
  media:{title:'推文图片',render:renderMediaPanel,expandable:true},
  crop:{title:'调整图片',render:renderCropPanel,expandable:true},
  comments:{title:'评论区',render:renderCommentsPanel,expandable:true},
  comment:{title:'编辑评论',render:renderCommentPanel,expandable:true},
  components:{title:'组件',expandable:true,fields:[
   link('账号资料','account'),
   link('翻译设置','translation'),
   link('推文图片','media'),
   link('评论区','comments'),
   link('发布时间与浏览量','meta'),
   link('互动数据','metrics')
  ]},
  account:{title:'账号资料',render:renderProfile},

  translation:{title:'翻译设置',fields:[
   toggle('translation','显示翻译提示'),
   {...text('language','翻译源语言'),visibleWhen:{translation:true}},
   toggle('rate','显示评价此翻译')
  ]},
  meta:{title:'发布时间与浏览量',render:renderTime},
  metrics:{title:'互动数据',render:renderMetrics},
  typography:{title:'正文排版',tabs:[
   ['字体',[{type:'chips',key:'font',label:'页面字体',options:fontOptions},{type:'chips',key:'weight',label:'正文字重',options:[['100','极细'],['200','纤细'],['300','细体'],['400','常规'],['500','中等'],['580','原版'],['600','半粗'],['700','粗体'],['800','特粗'],['900','黑体']]}]],
   ['字号',[{...range('size','字号 · px',10,30,0.5),presets:[12,14,16,18,20]}]],
   ['间距',[range('line','行高 · 倍',1,3,0.05),range('gap','段距 · em',0,3,0.05),range('tracking','字距 · px',-1,5,0.1)]],
   ['对齐',[{type:'chips',key:'align',label:'段落对齐',options:[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']]}]]
  ]},
  appearance:{title:'外观',fields:[toggle('dark','深色模式'),toggle('showBottom','显示底部回复栏'),{...text('replyText','底部回复文字'),visibleWhen:{showBottom:true}}]},
  bottom:{title:'底部回复栏',fields:[toggle('showBottom','显示底部回复栏'),{...text('replyText','回复文字'),visibleWhen:{showBottom:true}}]},
  page:{title:'页面',fields:[range('height','页面最小高度 · px',320,1200,10),{type:'hint',label:'页面会随正文自动延伸，底部的缩放按钮只改变工作室内的显示大小。'}]},
  more:{title:'更多',fields:[link('专注编辑正文','focusBody'),link('账号与角色库','account'),link('翻译提示','translation'),link('发布时间','meta'),link('互动数据','metrics'),{type:'hint',label:'点正文直接输入。选中文字可修改局部格式，Aa 调整整篇正文。'}]}
 }
};