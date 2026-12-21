import {applySquircle,applyCapsule} from '../../studio/core/squircle.js';
const $=id=>document.getElementById(id);
const modes=[['normal','普通圆角'],['squircle','原版超圆角'],['capsule','连续胶囊']];
const presets=[
 ['IG 图片页码',35,26,13,'3/17',10,500,'capsule'],
 ['IG 短页码',32,26,13,'1/2',10,500,'capsule'],
 ['IG 关注按钮',70,32,8,'关注',12,600,'squircle'],
 ['数字角标',24,18,9,'12',10,550,'capsule'],
 ['小型标签',46,20,10,'LIVE',10,600,'capsule'],
 ['搜索框',340,36,18,'搜索',14,400,'capsule'],
 ['灵动岛式胶囊',126,37,18.5,'',12,500,'capsule'],
 ['应用图标',60,60,14,'',12,500,'squircle'],
 ['通知横幅',400,84,25,'Notification',14,500,'squircle'],
 ['翻译卡片',390,180,34,'',14,500,'squircle']
];
const initial=()=>({mode:'capsule',w:35,h:26,r:13,s:70,zoom:4,label:'3/17',size:10,weight:500,alpha:65,fill:'#181818',ink:'#ffffff',preset:0});
let d=initial();
const reference={opacity:50,x:0,y:0,scale:100,show:true,url:''};
const controls=[];
function make(tag,cls='',text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,fn){const n=make('button','',text);n.type='button';n.onclick=fn;return n;}
function segments(host,items,key){
 host.replaceChildren();
 for(const [value,label] of items){const b=button(label,()=>{d[key]=value;render(true);});b.classList.toggle('active',d[key]===value);host.append(b);}
}
function slider(host,label,key,min,max,step,unit='',obj=null){
 const row=make('div','slider');const head=make('div','slider-head');const out=make('output');const input=document.createElement('input');
 input.type='range';input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label',label);
 const change=value=>{
  const state=obj||d;state[key]=Math.round(Math.max(min,Math.min(max,value))*100)/100;
  if(!obj&&['w','h','r'].includes(key))d.preset=-1;
  render(false);
 };
 head.append(make('span','',label),button('−',()=>change(Number((obj||d)[key])-step)),out,button('+',()=>change(Number((obj||d)[key])+step)));
 input.oninput=()=>change(Number(input.value));row.append(head,input);host.append(row);
 controls.push({key,input,out,unit,obj,row});
}
slider($('geometry'),'宽度','w',12,430,1,'px');
slider($('geometry'),'高度','h',8,220,1,'px');
slider($('geometry'),'圆角半径','r',.5,110,.5,'px');
slider($('geometry'),'平滑程度','s',0,100,1,'%');
slider($('typography'),'字号','size',6,32,.5,'px');
slider($('typography'),'字重','weight',100,900,10);
slider($('typography'),'背景不透明度','alpha',0,100,1,'%');
slider($('referenceSliders'),'参考图透明度','opacity',0,100,1,'%',reference);
slider($('referenceSliders'),'水平偏移','x',-215,215,.25,'px',reference);
slider($('referenceSliders'),'垂直偏移','y',-150,150,.25,'px',reference);
slider($('referenceSliders'),'参考图比例','scale',5,300,.5,'%',reference);
function color(hex,alpha){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${alpha/100})`;}
function shape(host,mode,zoom){
 const item=make('div','shape-object');
 Object.assign(item.style,{width:d.w+'px',height:d.h+'px',background:color(d.fill,d.alpha),color:d.ink,fontSize:d.size+'px',fontWeight:String(d.weight),transform:`scale(${zoom})`,borderRadius:mode==='capsule'?'999px':d.r+'px'});
 item.append(make('span','',d.label));host.replaceChildren(item);
 if(mode==='squircle')applySquircle(item,d.r,d.s/100);
 if(mode==='capsule')applyCapsule(item,d.s/100);
 return item;
}
function updateReference(){
 const img=$('reference');img.hidden=!reference.url||!reference.show;
 if(img.hidden)return;
 img.style.width=(img.naturalWidth||1)/3*d.zoom*reference.scale/100+'px';
 img.style.opacity=reference.opacity/100;
 img.style.transform=`translate(-50%,-50%) translate(${reference.x*d.zoom}px,${reference.y*d.zoom}px)`;
}
function render(center=false){
 segments($('modes'),modes,'mode');segments($('zoom'),[[1,'1×'],[2,'2×'],[4,'4×'],[8,'8×']],'zoom');
 $('modeName').textContent=modes.find(m=>m[0]===d.mode)[1];
 $('dimensions').textContent=`${d.w} × ${d.h} px`;
 for(const c of controls){const value=(c.obj||d)[c.key];c.input.value=value;c.out.textContent=value+c.unit;c.row.hidden=!c.obj&&((c.key==='r'&&d.mode==='capsule')||(c.key==='s'&&d.mode==='normal'));}
 $('label').value=d.label;$('fill').value=d.fill;$('ink').value=d.ink;
 const stage=$('stage'),scene=$('scene');
 scene.style.width=Math.max(stage.clientWidth,d.w*d.zoom+48)+'px';
 scene.style.height=Math.max(stage.clientHeight,d.h*d.zoom+48)+'px';
 const item=shape($('shapeHost'),d.mode,d.zoom);
 const budget=Math.min(d.w,d.h)/2;
 const effectiveR=Math.max(.1,Math.min(d.r,budget));
 const oldS=Math.max(0,Math.min(d.s/100,1,budget/effectiveR-1));
 const capsuleS=Math.min(d.s/100,Math.abs(d.w-d.h)/budget/.7);
 const maskReady=!!(item.style.maskImage||item.style.webkitMaskImage);
 $('algorithmInfo').textContent=d.mode==='normal'?'浏览器标准圆弧。半径达到短边的一半时形成普通胶囊。':d.mode==='squircle'?'现有公共算法：四角独立计算，平滑度受短边剩余空间限制。':'新算法：独立计算端部曲线，利用长边剩余空间衔接圆弧。短边决定端部高度。';
 $('actual').textContent=d.mode==='squircle'?`实际半径 ${effectiveR.toFixed(1)}px · 实际平滑度 ${(oldS*100).toFixed(1)}%${maskReady?'':' · 当前设备未应用遮罩'}`:d.mode==='capsule'?`端部半径 ${budget.toFixed(1)}px · 有效平滑度 ${(capsuleS*100).toFixed(1)}%${maskReady?'':' · 当前设备使用普通胶囊回退'}`:`实际半径 ${Math.min(budget,d.r).toFixed(1)}px`;
 const list=$('compareList');list.replaceChildren();
 for(const [mode,label] of modes){
  const card=button('',()=>{d.mode=mode;render(true);});card.className='compare-item'+(d.mode===mode?' active':'');
  const box=make('div','compare-box');card.append(box,make('span','compare-name',label));list.append(card);
  const z=Math.min(2,Math.max(1,list.clientWidth/3-12)/d.w,62/d.h);shape(box,mode,z);
 }
 $('presets').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',d.preset===i));
 const report={algorithm:d.mode,width:d.w,height:d.h,smoothing:d.mode==='normal'?null:d.s/100,radius:d.mode==='capsule'?budget:d.r,fontSize:d.size,fontWeight:d.weight,background:d.fill,opacity:d.alpha/100,textColor:d.ink,text:d.label};
 $('summary').textContent=JSON.stringify(report,null,2);
 updateReference();
 if(center){stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;}
}
function preset(i){
 const [,w,h,r,label,size,weight,mode]=presets[i];
 Object.assign(d,{w,h,r,label,size,weight,mode,preset:i,s:mode==='squircle'?90:70,zoom:w>150?1:w>70?2:4});
 render(true);
}
presets.forEach(([name,w,h],i)=>{const b=button(name,()=>preset(i));b.append(make('small','',`${w} × ${h}px`));$('presets').append(b);});
$('label').addEventListener('input',e=>{if(!e.isComposing){d.label=e.target.value;render();}});
$('label').addEventListener('compositionend',e=>{d.label=e.target.value;render();});
$('fill').oninput=e=>{d.fill=e.target.value;render();};
$('ink').oninput=e=>{d.ink=e.target.value;render();};
$('theme').onclick=()=>{const dark=$('stage').classList.toggle('dark');$('theme').textContent=dark?'切换浅色背景':'切换深色背景';};
$('grid').onclick=()=>$('stage').classList.toggle('grid');
$('reset').onclick=()=>{d=initial();render(true);};
$('upload').onclick=()=>{$('picker').value='';$('picker').click();};
$('picker').onchange=()=>{
 const file=$('picker').files?.[0];if(!file)return;
 if(reference.url)URL.revokeObjectURL(reference.url);
 reference.url=URL.createObjectURL(file);
 const img=$('reference');
 img.onload=()=>{reference.show=true;$('showReference').checked=true;$('referenceControls').hidden=false;updateReference();$('status').textContent='参考图已在手机本地载入。';};
 img.onerror=()=>{$('status').textContent='图片读取失败，请更换图片。';};
 img.src=reference.url;
};
$('showReference').onchange=e=>{reference.show=e.target.checked;updateReference();};
$('resetReference').onclick=()=>{Object.assign(reference,{x:0,y:0,opacity:50,scale:100});render(true);};
$('removeReference').onclick=()=>{if(reference.url)URL.revokeObjectURL(reference.url);reference.url='';$('reference').removeAttribute('src');$('reference').hidden=true;$('referenceControls').hidden=true;};
$('copy').onclick=async()=>{
 const text=$('summary').textContent;
 try{await navigator.clipboard.writeText(text);$('status').textContent='参数已复制，可以发给老公啦。';}
 catch{const range=document.createRange();range.selectNodeContents($('summary'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);$('status').textContent='已选中参数，请长按复制。';}
};
window.addEventListener('resize',()=>render(true));
render(true);
