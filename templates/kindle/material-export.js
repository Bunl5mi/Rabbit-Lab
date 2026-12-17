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
const safeTiles=new Map();
function securityFailure(error){
 return error?.name==='SecurityError'||/operation is insecure|tainted|origin.clean/i.test(String(error?.message||''));
}
function readable(canvas){
 const ctx=canvas.getContext('2d');
 if(!ctx)throw new Error('无法读取 Kindle 材质画布');
 try{ctx.getImageData(0,0,1,1);return true;}
 catch(error){if(securityFailure(error))return false;throw error;}
}
function safeNoise(scale){
 if(safeTiles.has(scale))return safeTiles.get(scale);
 const side=180*scale;
 const tile=document.createElement('canvas');tile.width=side;tile.height=side;
 const ctx=tile.getContext('2d');
 if(!ctx)throw new Error('无法建立备用纸张颗粒');
 const image=ctx.createImageData(side,side);
 let seed=190731;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const grids=[72,144,288].map(size=>{
  const values=new Float32Array(size*size);
  for(let i=0;i<values.length;i++)values[i]=random()-.5;
  return {size,values};
 });
 function sample(grid,x,y){
  const n=grid.size,a=grid.values;
  const u=x*n/side,v=y*n/side;
  const ix=Math.floor(u),iy=Math.floor(v);
  let fx=u-ix,fy=v-iy;
  fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const x0=ix%n,x1=(ix+1)%n,y0=(iy%n)*n,y1=((iy+1)%n)*n;
  return (a[y0+x0]*(1-fx)+a[y0+x1]*fx)*(1-fy)+(a[y1+x0]*(1-fx)+a[y1+x1]*fx)*fy;
 }
 for(let y=0;y<side;y++){
  for(let x=0;x<side;x++){
   const i=(y*side+x)*4;
   const v=128+sample(grids[0],x,y)*75+sample(grids[1],x,y)*53+sample(grids[2],x,y)*31;
   image.data[i]=v;image.data[i+1]=v;image.data[i+2]=v;image.data[i+3]=128;
  }
 }
 ctx.putImageData(image,0,0);safeTiles.set(scale,tile);return tile;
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
async function build(page,data,s,signal,safe=false,log=()=>{}){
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
 const tile=strength>0?(safe?safeNoise(s):await noise(s)):null;
 if(safe&&tile)log('✓ 已生成本地 Canvas 备用分形颗粒');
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
  if(safe&&!readable(canvas))throw new Error('本地基础纸张画布不可读取');
  if(needed){
   if(safe&&!/^data:image\/(png|jpeg|jpg|webp|gif|avif);/i.test(texture.getAttribute('src')||''))throw new Error('硫酸纸未转换为本地内嵌图片');
   cover(ctx,texture,w,h,Number(data.opacity)/100,data.texture==='custom'?data.blend:'multiply');
   if(safe){
    if(!readable(canvas))throw new Error('硫酸纸绘制后画布不可读取');
    log('✓ 内嵌硫酸纸绘制及像素读取正常');
   }
  }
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
function frameGradient(ctx,w,h,x1,y1,x2,y2,stops){
 const gradient=ctx.createLinearGradient(x1,y1,x2,y2);
 for(const [position,color] of stops)gradient.addColorStop(position,color);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
}
function frameShading(ctx,w,h,s){
 ctx.save();ctx.beginPath();rounded(ctx,0,0,w,h,4*s);ctx.clip();
 frameGradient(ctx,w,h,0,0,5*s,0,[[0,'rgba(8,10,8,.072)'],[1,'rgba(8,10,8,0)']]);
 frameGradient(ctx,w,h,0,h,0,h-5*s,[[0,'rgba(8,10,8,.065)'],[1,'rgba(8,10,8,0)']]);
 frameGradient(ctx,w,h,w,0,w-8*s,0,[[0,'rgba(7,9,7,.115)'],[.375,'rgba(10,12,9,.038)'],[1,'rgba(10,12,9,0)']]);
 frameGradient(ctx,w,h,0,0,0,30*s,[[0,'rgba(6,8,6,.22)'],[5/30,'rgba(10,12,9,.13)'],[11/30,'rgba(10,12,9,.075)'],[18/30,'rgba(10,12,9,.035)'],[24/30,'rgba(10,12,9,.012)'],[1,'rgba(10,12,9,0)']]);
 ctx.restore();
}
function frameOutline(ctx,w,h,s,pad){
 ctx.save();ctx.translate(pad,pad);
 ctx.beginPath();rounded(ctx,-s,0,w+2*s,h+1.35*s,5*s);rounded(ctx,0,0,w,h,4*s);
 ctx.fillStyle='rgba(255,255,255,.045)';ctx.fill('evenodd');
 ctx.beginPath();rounded(ctx,-s,-s,w+2*s,h+2*s,5*s);rounded(ctx,0,.32*s,w,h-.32*s,4*s);
 ctx.fillStyle='rgba(3,4,3,.96)';ctx.fill('evenodd');
 ctx.restore();
}
async function composeKindleFrame(page,screen,s,signal,log){
 if(!page.classList.contains('kd-device'))return;
 const shell=page.querySelector('.kd-shell');
 const photo=page.querySelector('.kd-photo');
 if(!shell||!photo)throw new Error('Kindle 机身结构异常');
 check(signal);
 const oldTransform=photo.style.getPropertyValue('transform');
 const oldPriority=photo.style.getPropertyPriority('transform');
 let screenRect,shellRect;
 try{
  photo.style.setProperty('transform','none','important');
  screenRect=screen.getBoundingClientRect();
  shellRect=shell.getBoundingClientRect();
 }finally{
  if(oldTransform)photo.style.setProperty('transform',oldTransform,oldPriority);else photo.style.removeProperty('transform');
 }
 const width=screenRect.width,height=screenRect.height;
 const left=screenRect.left-shellRect.left,top=screenRect.top-shellRect.top;
 if(!(width>0&&height>0))throw new Error('Kindle 边框尺寸异常');
 const w=Math.round(width*s),h=Math.round(height*s),pad=2*s;
 const cw=w+2*pad,ch=h+2*pad;
 if(cw*ch>12500000||cw>8192||ch>14500)throw new Error('Kindle 边框画布过大，请降低倍率');
 const canvas=document.createElement('canvas');canvas.width=cw;canvas.height=ch;
 let src;
 try{
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)throw new Error('无法建立 Kindle 边框画布');
  frameOutline(ctx,w,h,s,pad);
  ctx.save();ctx.translate(pad,pad);frameShading(ctx,w,h,s);ctx.restore();
  check(signal);src=await encode(canvas);
 }finally{canvas.width=1;canvas.height=1;}
 check(signal);
 const frame=await load(src);
 check(signal);
 if(frame.naturalWidth!==cw||frame.naturalHeight!==ch)throw new Error('Kindle 边框解码尺寸不一致');
 frame.className='kd-export-frame';frame.alt='';frame.draggable=false;
 frame.setAttribute('aria-hidden','true');
 frame.style.cssText='display:block;position:absolute;pointer-events:none;user-select:none;max-width:none;max-height:none;object-fit:fill;margin:0;padding:0;border:0;z-index:4;opacity:1;mix-blend-mode:normal;';
 frame.style.left=(left-2)+'px';frame.style.top=(top-2)+'px';
 frame.style.width=(width+4)+'px';frame.style.height=(height+4)+'px';
 shell.querySelectorAll('.kd-export-frame').forEach(node=>node.remove());
 shell.append(frame);
 screen.style.setProperty('box-shadow','none','important');
 page.classList.add('kd-frame-export');
 log('--- LAB 13.5 · Kindle 实体边框 ---');
 log('屏幕位置：'+left.toFixed(3)+' / '+top.toFixed(3));
 log('屏幕尺寸：'+width.toFixed(3)+' × '+height.toFixed(3));
 log('边框画布：'+cw+' × '+ch);
 log('✓ 黑色接缝、下沿反光、四向渐变已绘制');
}
export async function composeKindlePaper(page,{scale=1,data,signal,log=()=>{},original}={}){
 log('Kindle 材质模块：LAB 13.7 · 已包含 13.6 安全回退');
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
 log('--- LAB 13.6 · Kindle 画布读取检查 ---');
 try{
  try{
   check(signal);
   if(!readable(item.canvas)){
    const error=new Error('预览材质画布不可读取');error.name='SecurityError';throw error;
   }
   log('✓ 原始纸张画布允许读取');
   log('正在编码高清纸张…');
   src=await encode(item.canvas);
   log('✓ 原始高清纸张编码完成');
  }catch(error){
   check(signal);
   if(!securityFailure(error))throw error;
   log('! 原始纸张画布受到浏览器读取限制');
   log('正在使用内嵌硫酸纸与本地颗粒重建独立画布…');
   if(!shared){release(item);item=null;}
   let fallback;
   try{
    fallback=await build(page,data,s,signal,true,log);
    check(signal);
    if(!readable(fallback.canvas))throw new Error('备用纸张画布不可读取');
    log('✓ 独立材质画布允许读取');
    src=await encode(fallback.canvas);
    log('✓ 独立高清纸张编码完成');
   }catch(next){
    check(signal);
    log('× 备用材质合成：'+next.name+' · '+next.message);
    if(securityFailure(next))throw new Error('浏览器仍然限制备用纸张画布读取');
    throw next;
   }finally{release(fallback);}
  }
 }finally{if(!shared)release(item);}
 check(signal);
 const image=await load(src);
 if(image.naturalWidth!==w||image.naturalHeight!==h)throw new Error('高清纸张像素尺寸不一致');
 check(signal);
 image.className='kd-export-paper';image.alt='';image.draggable=false;image.loading='eager';image.decoding='sync';image.setAttribute('aria-hidden','true');
 screen.querySelectorAll('img.kd-texture').forEach(node=>node.remove());
 screen.prepend(image);activate(page);
 log('✓ 高清纸张图片已完成解码');
 log('正在准备屏幕实体边框…');
 try{await composeKindleFrame(page,screen,s,signal,log);}
 catch(error){
  check(signal);
  log('× 实体边框合成：'+error.name+' · '+error.message);
  if(securityFailure(error))throw new Error('浏览器限制实体边框画布读取');
  throw error;
 }
 log('✓ 共用高清纸张已嵌入');
}
