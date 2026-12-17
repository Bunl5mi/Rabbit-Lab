import {renderFields} from '../../studio/ui/fields.js';
import {compressLocalImage,isLocalImage} from '../../studio/core/images.js';
import {sampleImageURL,hexRgb} from '../../studio/core/colors.js';
import {icon} from '../../studio/icons.js';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(label,fn,cls='db-button'){const b=node('button',cls,label);b.type='button';b.onclick=fn;return b;}
function link(label,key,api){const b=button(label,()=>api.open(key),'action-row');b.insertAdjacentHTML('beforeend',icon('next'));return b;}
function fields(root,items,api,change=api.change){const box=node('div');root.append(box);renderFields(box,items,api.read(),change,api.open);return box;}
const text=(key,label)=>({type:'text',key,label});
const range=(key,label,min,max,step)=>({type:'range',key,label,min,max,step});
function choices(root,items,value,change){
 const list=node('div','db-choice');
 items.forEach(([key,label])=>{const b=button(label,()=>change(key));b.setAttribute('aria-pressed',String(key===value));list.append(b);});
 root.append(list);
}
export function workPanel(root,api,swap){
 const d=api.read();root.className='db-editor';
 choices(root,[['book','书评'],['movie','影评']],d.format,key=>{if(api.current()&&key!==api.read().format)swap(api,key);});
 root.append(link(d.format==='movie'?'电影背景与构图':'书籍封面与构图','cover',api),link('作品信息','info',api),link('豆瓣评分','score',api));
 root.append(node('p','hint','书评与影评分别保存图片、正文、配色和排版，切换不会清空另一份作品。'));
}
export function information(root,api){
 const movie=api.read().format==='movie';
 const list=[text('title',movie?'电影名称':'书名')];
 if(movie)list.push(text('year','上映年份 · 留空隐藏'));
 list.push(text('meta','作品资料'));
 const box=fields(root,list,api);
 box.querySelector('#field-meta').placeholder=movie?'地区 / 类型 / 演员':'作者 / 出版年份 / 出版社';
}
export function scorePanel(root,api){
 root.className='db-editor';
 fields(root,[range('score','豆瓣评分 · 0–10',0,10,.1)],api,(key,value,merge)=>api.change(key,Math.round(value*10)/10,merge));
 root.append(node('p','hint','评分显示一位小数，星级沿用原版规则，按最接近的半星显示。'));
}
export function reviewPanel(root,api){
 const movie=api.read().format==='movie';
 root.append(link('头像与昵称','user',api),link('日期与状态','date',api),link('个人星级','stars',api),link(movie?'编辑影评':'编辑书评','reviewText',api),link('底部标记文字','footer',api));
}
export function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
export function datePanel(root,api){
 const d=api.read();
 const items=[{type:'toggle',key:'dateSync',label:'自动同步当前日期'},{...text('date','日期'),visibleWhen:{dateSync:false}},text('status','阅读 / 观看状态')];
 const box=fields(root,items,api,(key,value,merge)=>{
  if(key==='dateSync')api.patch({dateSync:value,...(!value?{date:today()}:{})});
  else api.change(key,value,merge);
 });
 box.querySelector('#field-status').placeholder=d.format==='movie'?'留空显示看过':'留空显示读过';
 if(d.dateSync)root.append(node('p','hint','当前日期：'+today()));
}
export function starPanel(root,api){
 root.className='db-editor';
 const list=node('div','db-star-picker');root.append(list);
 function sync(){Array.from(list.children).forEach((b,i)=>{b.classList.toggle('lit',i<Math.floor(api.read().stars));b.classList.toggle('half',i===Math.floor(api.read().stars)&&api.read().stars%1===.5);});}
 for(let i=1;i<=5;i++){
  const b=button('★',()=>api.patch({stars:api.read().stars===i?i-.5:i}));
  b.setAttribute('aria-label',i+' 星');list.append(b);
 }
 sync();fields(root,[range('stars','个人评分 · 0–5 星',0,5,.5)],api,(key,value,merge)=>{api.change(key,Math.round(value*2)/2,merge);sync();});
 root.append(node('p','hint','点击星星设置整星，再点一次设为半星。也可以使用下方滑块。'));
}
export function reviewText(root,api){
 root.className='db-editor db-text-editor';
 const movie=api.read().format==='movie';
 const box=fields(root,[{type:'textarea',key:'body',label:movie?'影评正文':'书评正文'}],api);
 const input=box.querySelector('textarea');input.placeholder='在这里写下你的'+(movie?'影评':'书评')+'……';
 root.append(link('正文排版','typography',api));
}
export function footerPanel(root,api){
 const box=fields(root,[text('footer','底部标记文字')],api);
 box.querySelector('input').placeholder=api.read().format==='movie'?'在豆瓣标记了56部影视':'在豆瓣标记了56本图书';
 root.append(node('p','hint','留空显示原版默认文字。'));
}
function pickImage(root,api,avatar){
 const key=avatar?'avatar':'image';
 const movie=api.read().format==='movie';
 const label=avatar?'头像':movie?'电影背景':'书籍封面';
 const input=node('input');input.type='file';input.accept='image/*';input.hidden=true;
 const select=button((api.read()[key]?'更换':'选择')+label,()=>input.click());
 const remove=button('移除',()=>{
  if(!api.current()||!confirm('移除当前'+label+'吗？可通过撤回恢复。'))return;
  api.patch(avatar?{avatar:''}:{image:'',crop:{x:50,y:50,zoom:1},sample:{},...(api.read().colorMode==='image'?{colorMode:'default'}:{})});
 });
 remove.hidden=!api.read()[key];
 const tools=node('div','db-actions');tools.append(select,remove);root.append(input,tools);
 input.onchange=async()=>{
  const file=input.files?.[0];input.value='';if(!file)return;
  select.disabled=true;remove.disabled=true;select.textContent='正在处理…';
  try{
   const source=await compressLocalImage(file,{maxSize:avatar?320:1200,quality:avatar?.86:.88,square:avatar});
   if(!api.current())return;
   if(source.length>(avatar?400000:1900000))throw new Error('图片压缩后仍然过大，请换一张较小的图片');
   if(avatar){api.patch({avatar:source});api.toast('头像已更新');return;}
   const sample=await sampleImageURL(source);
   if(!api.current())return;
   api.patch({image:source,crop:{x:50,y:50,zoom:1},sample:sample||{},color:sample?.hex||'#e9e9e6',colorMode:sample?'image':'default'});
   api.toast(sample?'已根据图片自动配色':'图片已更新');
  }catch(error){if(api.current()){api.toast(error.message||'图片处理失败');api.refresh();}}
 };
}
export function userPanel(root,api){
 root.className='db-editor';const d=api.read();
 const avatar=node('div','db-avatar-preview');
 if(isLocalImage(d.avatar)){const img=node('img');img.src=d.avatar;img.alt='用户头像';avatar.append(img);}else avatar.textContent=Array.from(d.name.trim())[0]||'兔';
 root.append(avatar);pickImage(root,api,true);
 fields(root,[text('name','用户昵称')],api,(key,value,merge)=>{api.change(key,value,merge);if(!d.avatar)avatar.textContent=Array.from(value.trim())[0]||'兔';});
}
export function coverPanel(root,api){
 root.className='db-editor';const d=api.read();
 if(!d.image){pickImage(root,api,false);root.append(node('p','hint','选择图片后自动提取主题颜色。图片仅保存在当前浏览器的测试草稿中。'));return;}
 const frame=node('div','db-crop'+(d.format==='book'?' portrait':''));
 const img=node('img');img.src=d.image;img.draggable=false;img.alt='调整图片构图';frame.append(img);root.append(frame);
 function paint(){const c=api.read().crop;img.style.width=c.zoom*100+'%';img.style.height=c.zoom*100+'%';img.style.left=(1-c.zoom)*c.x+'%';img.style.top=(1-c.zoom)*c.y+'%';img.style.objectPosition=c.x+'% '+c.y+'%';}
 function update(c,merge){if(!api.current())return;api.change('crop',c,merge);paint();}
 paint();
 const controls=node('div');root.append(controls);
 renderFields(controls,[{...range('zoom','缩放倍数',1,3,.05),reset:1}],d.crop,(key,value,merge)=>update({...api.read().crop,zoom:value},merge),api.open);
 const pointers=new Map();let gesture=null;
 function begin(){
  if(!pointers.size||!img.naturalWidth){gesture=null;return;}
  const [a,b]=Array.from(pointers.values());const c=api.read().crop;
  const rect=frame.getBoundingClientRect();const k=Math.max(rect.width/img.naturalWidth,rect.height/img.naturalHeight);
  const x=(b?(a.x+b.x)/2:a.x)-rect.left,y=(b?(a.y+b.y)/2:a.y)-rect.top;
  const iw=img.naturalWidth*k,ih=img.naturalHeight*k;
  gesture={rect,iw,ih,x,y,c,dist:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0,group:Symbol('db-crop')};
 }
 frame.onpointerdown=e=>{if(pointers.size>=2)return;frame.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});begin();};
 frame.onpointermove=e=>{
  if(!gesture||!pointers.has(e.pointerId)||!api.current())return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const [a,b]=Array.from(pointers.values());const g=gesture;
  const px=(b?(a.x+b.x)/2:a.x)-g.rect.left,py=(b?(a.y+b.y)/2:a.y)-g.rect.top;
  const z=b&&g.dist?clamp(g.c.zoom*Math.hypot(a.x-b.x,a.y-b.y)/g.dist,1,3):g.c.zoom;
  const dx=g.iw*z-g.rect.width,dy=g.ih*z-g.rect.height;
  const x=dx>.5?clamp(((g.x+(g.iw*g.c.zoom-g.rect.width)*g.c.x/100)*z/g.c.zoom-px)*100/dx,0,100):50;
  const y=dy>.5?clamp(((g.y+(g.ih*g.c.zoom-g.rect.height)*g.c.y/100)*z/g.c.zoom-py)*100/dy,0,100):50;
  update({x,y,zoom:z},g.group);
 };
 function end(e){if(!pointers.delete(e.pointerId))return;if(pointers.size)begin();else{gesture=null;if(api.current())api.refresh();}}
 frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=end;
 root.append(button('恢复默认构图',()=>api.patch({crop:{x:50,y:50,zoom:1}})));
 pickImage(root,api,false);
 root.append(node('p','hint','单指拖动调整位置，双指缩放或使用滑块。书籍封面会按原版逐渐淡出。'));
}
export function appearancePanel(root,api){
 root.className='db-editor';const d=api.read();
 if(d.format==='movie'){
  root.append(node('div','field-title','电影头图文字'));
  choices(root,[['white','白色'],['black','黑色']],d.movieTextColor,v=>api.patch({movieTextColor:v}));
 }
 root.append(node('div','field-title','主题配色'));
 choices(root,[['default','原版'],['image','自动取色'],['manual','自选主色']],d.colorMode,mode=>{
  if(mode==='image'&&!d.sample?.rgb){api.toast('请先选择作品图片');return;}
  api.patch({colorMode:mode});
 });
 if(d.sample?.colors?.length){
  root.append(node('div','field-title','图片代表色'));
  const row=node('div','db-swatches');
  for(const color of d.sample.colors){const b=button('',()=>api.patch({color,colorMode:'manual'}));b.style.background=color;b.setAttribute('aria-label','选择 '+color);b.setAttribute('aria-pressed',String(d.colorMode==='manual'&&color===d.color));row.append(b);}
  root.append(row);
 }
 const line=node('div','db-color-line');
 const native=node('input');native.type='color';native.value=d.color;native.setAttribute('aria-label','选择主色');
 const hex=node('input');hex.type='text';hex.value=d.color.toUpperCase();hex.maxLength=7;hex.autocapitalize='characters';hex.spellcheck=false;hex.setAttribute('aria-label','主题颜色 HEX');
 native.oninput=()=>{hex.value=native.value.toUpperCase();};
 native.onchange=()=>api.patch({color:native.value,colorMode:'manual'});
 function commit(){let value=hex.value.trim();if(!value.startsWith('#'))value='#'+value;if(!hexRgb(value)){api.toast('请输入六位 HEX 色值');hex.value=d.color.toUpperCase();return;}api.patch({color:value.toLowerCase(),colorMode:'manual'});}
 hex.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit();}};
 const apply=button('应用',commit);line.append(native,hex,apply);root.append(line);
 root.append(node('p','hint','选择主色后，沿用旧版豆瓣算法生成背景、卡片和文字配色。自动取色根据整张图片采样，不随裁剪位置变化。'));
}
