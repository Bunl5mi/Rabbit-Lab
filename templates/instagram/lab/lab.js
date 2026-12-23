import {createInstagramData} from '../model.js';
import {sampleAvatar,samplePost,sampleStories,isSampleImage} from '../assets.js';
import {render,prepareInstagram} from '../preview.js';
import {createProfilePanels} from './profile-panel.js';
const $=id=>document.getElementById(id);
const paper=$('paper'),canvas=$('canvas'),space=$('space'),work=$('work');
const drawer=$('drawer'),panelBody=$('panelBody'),picker=$('picker'),ref=$('reference');
const d=createInstagramData();
const compare={visible:true,opacity:50,x:0,y:0,scale:100,zoom:1};
const urls=new Set();
let activePanel='',pickCallback=null,swipe=null,ignoreClickUntil=0;
const pageScroll={feed:0,profile:0};
const profileUI=createProfilePanels({p:d.profile,draw,choose,release,section,hint,command,textField,toggle,select,range,segments,openPanel,closePanel,status,body:panelBody,current:()=>activePanel});
function switchPage(page){
 if(page!=='profile'&&page!=='feed')return;
 if(d.page===page)return;
 const oldBar=paper.querySelector(d.page==='profile'?'.igp-highlights':'.ig-stories');
 if(oldBar)pageScroll[d.page]=oldBar.scrollLeft;
 closePanel();swipe=null;ignoreClickUntil=0;d.page=page;
 document.querySelectorAll('[data-page]').forEach(b=>{const active=b.dataset.page===page;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 $('pageHint').textContent=page==='profile'?'点击头像、简介、精选或照片编辑 · 点击关注切换状态':'点击头像、快拍和图片即可更换 · 左右滑动切换图片';
 status(page==='profile'?'个人主页 · 经典视觉首轮校准':'Instagram 推荐页 · 可在精修面板切换经典版与新版。');
 draw();work.scrollLeft=0;window.scrollTo(0,0);
}
$('pageSwitch').querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>switchPage(b.dataset.page));
function status(text){$('status').textContent=text;}
function layout(){
 const scale=Math.min(1,work.clientWidth/430)*compare.zoom;
 canvas.style.transform=`scale(${scale})`;
 space.style.width=430*scale+'px';
 space.style.height=Math.ceil(paper.offsetHeight*scale)+'px';
}
function draw(){
 swipe=null;
 const selector=d.page==='profile'?'.igp-highlights':'.ig-stories';
 const oldBar=paper.querySelector(selector);
 if(oldBar)pageScroll[d.page]=oldBar.scrollLeft;
 render(paper,d);
 const bar=paper.querySelector(selector);if(bar)bar.scrollLeft=pageScroll[d.page]||0;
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
function jump(index){
 if(!d.images.length)return;
 d.imageIndex=Math.max(0,Math.min(index,d.images.length-1));
 const slider=paper.querySelector('.ig-post-slider');
 if(!slider){draw();return;}
 slider.style.transition='transform .32s cubic-bezier(.4,0,.2,1)';
 slider.style.transform=`translateX(-${d.imageIndex*100}%)`;
 paper.querySelectorAll('.ig-post-dot').forEach((dot,i)=>dot.classList.toggle('active',i===d.imageIndex));
 const counter=paper.querySelector('.ig-post-counter');
 if(counter){
  counter.textContent=`${d.imageIndex+1}/${d.images.length}`;
  prepareInstagram(paper,d);
 }
}
function clearSamples(){
 if(isSampleImage(d.avatar))d.avatar='';
 d.stories=d.stories.map(s=>isSampleImage(s.src)?{...s,src:''}:s);
 d.images=d.images.filter(src=>!isSampleImage(src));
 if(!d.images.length)d.images=[''];
 d.imageIndex=Math.min(d.imageIndex,d.images.length-1);
 draw();status('示例图片已清除，自己上传的图片已保留。');
}
function restoreSamples(){
 if(!d.avatar)d.avatar=sampleAvatar;
 d.stories=d.stories.map((s,i)=>!s.src&&sampleStories[i]?{...s,src:sampleStories[i].src}:s);
 if(!d.images.some(Boolean)){d.images=[samplePost];d.imageIndex=0;}
 draw();status('已补回空缺的示例图片，不覆盖自己上传的图片。');
}
function removeCurrentMedia(){
 const index=d.imageIndex;
 const src=d.images[index];
 if(!src)return;
 release(src);
 d.images=d.images.filter((_,i)=>i!==index);
 if(!d.images.length)d.images=[''];
 d.imageIndex=Math.min(index,d.images.length-1);
 draw();status('已移除当前测试图片。');
}
function pop(selector){const n=paper.querySelector(selector);if(!n)return;n.classList.add('ig-pop');n.addEventListener('animationend',()=>n.classList.remove('ig-pop'),{once:true});}
function node(tag,cls,text){const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function section(text){panelBody.append(node('p','vl-section',text));}
function hint(text){panelBody.append(node('p','vl-hint',text));}
function command(text,fn){const b=node('button','vl-button',text);b.type='button';b.onclick=fn;panelBody.append(b);}
function row(label){const r=node('label','vl-row');r.append(node('span','',label));panelBody.append(r);return r;}
function textField(label,value,fn,area=false){
 const r=area?node('label','vl-area',label):row(label);const input=document.createElement(area?'textarea':'input');input.value=value;
 input.addEventListener('input',e=>{if(!e.isComposing)fn(input.value);});input.addEventListener('compositionend',()=>fn(input.value));r.append(input);if(area)panelBody.append(r);return r;
}
function toggle(label,key,obj=d,fn=draw){const r=row(label),input=document.createElement('input');input.type='checkbox';input.checked=!!obj[key];input.onchange=()=>{obj[key]=input.checked;fn();};r.append(input);}
function select(label,key,options,obj=d,fn=draw){
 const r=row(label),s=document.createElement('select');options.forEach(([v,t])=>{const o=node('option','',t);o.value=String(v);s.append(o);});s.value=String(obj[key]);s.onchange=()=>{obj[key]=s.value;fn();};r.append(s);s.dataset.setting=key;return s;
}
function range(label,key,min,max,step,obj=d,fn=draw){
 const r=row(label),input=document.createElement('input'),out=document.createElement('output');input.type='range';input.min=min;input.max=max;input.step=step;input.value=obj[key];out.textContent=obj[key];
 input.oninput=()=>{obj[key]=Number(input.value);out.textContent=input.value;fn();};r.append(input,out);
}
function segments(items,value,fn){
 const group=node('div','vl-segments');items.forEach(([v,t])=>{const b=node('button',v===value?'chosen':'',t);b.onclick=()=>{group.querySelectorAll('button').forEach(x=>x.classList.remove('chosen'));b.classList.add('chosen');fn(v);};group.append(b);});panelBody.append(group);
}
function contentPanel(){
 section('示例素材');
 command('清除全部原版示例图片',clearSamples);
 command('恢复缺失的原版示例图片',restoreSamples);
 hint('只清除原版示例，不影响你自己上传的图片。刷新实验室会恢复默认示例。');
 section('账号与正文');
 command('更换帖子头像',chooseAvatar);
 command('清除帖子头像',()=>{release(d.avatar);d.avatar='';draw();});
 textField('用户名',d.username,v=>{d.username=v;draw();});
 section('账号副标题');
 segments([['hidden','隐藏'],['text','普通文字'],['music','音乐']],d.subtitleMode,v=>{d.subtitleMode=v;syncSubtitle();draw();});
 const subtitleRow=textField('副标题',d.subtitle,v=>{d.subtitle=v;draw();});
 const artistRow=textField('音乐人',d.musicArtist,v=>{d.musicArtist=v;draw();});
 const titleRow=textField('歌曲名称',d.musicTitle,v=>{d.musicTitle=v;draw();});
 function syncSubtitle(){
  subtitleRow.hidden=d.subtitleMode!=='text';
  artistRow.hidden=d.subtitleMode!=='music';
  titleRow.hidden=d.subtitleMode!=='music';
 }
 syncSubtitle();
 section('帖子正文');
 textField('正文',d.caption,v=>{d.caption=v;draw();},true);
 textField('发布时间',d.time,v=>{d.time=v;draw();});
 section('快拍');
 d.stories.forEach((s,i)=>{
  textField('快拍 '+(i+1),s.name,v=>{d.stories[i]={...d.stories[i],name:v};draw();});
  command('清除第 '+(i+1)+' 张快拍图片',()=>{release(d.stories[i].src);d.stories=d.stories.map((story,k)=>k===i?{...story,src:''}:story);draw();});
 });
 hint('直接点击预览中的快拍头像，可从手机相册选择图片。');
 section('互动数据');
 ['点赞','评论','转发','分享'].forEach((name,i)=>{
  textField(name,d.metrics[i],v=>{d.metrics[i]=v;draw();});
  const r=row('显示'+name+'数字');const b=document.createElement('input');b.type='checkbox';b.checked=d.metricVisible[i];b.onchange=()=>{d.metricVisible[i]=b.checked;draw();};r.append(b);
 });
}
function visualPanel(){
 section('界面版本');
 segments([['classic','经典版'],['modern','新版']],d.edition||'classic',v=>{d.edition=v;draw();});
 section('01　快拍彩虹圈');
 segments([['original','兔兔原版'],['silk','环形渐变'],['diagonal','斜向渐变']],d.gradient,v=>{d.gradient=v;draw();});
 hint('当前外径 90px、彩虹圈 2.9px、内侧间隔 3px。');
 section('02　关注按钮 · Squircle');
 range('圆角半径','radius',4,14,.25);
 range('曲率平滑度','smoothing',0,1,.05);
 hint('复用 Bunny Doll 公共连续圆角算法。默认半径 8px，平滑度 0.9。');
 section('03　转发图标');
 segments([['classic','经典'],['slim','纤细'],['round','圆润']],d.repostStyle,v=>{d.repostStyle=v;draw();});
 hint('三个版本均为重新绘制的中心旋转对称 SVG。');
 section('04　Instagram 原版字标');
 hint('经典版与新版均使用独立内置的原始 SVG 字标，自动适配深浅色。');
 command('恢复本轮精修参数',()=>{Object.assign(d,{gradient:'silk',radius:8,smoothing:.9,repostStyle:'classic'});draw();openPanel('visual');});
}
function layoutPanel(){
 section('帖子图片');command('选择图片 · 支持多选',chooseMedia);
 command('移除当前图片',removeCurrentMedia);
 command('补回原版示例图片',restoreSamples);
 select('构图比例','ratio',[['original','原图比例'],['1:1','1 : 1'],['4:3','4 : 3'],['3:4','3 : 4'],['4:5','4 : 5'],['16:9','16 : 9']]);
 toggle('显示图片计数器','showCounter');
 section('声音图标');
 select('声音状态','soundMode',[['hidden','隐藏'],['muted','静音'],['sound','有声']]);
 hint('仅展示声音图标。点击图片右下角可切换静音与有声。');
 section('页面组成');toggle('顶部导航','showNavigation');toggle('快拍栏','showStories');toggle('爱心通知红点','notification');
 select('翻译提示','translationPrompt',[['hidden','隐藏'],['translate','查看翻译'],['original','查看原文']]);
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
 const panels=d.page==='profile'?{...profileUI.panels,compare:['参考图对照',comparePanel]}:{content:['测试内容',contentPanel],visual:['视觉精修',visualPanel],layout:['构图与状态',layoutPanel],compare:['参考图对照',comparePanel]};
 if(!panels[key])return;
 activePanel=key;$('panelTitle').textContent=panels[key][0];panelBody.replaceChildren();panels[key][1]();drawer.hidden=false;document.body.classList.add('drawer-open');panelBody.scrollTop=0;
}
function closePanel(){drawer.hidden=true;activePanel='';document.body.classList.remove('drawer-open');}
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
$('closePanel').onclick=closePanel;
$('theme').onclick=()=>{d.dark=!d.dark;draw();};
$('clean').onclick=()=>{closePanel();document.body.classList.add('clean');$('exitClean').hidden=false;window.scrollTo(0,0);layout();};
$('exitClean').onclick=()=>{document.body.classList.remove('clean');$('exitClean').hidden=true;layout();};
paper.addEventListener('click',e=>{
 const t=e.target.closest('[data-edit]');if(!t)return;
 const key=t.dataset.edit;
 if(d.page==='profile'){
  profileUI.click(key,Number(t.dataset.index));return;
 }
 if(key==='media'&&performance.now()<ignoreClickUntil){e.preventDefault();e.stopPropagation();return;}
 if(key==='avatar')chooseAvatar();
 else if(key==='story')chooseStory(Number(t.dataset.index));
 else if(key==='media')chooseMedia();
 else if(key==='slide')jump(Number(t.dataset.index));
 else if(key==='follow'){d.followed=!d.followed;draw();}
 else if(key==='like'){d.liked=!d.liked;draw();if(d.liked)pop('.ig-action-like');}
 else if(key==='bookmark'){d.saved=!d.saved;draw();if(d.saved)pop('.ig-action-save');}
 else if(key==='translate'){
  d.translationPrompt=d.translationPrompt==='original'?'translate':'original';
  const field=panelBody.querySelector('[data-setting="translationPrompt"]');
  if(field)field.value=d.translationPrompt;
  draw();
 }
 else if(key==='sound'){
  d.soundMode=d.soundMode==='muted'?'sound':'muted';
  const field=panelBody.querySelector('[data-setting="soundMode"]');
  if(field)field.value=d.soundMode;
  draw();
 }
 else if(key==='repost')openPanel('visual');
 else openPanel('content');
});
paper.addEventListener('pointerdown',e=>{
 const target=e.target.closest('.ig-post-image');
 if(!target||d.images.length<=1||swipe||!e.isPrimary)return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const slider=target.querySelector('.ig-post-slider');
 if(!slider)return;
 const width=target.getBoundingClientRect().width;
 const scale=target.offsetWidth?width/target.offsetWidth:1;
 swipe={id:e.pointerId,target,slider,startX:e.clientX,startY:e.clientY,dx:0,axis:null,scale:scale||1,width,startTime:performance.now(),index:d.imageIndex};
});
function finishSwipe(allow){
 if(!swipe)return;
 const state=swipe;
 swipe=null;
 if(state.axis!=='x')return;
 ignoreClickUntil=performance.now()+400;
 let next=state.index;
 const distance=Math.abs(state.dx);
 const elapsed=Math.max(1,performance.now()-state.startTime);
 const speed=distance/elapsed;
 const threshold=Math.max(28,Math.min(48,state.width*.11));
 const quickSwipe=distance>=18&&speed>=.32;
 if(allow&&(distance>=threshold||quickSwipe))next+=state.dx<0?1:-1;
 if(state.slider.isConnected)jump(next);
}
window.addEventListener('pointermove',e=>{
 if(!swipe||e.pointerId!==swipe.id)return;
 const dx=e.clientX-swipe.startX;
 const dy=e.clientY-swipe.startY;
 const ax=Math.abs(dx),ay=Math.abs(dy);
 if(!swipe.axis){
  if(Math.max(ax,ay)<7)return;
  if(ay>ax*1.15){swipe=null;return;}
  if(ax<=ay*1.15)return;
  swipe.axis='x';
  swipe.slider.style.transition='none';
 }
 if(e.cancelable)e.preventDefault();
 swipe.dx=dx;
 let drag=dx/swipe.scale;
 if((swipe.index===0&&dx>0)||(swipe.index===d.images.length-1&&dx<0))drag*=.25;
 const position=-swipe.index*swipe.slider.offsetWidth+drag;
 swipe.slider.style.transform=`translate3d(${position}px,0,0)`;
},{passive:false});
window.addEventListener('pointerup',e=>{
 if(!swipe||e.pointerId!==swipe.id)return;
 if(swipe.axis==='x')swipe.dx=e.clientX-swipe.startX;
 finishSwipe(true);
});
window.addEventListener('pointercancel',e=>{
 if(!swipe||e.pointerId!==swipe.id)return;
 finishSwipe(false);
});
window.addEventListener('blur',()=>finishSwipe(false));
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishSwipe(false);});
window.addEventListener('resize',layout);
if('ResizeObserver' in window)new ResizeObserver(layout).observe(paper);
if(document.fonts)document.fonts.ready.then(()=>{prepareInstagram(paper,d);layout();});
paper.addEventListener('load',layout,true);
draw();
status('Instagram 推荐页 · 可在精修面板切换经典版与新版。');
if(new URLSearchParams(location.search).get('page')==='profile')switchPage('profile');
