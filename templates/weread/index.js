import {fontOptions} from '../../studio/core/fonts.js';
import {createPagePanel} from '../../studio/ui/page.js';
import {toolbox} from '../../studio/ui/toolbox.js';
import {defaults,normalize} from './model.js?v=sync-121a545';
import {render,tick,refreshRich,prepareExport} from './preview.js?v=review-b75ddcf';
import {coverPanel,readersPanel,timePanel,publishPanel,assetPanel,ratingPanel,tagsPanel,tagPanel,reviewsPanel,reviewPanel,addReview} from './editor.js?v=sync-121a545';
const text=(key,label)=>({type:'text',key,label});
const options=(key,label,values)=>({type:'chips',key,label,options:values});
const range=(key,label,min,max,step)=>({type:'range',key,label,min,max,step});
export default {
 id:'weread',name:'微信读书',width:430,defaults,normalize,render,tick,refreshRich,prepareExport,
 templateIcon:'book',description:'书籍详情与多条书评',
 exportStyles:['/templates/weread/preview.css'],
 modes:{key:'showRating',items:[[false,'简洁'],[true,'完整']],select:(api,value)=>api.patch({showRating:value})},
 richFields(key,data){
  const index=data.reviews.findIndex(r=>r.id===key);if(index<0)return null;
  return {textKey:{list:'reviews',id:key},htmlKey:'bodyHtml',gapKey:'gap',label:'书评 '+(index+1)};
 },
 panelGroups:{book:'components',cover:'components',description:'components',rank:'components',readers:'components',reading:'components',publish:'components',copyright:'components',rating:'components',badge:'components',tags:'components',tag:'components',reviews:'components',review:'components',addReview:'components'},
 panels:{
  components:toolbox([
   ['书籍信息',[
    ['封面','picture','cover'],['书名作者','heading','book'],['书籍简介','info','description'],['榜单','star','rank']
   ]],
   ['阅读数据',[
    ['阅读人数','profile','readers'],['阅读进度','clock','reading'],['字数出版','page','publish'],['版权信息','book','copyright']
   ]],
   ['推荐与书评',[
    ['推荐评价','star','rating'],['评价标签','bookmark','tags'],['书评管理','comment','reviews'],['添加书评','plus',addReview]
   ]]
  ]),
  book:{title:'书籍资料',fields:[text('title','书名'),text('author','作者'),text('translator','译者 · 留空隐藏')]},
  cover:{title:'书籍封面',render:coverPanel},
  description:{title:'书籍简介',expandable:true,fields:[{type:'textarea',key:'description',label:'内容简介'},{type:'hint',label:'成品沿用原版两行简介，超出部分自动省略。'}]},
  rank:{title:'书籍榜单',expandable:true,render:assetPanel('rank')},
  readers:{title:'阅读人数',render:readersPanel},
  reading:{title:'阅读时长与进度',render:timePanel},
  publish:{title:'字数与出版时间',render:publishPanel},
  copyright:{title:'版权信息',fields:[text('publisher','出版方')]},
  rating:{title:'推荐与评价',expandable:true,render:ratingPanel},
  badge:{title:'推荐徽章',expandable:true,render:assetPanel('badge')},
  tags:{title:'评价标签',expandable:true,render:tagsPanel},
  tag:{title:'编辑标签',render:tagPanel},
  reviews:{title:'书评管理',expandable:true,render:reviewsPanel},
  review:{title:'书评资料',expandable:true,render:reviewPanel},
  addReview:{title:'写点评',render(root,api){const b=document.createElement('button');b.type='button';b.className='wr-button primary';b.textContent='＋ 添加书评';b.onclick=()=>addReview(api);root.append(b);}},
  typography:{title:'正文排版',tabs:[
   ['字体',[options('font','页面字体',fontOptions),options('bookFont','书名与作者',[['original','原版宋体'],['follow','跟随页面']]),options('numberFont','数字字体',[['independent','专用数字字体'],['follow','跟随页面']]),options('weight','书评字重',[['100','极细'],['200','纤细'],['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体'],['800','特粗'],['900','黑体']])]],
   ['字号',[{...range('size','书评字号 · px',8,30,.5),presets:[11,12,13,14,15,16]}]],
   ['间距',[range('line','行高 · 倍',1,3,.05),range('gap','段距 · em',0,3,.05),range('tracking','字距 · px',-1,5,.1)]],
   ['对齐',[options('align','书评对齐',[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']])]]
  ]},
  page:createPagePanel()
 }
};
