export const uid=(prefix='wiki')=>prefix+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9);
export const names={paragraph:'普通正文',image:'普通图片',section:'大章节',subsection:'小章节',notice:'维护提示',facts:'事实速览',relations:'人物关系'};
export const str=v=>typeof v==='string'?v:'';
export const clamp=(v,a,b,f)=>Number.isFinite(Number(v))?Math.max(a,Math.min(b,Number(v))):f;
export const color=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
export function initial(){return {
 language:'zh',interfaceLanguage:'zh',searchText:'',title:'',subtitle:'',disambiguation:'',cover:'',coverCrop:{x:50,y:50,zoom:1},
 body:'',bodyHtml:'',sources:[],blocks:[],footer:'',privacyText:'',aboutText:'',disclaimerText:'',
 showPencil:true,revisionSync:true,revision:'',autoWrapSourceLabel:true,showFooter:true,entryId:'',
 font:'system',weight:'400',size:12,line:1.65,gap:.55,tracking:0,align:'left',height:932,autoHeight:true
};}
export function normalizeBlock(raw){
 const b=raw&&typeof raw==='object'?raw:{};
 const type=Object.hasOwn(names,b.type)?b.type:'paragraph';
 const items=Array.isArray(b.items)?b.items.filter(x=>x&&typeof x==='object').map(x=>{
  const item={...x,id:str(x.id)||uid('item')};
  if(type==='relations'){
   item.roleId=str(x.roleId);item.roleSync=str(x.roleSync);
   item.name=str(x.name);item.image=str(x.image);item.relation=str(x.relation);
  }
  return item;
 }):[];
 return {...b,id:str(b.id)||uid('block'),type,text:str(b.text),html:str(b.html),body:str(b.body),bodyHtml:typeof b.bodyHtml==='string'?b.bodyHtml:str(b.html),src:str(b.src),alt:str(b.alt),caption:str(b.caption),width:clamp(b.width,10,100,100),date:str(b.date),color:color(b.color,'#959392'),background:color(b.background,'#fafaf9'),icon:str(b.icon),title:str(b.title),summary:str(b.summary),open:b.open===true,image:str(b.image),imageAlt:str(b.imageAlt),imageCaption:str(b.imageCaption),imageRatio:['3-4','original'].includes(b.imageRatio)?b.imageRatio:'4-3',items};
}
export function newBlock(type){return normalizeBlock({type,title:type==='relations'?'人物关系':'',open:type==='facts'});}
export function normalize(raw){
 const defaults=initial();const d={...defaults};
 for(const key of Object.keys(defaults)){
  const value=raw?.[key];
  if(Array.isArray(defaults[key])){if(Array.isArray(value))d[key]=value;}
  else if(value!==null&&typeof value===typeof defaults[key])d[key]=value;
 }
 d.language=d.language==='en'?'en':'zh';d.interfaceLanguage=d.interfaceLanguage==='en'?'en':'zh';
 d.blocks=d.blocks.map(normalizeBlock);
 d.sources=d.sources.filter(x=>x&&typeof x==='object').map(x=>({...x,id:str(x.id)||uid('source'),type:x.type==='reference'?'reference':'note',label:str(x.label),content:str(x.content)}));
 const c=d.coverCrop||{};d.coverCrop={x:clamp(c.x,0,100,50),y:clamp(c.y,0,100,50),zoom:clamp(c.zoom,1,3,1)};
 d.size=clamp(d.size,8,32,12);d.line=clamp(d.line,1,3,1.65);d.gap=clamp(d.gap,0,5,.55);d.tracking=clamp(d.tracking,-1,5,0);d.height=clamp(d.height,320,1600,932);
 if(!['left','right','center','justify'].includes(d.align))d.align='left';return d;
}
export function revisionText(d){
 if(!d.revisionSync)return d.revision.trim();
 const date=new Date();const time=String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');
 if(d.interfaceLanguage==='en')return 'This page was last edited on '+date.getDate()+' '+date.toLocaleString('en-US',{month:'long'})+' '+date.getFullYear()+', at '+time+'.';
 return '本页面最后修订于 '+date.getFullYear()+'年'+(date.getMonth()+1)+'月'+date.getDate()+'日（星期'+'日一二三四五六'[date.getDay()]+'）'+time+'。';
}
export function sourceLabel(value,wrap){
 const s=str(value).trim();if(!s||!wrap)return s;
 if([['［','］'],['[',']'],['【','】'],['（','）'],['(',')']].some(([a,b])=>s.startsWith(a)&&s.endsWith(b)))return s;
 return '［'+s+'］';
}
