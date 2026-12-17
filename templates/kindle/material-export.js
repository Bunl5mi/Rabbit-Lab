const previews=new WeakMap();
const noiseImages=new Map();
function check(signal){if(signal?.aborted)throw new Error('已取消');}
function limit(task,ms,message){
 let timer;
 return Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}
function load(src){
 const image=new Image();
 return limit(new Promise((resolve,reject)=>{
  image.onload=()=>resolve(image);
  image.onerror=()=>reject(new Error('Kindle 材质图片加载失败'));
  image.src=src;
 }),15000,'Kindle 材质图片加载超时');
}
function noise(scale){
 if(noiseImages.has(scale))return noiseImages.get(scale);
 const side=180*scale;
 const xml=`<svg xmlns='http://www.w3.org/2000/svg' width='${side}' height='${side}' viewBox='0 0 180 180'><filter id='paper'><feTurbulence type='fractalNoise' baseFrequency='.78' numOctaves='3' seed='19' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='180' height='180' filter='url(#paper)'/></svg>`;
 const task=load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)).catch(error=>{noiseImages.delete(scale);throw error;});
 noiseImages.set(scale,task);return task;
}
function bounds(screen){
 const style=getComputedStyle(screen);
 const width=parseFloat(style.width)||screen.clientWidth;
 const height=parseFloat(style.height)||screen.clientHeight;
 if(!(width>0&&height>0))throw new Error('Kindle 屏幕尺寸尚未就绪');
 return {width,height};
}
function signature(data,device,w,h){
 return JSON.stringify([w,h,device,data.paper,data.texture,data.opacity,data.blend,data.screenGrain,data.texture==='custom'?data.customTexture:'']);
}
function rounded(ctx,x,y,w,h,r){
 r=Math.max(0,Math.min(r,w/2,h/2));
 ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arcTo(x+w,y,x+w,y+r,r);
 ctx.lineTo(x+w,y+h-r);ctx.arcTo(x+w,y+h,x+w-r,y+h,r);
 ctx.lineTo(x+r,y+h);ctx.arcTo(x,y+h,x,y+h-r,r);
 ctx.lineTo(x,y+r);ctx.arcTo(x,y,x+r,y,r);ctx.closePath();
}
function base(ctx,w,h,color){
 ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
 const a=105*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a);
 const len=Math.abs(w*dx)+Math.abs(h*dy);
 const line=ctx.createLinearGradient(w/2-dx*len/2,h/2-dy*len/2,w/2+dx*len/2,h/2+dy*len/2);
 line.addColorStop(0,'rgba(255,255,250,.025)');line.addColorStop(.48,'rgba(255,255,250,0)');line.addColorStop(1,'rgba(38,40,33,.018)');
 ctx.fillStyle=line;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(w*.38,h*.28);ctx.scale(w*.62*Math.SQRT2,h*.72*Math.SQRT2);
 const glow=ctx.createRadialGradient(0,0,0,0,0,1);
 glow.addColorStop(0,'rgba(255,255,248,.065)');glow.addColorStop(.45,'rgba(255,255,248,.02)');glow.addColorStop(.78,'rgba(255,255,248,0)');
 ctx.fillStyle=glow;ctx.fillRect(-2,-2,4,4);ctx.restore();
}
function inset(ctx,w,h,s,x,y,blur,color){
 const pad=Math.ceil((blur*4+Math.abs(x)+Math.abs(y)+8)*s);
 const shift=w+pad*3;
 ctx.save();ctx.beginPath();rounded(ctx,0,0,w,h,4*s);ctx.clip();
 ctx.shadowColor=color;ctx.shadowBlur=blur*s;
 ctx.shadowOffsetX=shift+x*s;ctx.shadowOffsetY=y*s;
 ctx.fillStyle='#000';ctx.beginPath();
 ctx.rect(-shift-pad,-pad,w+pad*2,h+pad*2);
 rounded(ctx,-shift,0,w,h,4*s);
 ctx.fill('evenodd');ctx.restore();
}
function edges(ctx,w,h,s){
 inset(ctx,w,h,s,2,0,3,'rgba(10,12,9,.16)');
 inset(ctx,w,h,s,0,-2,3,'rgba(10,12,9,.15)');
 inset(ctx,w,h,s,-5,0,7,'rgba(12,14,11,.055)');
 inset(ctx,w,h,s,-2,0,3,'rgba(8,10,8,.23)');
 inset(ctx,w,h,s,0,5,6,'rgba(12,14,11,.12)');
 inset(ctx,w,h,s,0,2,2,'rgba(7,9,7,.46)');
}
function cover(ctx,image,w,h,opacity,blend){
 const iw=image.naturalWidth,ih=image.naturalHeight;
 if(!iw||!ih)throw new Error('硫酸纸原图尺寸异常');
 const ratio=Math.max(w/iw,h/ih),dw=iw*ratio,dh=ih*ratio;
 ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,opacity));
 ctx.globalCompositeOperation=blend==='normal'?'source-over':'multiply';
 if(blend!=='normal'&&ctx.globalCompositeOperation!=='multiply')throw new Error('当前浏览器不支持纸张正片叠底');
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);ctx.restore();
}
async function build(page,data,s,signal){
 check(signal);
 const screen=page.querySelector('.kd-screen');
 if(!screen)throw new Error('未找到 Kindle 屏幕');
 const device=page.classList.contains('kd-device');
 const size=bounds(screen);
 const w=Math.round(size.width*s),h=Math.round(size.height*s);
 if(!w||!h||w*h>12500000||w>8192||h>14500)throw new Error('纸张尺寸过大，请降低导出倍率');
 const key=signature(data,device,w,h);
 const texture=screen.querySelector('img.kd-texture:not(.kd-export-paper)');
 const needed=data.texture!=='none'&&Number(data.opacity)>0;
 if(needed){
  if(!texture)throw new Error('缺少硫酸纸原图');
  if(texture.decode)await limit(texture.decode(),12000,'硫酸纸解码超时');
  else if(!texture.complete)await limit(new Promise((resolve,reject)=>{texture.addEventListener('load',resolve,{once:true});texture.addEventListener('error',()=>reject(new Error('硫酸纸加载失败')),{once:true});}),12000,'硫酸纸加载超时');
  if(!texture.naturalWidth)throw new Error('硫酸纸原图无效');
 }
 const strength=Math.max(0,Math.min(.25,Number(data.screenGrain)/100||0));
 const tile=strength>0?await noise(s):null;
 check(signal);
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 try{
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('手机无法创建高清纸张画布');
  base(ctx,w,h,data.paper);
  if(device)edges(ctx,w,h,s);
  if(tile){
   ctx.save();ctx.globalAlpha=strength;ctx.globalCompositeOperation='multiply';
   const pattern=ctx.createPattern(tile,'repeat');
   if(!pattern)throw new Error('无法生成原版分形颗粒');
   ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);ctx.restore();
  }
  if(needed)cover(ctx,texture,w,h,Number(data.opacity)/100,data.texture==='custom'?data.blend:'multiply');
  check(signal);
  return {canvas,key,w,h,s};
 }catch(error){canvas.width=1;canvas.height=1;throw error;}
}
function release(item){
 if(!item?.canvas)return;
 item.canvas.remove();item.canvas.width=1;item.canvas.height=1;
}
function activate(page){page.classList.add('kd-material-shared');}
export function startKindleMaterial(page,data){
 const screen=page.querySelector('.kd-screen');if(!screen)return;
 const state={item:null,serial:0,timer:0,observer:null,task:null};
 previews.set(page,state);
 const draw=()=>{
  if(!page.isConnected){stopKindleMaterial(page);return;}
  const serial=++state.serial;
  let size;try{size=bounds(screen);}catch{return;}
  const scale=[3,2,1].find(n=>size.width*size.height*n*n<=4500000&&size.height*n<=10000);
  if(!scale){page.classList.remove('kd-material-shared');release(state.item);state.item=null;return;}
  const key=signature(data,page.classList.contains('kd-device'),Math.round(size.width*scale),Math.round(size.height*scale));
  if(state.item?.key===key)return;
  state.task=build(page,data,scale).then(item=>{
   if(serial!==state.serial||!page.isConnected||previews.get(page)!==state){release(item);return;}
   const current=bounds(screen);
   if(item.w!==Math.round(current.width*scale)||item.h!==Math.round(current.height*scale)){release(item);schedule();return;}
   item.canvas.className='kd-paper-canvas';item.canvas.setAttribute('aria-hidden','true');
   screen.prepend(item.canvas);
   const old=state.item;state.item=item;activate(page);release(old);
  }).catch(error=>{
   if(serial!==state.serial)return;
   page.classList.remove('kd-material-shared');release(state.item);state.item=null;
   console.warn('Kindle 预览保留原始材质',error);
  });
 };
 const schedule=()=>{clearTimeout(state.timer);state.timer=setTimeout(draw,100);};
 if(typeof ResizeObserver==='function'){state.observer=new ResizeObserver(schedule);state.observer.observe(screen);}
 schedule();
}
export function stopKindleMaterial(page){
 const state=previews.get(page);if(!state)return;
 state.serial++;clearTimeout(state.timer);state.observer?.disconnect();
 release(state.item);previews.delete(page);
}
async function encode(canvas){
 const blob=await limit(new Promise((resolve,reject)=>{canvas.toBlob(value=>value?resolve(value):reject(new Error('高清纸张编码失败')),'image/png');}),20000,'高清纸张编码超时');
 if(blob.size>12582912)throw new Error('高清纸张容量过大，请尝试更低倍率');
 return limit(new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));
  reader.onerror=()=>reject(new Error('高清纸张读取失败'));reader.readAsDataURL(blob);
 }),12000,'高清纸张读取超时');
}
export async function composeKindlePaper(page,{scale=1,data,signal,log=()=>{},original}={}){
 check(signal);
 const screen=page.querySelector('.kd-screen');
 if(!screen||!data)throw new Error('未找到 Kindle 材质区域');
 screen.querySelectorAll('.kd-paper-canvas').forEach(node=>node.remove());
 page.classList.remove('kd-material-shared');
 const s=[1,2,3].includes(Number(scale))?Number(scale):1;
 const size=bounds(screen);
 const w=Math.round(size.width*s),h=Math.round(size.height*s);
 const key=signature(data,page.classList.contains('kd-device'),w,h);
 const state=original?previews.get(original):null;
 if(state?.task)await limit(state.task,15000,'预览纸张准备超时');
 check(signal);
 let item=state?.item;
 const shared=!!item&&item.key===key&&item.s===s&&item.canvas.width===w&&item.canvas.height===h;
 log('--- LAB 13.4 · Kindle 共用纸张 ---');
 if(!shared)item=await build(page,data,s,signal);
 log(shared?'✓ 直接复用实时预览高清底图':'✓ 按当前导出尺寸使用共用程序生成纸张');
 log('纸张像素：'+item.w+' × '+item.h);
 log('纸张纹理：'+data.texture+' · '+data.opacity+'%');
 log('分形颗粒：'+data.screenGrain+'%');
 let src;
 try{src=await encode(item.canvas);}finally{if(!shared)release(item);}
 check(signal);
 const image=await load(src);
 if(image.naturalWidth!==w||image.naturalHeight!==h)throw new Error('高清纸张像素尺寸不一致');
 check(signal);
 image.className='kd-export-paper';image.alt='';image.draggable=false;image.loading='eager';image.decoding='sync';image.setAttribute('aria-hidden','true');
 screen.querySelectorAll('img.kd-texture').forEach(node=>node.remove());
 screen.prepend(image);activate(page);
 log('✓ 共用高清纸张已嵌入');
}
