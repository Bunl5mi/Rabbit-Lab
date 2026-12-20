import {render,prepareExport,tick,refreshRich} from './preview.js';
import {fontOptions,getFont} from '../../studio/core/fonts.js';
import {isLocalImage} from '../../studio/core/images.js';
import {createPagePanel} from '../../studio/ui/page.js';
import {toolbox} from '../../studio/ui/toolbox.js';
import {information,scorePanel,datePanel,starPanel,footerPanel,userPanel,coverPanel,appearancePanel,today} from './editor.js';
function initial(movie=false){
 return {
  title:movie?'春天从他的遗址经过':'漫长的回声',year:movie?'2026':'',
  meta:movie?'中国 / 剧情 爱情 / 兔丽叶':'示例作者 / 2026 / 示例出版社',
  movieTextColor:'white',score:8.4,name:'兔兔',date:today(),dateSync:true,status:'',stars:5,
  bodyHtml:'',roleId:'',roleSync:'',
  body:movie?'有些故事，在春天结束，又在另一个春天重新开始。':'读到最后一页的时候，窗外已经暗下来了。我把书合上，坐了一会儿，忽然想起小时候住过的那间屋子。',
  footer:'',image:'',avatar:'',color:'#e9e9e6',colorMode:'default',sample:{},crop:{x:50,y:50,zoom:1},
  font:'system',weight:'400',size:15,line:1.78,gap:.55,tracking:0,align:'left',height:780,autoHeight:true
 };
}
const keys=Object.keys(initial());
const defaults={format:'book',...initial(),other:initial(true)};
function clean(raw,movie){
 const d=initial(movie);
 if(!raw||typeof raw!=='object')return d;
 for(const key of keys){if(typeof raw[key]===typeof d[key]&&typeof d[key]!=='object')d[key]=raw[key];}
 const clamp=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
 d.image=isLocalImage(d.image)?d.image:'';d.avatar=isLocalImage(d.avatar)?d.avatar:'';
 d.score=clamp(d.score,0,10,8.4);d.stars=clamp(d.stars,0,5,5);
 d.size=clamp(d.size,8,30,15);d.line=clamp(d.line,1,3,1.78);d.gap=clamp(d.gap,0,5,.55);
 d.tracking=clamp(d.tracking,-1,5,0);d.height=clamp(d.height,320,1600,780);
 if(!['left','right','center','justify'].includes(d.align))d.align='left';
 if(!fontOptions.some(([k])=>k===d.font))d.font='system';
 if(!getFont(d.font).weights.length)d.font='system';
 if(!/^#[0-9a-f]{6}$/i.test(d.color))d.color='#e9e9e6';
 if(!['default','image','manual'].includes(d.colorMode))d.colorMode='default';
 d.movieTextColor=d.movieTextColor==='black'?'black':'white';
 const c=raw.crop||{};d.crop={x:clamp(c.x,0,100,50),y:clamp(c.y,0,100,50),zoom:clamp(c.zoom,1,3,1)};
 const s=raw.sample;
 if(Array.isArray(s?.rgb)&&s.rgb.length===3&&s.rgb.every(v=>Number.isFinite(v)&&v>=0&&v<=255)&&Number.isFinite(s.average)){
  d.sample={rgb:s.rgb.slice(),average:clamp(s.average,0,1,.5),colors:Array.isArray(s.colors)?s.colors.filter(v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)).slice(0,6):[]};
 }else if(d.colorMode==='image')d.colorMode='default';
 return d;
}
function swap(api,format){
 const current=api.read();if(current.format===format)return;
 const other=Object.fromEntries(keys.map(key=>[key,current[key]]));
 api.patch({...clean(current.other,format==='movie'),format,other});
 api.toast(format==='movie'?'已切换为影评':'已切换为书评');
}
const range=(key,label,min,max,step)=>({type:'range',key,label,min,max,step});
const choice=(key,label,options)=>({type:'chips',key,label,options});
export default {
 id:'douban',name:'豆瓣',width:430,defaults,render,tick,prepareExport,refreshRich,
 richFields:{body:{textKey:'body',htmlKey:'bodyHtml',label:'评价正文',gapKey:'gap'}},
 exportStyles:['/templates/douban/preview.css'],
 normalize(data){const movie=data.format==='movie';return {format:movie?'movie':'book',...clean(data,movie),other:clean(data.other,!movie)};},
 templateIcon:'book',description:'书评 · 影评',
 modes:{key:'format',items:[['book','书评'],['movie','影评']],select:swap},
 panelGroups:{info:'components',cover:'components',score:'components',user:'components',date:'components',stars:'components',footer:'components',appearance:'components'},
 panels:{
  components:toolbox(d=>[
   [d.format==='movie'?'影视作品':'书籍作品',[
    [d.format==='movie'?'电影背景':'书籍封面','picture','cover'],['作品资料','info','info'],['豆瓣评分','star','score'],['主题配色','appearance','appearance']
   ]],
   ['个人评价',[
    ['用户资料','profile','user'],['日期状态','clock','date'],['个人星级','star','stars'],['标记文字','footer','footer']
   ]]
  ]),
  info:{title:'作品信息',render:information},
  cover:{title:'图片与构图',expandable:true,render:coverPanel},
  score:{title:'豆瓣评分',render:scorePanel},
  user:{title:'头像与昵称',render:userPanel},
  date:{title:'日期与状态',render:datePanel},
  stars:{title:'个人星级',render:starPanel},
  reviewText:{title:'评价正文',richKey:'body'},
  footer:{title:'底部文字',render:footerPanel},
  typography:{title:'正文排版',tabs:[
   ['字体',[choice('font','页面字体',fontOptions),choice('weight','正文字重',[['100','极细'],['200','纤细'],['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体'],['800','特粗'],['900','黑体']])]],
   ['字号',[{...range('size','正文大小 · px',8,30,.5),presets:[12,14,15,16,18,20]}]],
   ['间距',[range('line','行高 · 倍',1,3,.01),range('gap','段距 · em',0,5,.05),range('tracking','字距 · px',-1,5,.1)]],
   ['对齐',[choice('align','段落对齐',[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']])]]
  ]},
  appearance:{title:'主题配色',expandable:true,render:appearancePanel},
  page:createPagePanel()
 }
};
