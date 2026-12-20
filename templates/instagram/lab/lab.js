import {createInstagramData} from '../model.js';
import {render,prepareInstagram} from '../preview.js';
const $=id=>document.getElementById(id);
const paper=$('paper'),canvas=$('canvas'),space=$('space'),work=$('work');
const drawer=$('drawer'),panelBody=$('panelBody'),picker=$('picker'),ref=$('reference');
const d=createInstagramData();
const compare={visible:true,opacity:50,x:0,y:0,scale:100,zoom:1};
const urls=new Set();
let activePanel='',pickCallback=null,swipe=null,ignoreClickUntil=0;
function status(text){$('status').textContent=text;}
function layout(){
 const scale=Math.min(1,work.clientWidth/430)*compare.zoom;
 canvas.style.transform=`scale(${scale})`;
 space.style.width=430*scale+'px';
 space.style.height=Math.ceil(paper.offsetHeight*scale)+'px';
}
function draw(){
 const scroll=paper.querySelector('.ig-stories')?.scrollLeft||0;
 render(paper,d);
 const bar=paper.querySelector('.ig-stories');if(bar)bar.scrollLeft=scroll;
 $('theme').textContent=d.dark?'浅色':'深色';
 layout();requestAnimationFrame(layout);
}
function updateRef(){
 ref.hidden=!ref.hasAttribute('src')||!compare.visible;
 ref.style.opacity=String(compare.opacity/100);
 ref.style.transform=`translate(${compare.x}px,${compare.y}px) scale(${compare.scale/100})`;
 layout();
}
function release(src){if(urls.has(src)){URL.revokeObjectURL(src);urls.delete(src);}}
function objectURL(file){const url=URL.createObjectURL(file);urls.add(url);return url;}
function choose(multiple,callback){pickCallback=callback;picker.multiple=multiple;picker.value='';picker.click();}
picker.addEventListener('change',async()=>{
 const files=Array.from(picker.files||[]).filter(f=>f.type.startsWith('image/'));
 const callback=pickCallback;pickCallback=null;
 if(!files.length||!callback)return;
 const valid=[];
 for(const file of files.slice(0,12)){
  const src=objectURL(file);
  try{const img=new Image();img.src=src;await img.decode();valid.push(src);}catch{release(src);}
 }
 if(!valid.length){status('图片读取失败，请换一张 JPG 或 PNG。');return;}
 callback(valid);draw();status('图片已在本机载入，刷新页面后重置。');
});
function chooseAvatar(){choose(false,([src])=>{release(d.avatar);d.avatar=src;});}
function chooseStory(index){choose(false,([src])=>{release(d.stories[index].src);d.stories=d.stories.map((s,i)=>i===index?{...s,src}:s);});}
function chooseMedia(){choose(true,sources=>{d.images.forEach(release);d.images=sources;d.imageIndex=0;});}
function chooseReference(){choose(false,([src])=>{release(ref.getAttribute('src'));ref.src=src;compare.visible=true;updateRef();if(activePanel==='compare')openPanel('compare');});}
function jump(index){if(!d.images.length)return;d.imageIndex=Math.max(0,Math.min(index,d.images.length-1));draw();}
function node(tag,cls,text){const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function section(text){panelBody.append(node('p','vl-section',text));}
function hint(text){panelBody.append(node('p','vl-hint',text));}
function command(text,fn){const b=node('button','vl-button',text);b.type='button';b.onclick=fn;panelBody.append(b);}
function row(label){const r=node('label','vl-row');r.append(node('span','',label));panelBody.append(r);return r;}
function textField(label,value,fn,area=false){
 const r=area?node('label','vl-area',label):row(label);const input=document.createElement(area?'textarea':'input');input.value=value;
 input.addEventListener('input',e=>{if(!e.isComposing)fn(input.value);});input.addEventListener('compositionend',()=>fn(input.value));r.append(input);if(area)panelBody.append(r);
}
function toggle(label,key,obj=d,fn=draw){const r=row(label),input=document.createElement('input');input.type='checkbox';input.checked=!!obj[key];input.onchange=()=>{obj[key]=input.checked;fn();};r.append(input);}
function select(label,key,options,obj=d,fn=draw){
 const r=row(label),s=document.createElement('select');options.forEach(([v,t])=>{const o=node('option','',t);o.value=String(v);s.append(o);});s.value=String(obj[key]);s.onchange=()=>{obj[key]=s.value;fn();};r.append(s);
}
function range(label,key,min,max,step,obj=d,fn=draw){
 const r=row(label),input=document.createElement('input'),out=document.createElement('output');input.type='range';input.min=min;input.max=max;input.step=step;input.value=obj[key];out.textContent=obj[key];
 input.oninput=()=>{obj[key]=Number(input.value);out.textContent=input.value;fn();};r.append(input,out);
}
function segments(items,value,fn){
 const group=node('div','vl-segments');items.forEach(([v,t])=>{const b=node('button',v===value?'chosen':'',t);b.onclick=()=>{group.querySelectorAll('button').forEach(x=>x.classList.remove('chosen'));b.classList.add('chosen');fn(v);};group.append(b);});panelBody.append(group);
}
function contentPanel(){
 section('账号与正文');
 command('更换帖子头像',chooseAvatar);
 textField('用户名',d.username,v=>{d.username=v;draw();});
 textField('副标题',d.subtitle,v=>{d.subtitle=v;draw();});
 textField('帖子正文',d.caption,v=>{d.caption=v;d.translated=false;draw();},true);
 textField('翻译正文',d.translation,v=>{d.translation=v;draw();},true);
 textField('发布时间',d.time,v=>{d.time=v;draw();});
 section('快拍');
 d.stories.forEach((s,i)=>{textField('快拍 '+(i+1),s.name,v=>{d.stories[i]={...d.stories[i],name:v};draw();});});
 hint('直接点击预览中的快拍头像，可从手机相册选择图片。');
 section('互动数据');
 ['点赞','评论','转发','分享'].forEach((name,i)=>{
  textField(name,d.metrics[i],v=>{d.metrics[i]=v;draw();});
  const r=row('显示'+name+'数字');const b=document.createElement('input');b.type='checkbox';b.checked=d.metricVisible[i];b.onchange=()=>{d.metricVisible[i]=b.checked;draw();};r.append(b);
 });
}
function visualPanel(){
 section('01　快拍彩虹圈');
 segments([['original','兔兔原版'],['silk','环形渐变'],['diagonal','斜向渐变']],d.gradient,v=>{d.gradient=v;draw();});
 hint('三种方案均保留原版外径 83px、彩虹圈 2.9px、内侧间隔 3px。');
 section('02　关注按钮 · Squircle');
 range('圆角半径','radius',4,14,.25);
 range('曲率平滑度','smoothing',0,1,.05);
 hint('复用 Bunny Doll 公共连续圆角算法。默认半径 8px，平滑度 0.9。');
 section('03　转发图标');
 segments([['classic','经典'],['slim','纤细'],['round','圆润']],d.repostStyle,v=>{d.repostStyle=v;draw();});
 hint('三个版本均为重新绘制的中心旋转对称 SVG。');
 section('04　Instagram 原版字标');
 command(d.logoPath?'重新读取原版字标':'从原版 HTML / TXT 读取字标',()=>{$('sourcePicker').value='';$('sourcePicker').click();});
 hint(d.logoPath?'已读取原始 SVG 路径。':'选择之前的 Instagram 原版代码文件即可。只提取字标路径，不运行其中的脚本。');
 command('恢复本轮精修参数',()=>{Object.assign(d,{gradient:'silk',radius:8,smoothing:.9,repostStyle:'classic'});draw();openPanel('visual');});
}
function layoutPanel(){
 section('帖子图片');command('选择图片 · 支持多选',chooseMedia);
 select('构图比例','ratio',[['original','原图比例'],['1:1','1 : 1'],['4:3','4 : 3'],['3:4','3 : 4'],['4:5','4 : 5'],['16:9','16 : 9']]);
 toggle('显示图片计数器','showCounter');toggle('显示静音图标','showMute');
 section('页面组成');toggle('顶部导航','showNavigation');toggle('快拍栏','showStories');toggle('爱心通知红点','notification');
 toggle('显示翻译入口','showTranslation');toggle('完整展开正文','expanded');
 section('互动状态');toggle('已关注','followed');toggle('已点赞','liked');toggle('已收藏','saved');toggle('深色模式','dark');
}
function comparePanel(){
 section('参考截图');command('从相册载入真实截图',chooseReference);
 toggle('显示参考图','visible',compare,updateRef);
 range('透明度','opacity',0,100,1,compare,updateRef);
 range('上下偏移','y',-600,600,.5,compare,updateRef);
 range('左右偏移','x',-215,215,.5,compare,updateRef);
 range('参考图缩放','scale',50,180,.1,compare,updateRef);
 section('局部检查');
 segments([[1,'1×'],[2,'2×'],[4,'4×'],[8,'8×']],compare.zoom,v=>{compare.zoom=v;layout();});
 hint('偏移以 430px 画布的逻辑像素计算。放大后可以滑动查看局部。');
 command('重置对照参数',()=>{Object.assign(compare,{opacity:50,x:0,y:0,scale:100,zoom:1,visible:true});updateRef();openPanel('compare');});
 command('移除参考截图',()=>{release(ref.getAttribute('src'));ref.removeAttribute('src');compare.zoom=1;updateRef();openPanel('compare');});
}
function openPanel(key){
 const panels={content:['测试内容',contentPanel],visual:['视觉精修',visualPanel],layout:['构图与状态',layoutPanel],compare:['参考图对照',comparePanel]};
 if(!panels[key])return;
 activePanel=key;$('panelTitle').textContent=panels[key][0];panelBody.replaceChildren();panels[key][1]();drawer.hidden=false;document.body.classList.add('drawer-open');panelBody.scrollTop=0;
}
function closePanel(){drawer.hidden=true;activePanel='';document.body.classList.remove('drawer-open');}
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
$('closePanel').onclick=closePanel;
$('theme').onclick=()=>{d.dark=!d.dark;draw();};
$('clean').onclick=()=>{closePanel();document.body.classList.add('clean');$('exitClean').hidden=false;window.scrollTo(0,0);layout();};
$('exitClean').onclick=()=>{document.body.classList.remove('clean');$('exitClean').hidden=true;layout();};
$('sourcePicker').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{
  if(file.size>5000000)throw new Error();
  const text=await file.text();
  const match=text.match(/<svg\b[^>]*class\s*=\s*["']ig-logo["'][^>]*>([\s\S]*?)<\/svg>/i);
  const paths=match?Array.from(match[1].matchAll(/<path\b[^>]*\sd\s*=\s*["']([^"']+)["']/gi),m=>m[1]):[];
  const path=paths.filter(p=>p.length>500&&p.length<100000&&/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE.,+\s-]+$/.test(p)).sort((a,b)=>b.length-a.length)[0];
  if(!path)throw new Error();
  d.logoPath=path;draw();status('已载入兔兔原版 Instagram 字标。');if(activePanel==='visual')openPanel('visual');
 }catch{status('没有找到原版字标，请选择包含 ig-logo 的原始 HTML 或 TXT。');}
});
paper.addEventListener('click',e=>{
 const t=e.target.closest('[data-edit]');if(!t)return;
 const key=t.dataset.edit;
 if(key==='media'&&performance.now()<ignoreClickUntil)return;
 if(key==='avatar')chooseAvatar();
 else if(key==='story')chooseStory(Number(t.dataset.index));
 else if(key==='media')chooseMedia();
 else if(key==='slide')jump(Number(t.dataset.index));
 else if(key==='follow'){d.followed=!d.followed;draw();}
 else if(key==='like'){d.liked=!d.liked;draw();}
 else if(key==='bookmark'){d.saved=!d.saved;draw();}
 else if(key==='expand'){d.expanded=!d.expanded;draw();}
 else if(key==='translate'){d.translated=!d.translated;draw();}
 else if(key==='repost')openPanel('visual');
 else openPanel('content');
});
paper.addEventListener('pointerdown',e=>{
 const target=e.target.closest('.ig-post-image');if(!target||d.images.length<2||!e.isPrimary)return;
 swipe={id:e.pointerId,x:e.clientX,y:e.clientY,target};
 try{target.setPointerCapture(e.pointerId);}catch{}
});
paper.addEventListener('pointerup',e=>{
 if(!swipe||e.pointerId!==swipe.id)return;
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
 if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)*1.2){ignoreClickUntil=performance.now()+400;jump(d.imageIndex+(dx<0?1:-1));}
});
paper.addEventListener('pointercancel',()=>{swipe=null;});
window.addEventListener('resize',layout);
if('ResizeObserver' in window)new ResizeObserver(layout).observe(paper);
if(document.fonts)document.fonts.ready.then(()=>{prepareInstagram(paper,d);layout();});
paper.addEventListener('load',layout,true);
draw();
status('经典版推荐页 · 本轮测试内容不会写入工作室草稿。');
