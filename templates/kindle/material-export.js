function check(signal){
 if(signal?.aborted)throw new Error('已取消');
}
function gradient(ctx,x1,y1,x2,y2,stops,w,h){
 const g=ctx.createLinearGradient(x1,y1,x2,y2);
 for(const [position,color] of stops)g.addColorStop(position,color);
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}
function paperBase(ctx,w,h,color){
 ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
 const angle=105*Math.PI/180;
 const dx=Math.sin(angle),dy=-Math.cos(angle);
 const length=Math.abs(w*dx)+Math.abs(h*dy);
 gradient(ctx,w/2-dx*length/2,h/2-dy*length/2,w/2+dx*length/2,h/2+dy*length/2,[[0,'rgba(255,255,250,.025)'],[.48,'rgba(255,255,250,0)'],[1,'rgba(38,40,33,.018)']],w,h);
 ctx.save();
 ctx.translate(w*.38,h*.28);
 ctx.scale(w*.62*Math.SQRT2,h*.72*Math.SQRT2);
 const glow=ctx.createRadialGradient(0,0,0,0,0,1);
 glow.addColorStop(0,'rgba(255,255,248,.065)');
 glow.addColorStop(.45,'rgba(255,255,248,.02)');
 glow.addColorStop(.78,'rgba(255,255,248,0)');
 ctx.fillStyle=glow;ctx.fillRect(-2,-2,4,4);
 ctx.restore();
}
function grain(ctx,w,h,strength,scale){
 if(!(strength>0))return;
 const tile=document.createElement('canvas');
 const side=180*scale;tile.width=side;tile.height=side;
 try{
  const t=tile.getContext('2d');
  if(!t)throw new Error('无法建立纸张颗粒画布');
  const pixels=t.createImageData(side,side);
  let seed=190731;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const grid=new Float32Array(180*180);
  for(let i=0;i<grid.length;i++)grid[i]=random();
  const at=(x,y)=>grid[(y%180)*180+(x%180)];
  for(let y=0;y<side;y++){
   const v=y/scale,b=Math.floor(v),fy=v-b;
   for(let x=0;x<side;x++){
    const u=x/scale,a=Math.floor(u),fx=u-a;
    const p=(at(a,b)*(1-fx)+at(a+1,b)*fx)*(1-fy)+(at(a,b+1)*(1-fx)+at(a+1,b+1)*fx)*fy;
    const value=Math.round(128+(p-.5)*145+(random()-.5)*55);
    const i=(y*side+x)*4;
    pixels.data[i]=value;pixels.data[i+1]=value;pixels.data[i+2]=value;pixels.data[i+3]=128;
   }
  }
  t.putImageData(pixels,0,0);
  ctx.save();ctx.globalAlpha=strength;ctx.globalCompositeOperation='multiply';
  const pattern=ctx.createPattern(tile,'repeat');
  if(!pattern)throw new Error('无法生成纸张颗粒');
  ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);ctx.restore();
 }finally{tile.width=1;tile.height=1;}
}
function textureLayer(ctx,img,w,h,opacity,blend){
 const iw=img.naturalWidth,ih=img.naturalHeight;
 if(!iw||!ih)throw new Error('硫酸纸原图尺寸异常');
 const ratio=Math.max(w/iw,h/ih);
 const dw=iw*ratio,dh=ih*ratio;
 ctx.save();
 ctx.globalAlpha=opacity;
 ctx.globalCompositeOperation=blend==='normal'?'source-over':'multiply';
 if(blend!=='normal'&&ctx.globalCompositeOperation!=='multiply')throw new Error('浏览器不支持硫酸纸正片叠底');
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);
 ctx.restore();
}
function innerEdges(ctx,w,h,s){
 const shade=(x1,y1,x2,y2,values)=>gradient(ctx,x1,y1,x2,y2,values.map(([p,a])=>[p,'rgba(9,11,8,'+a+')']),w,h);
 shade(0,0,0,12*s,[[0,.48],[.09,.365],[.18,.22],[.33,.105],[.55,.048],[.8,.012],[1,0]]);
 shade(w,0,w-10*s,0,[[0,.245],[.12,.17],[.28,.085],[.52,.033],[1,0]]);
 shade(0,h,0,h-5*s,[[0,.17],[.18,.118],[.42,.055],[.72,.012],[1,0]]);
 shade(0,0,5*s,0,[[0,.165],[.2,.105],[.45,.046],[.75,.012],[1,0]]);
}
function encode(canvas){
 return new Promise((resolve,reject)=>{
  let settled=false;
  const timer=setTimeout(()=>{settled=true;reject(new Error('Kindle 纸张编码超时'));},20000);
  canvas.toBlob(blob=>{
   if(settled)return;
   clearTimeout(timer);
   if(!blob){reject(new Error('Kindle 纸张编码失败'));return;}
   if(blob.size>12582912){reject(new Error('Kindle 纸张图层过大，请降低导出倍率'));return;}
   const reader=new FileReader();
   reader.onload=()=>resolve(String(reader.result));
   reader.onerror=()=>reject(new Error('Kindle 纸张读取失败'));
   reader.readAsDataURL(blob);
  },'image/png');
 });
}
function decode(img,src){
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{img.onload=null;img.onerror=null;reject(new Error('高清纸张解码超时'));},15000);
  img.onload=()=>{clearTimeout(timer);resolve();};
  img.onerror=()=>{clearTimeout(timer);reject(new Error('高清纸张解码失败'));};
  img.src=src;
 });
}
export async function composeKindlePaper(page,{scale=1,data,signal,log=()=>{}}={}){
 check(signal);
 const screen=page.querySelector('.kd-screen');
 const photo=page.querySelector('.kd-photo');
 const old=page.querySelector('.kd-texture');
 if(!screen||!photo||!data)throw new Error('未找到 Kindle 材质区域');
 const device=page.classList.contains('kd-device');
 const factor=[1,2,3].includes(Number(scale))?Number(scale):1;
 const previous=photo.style.getPropertyValue('transform');
 const priority=photo.style.getPropertyPriority('transform');
 let rect;
 try{
  photo.style.setProperty('transform','none','important');
  rect=screen.getBoundingClientRect();
 }finally{
  if(previous)photo.style.setProperty('transform',previous,priority);else photo.style.removeProperty('transform');
 }
 const w=Math.max(1,Math.round(rect.width*factor));
 const h=Math.max(1,Math.round(rect.height*factor));
 if(!rect.width||!rect.height)throw new Error('Kindle 屏幕尺寸异常');
 if(w*h>12500000||w>8192||h>14500)throw new Error('Kindle 纸张过长，请降低导出倍率或导出当前画面');
 const needsTexture=data.texture!=='none'&&Number(data.opacity)>0;
 if(needsTexture&&(!old||!old.complete||!old.naturalWidth))throw new Error('硫酸纸原图尚未准备完成');
 log('--- LAB 13.3 · Kindle 高清材质合成 ---');
 log('未旋转屏幕：'+rect.width.toFixed(2)+' × '+rect.height.toFixed(2));
 log('材质像素：'+w+' × '+h);
 log('纹理：'+data.texture+' · '+data.opacity+'%');
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 let src;
 try{
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('手机无法创建 Kindle 材质画布，请降低倍率');
  paperBase(ctx,w,h,data.paper);
  grain(ctx,w,h,Math.max(0,Math.min(.25,Number(data.screenGrain)/100||0)),factor);
  check(signal);
  if(needsTexture){
   const opacity=Math.max(0,Math.min(1,Number(data.opacity)/100));
   const blend=data.texture==='custom'?data.blend:'multiply';
   textureLayer(ctx,old,w,h,opacity,blend);
   log('✓ 原始纹理已绘制：'+old.naturalWidth+' × '+old.naturalHeight+' · '+blend);
  }
  if(device)innerEdges(ctx,w,h,factor);
  check(signal);
  src=await encode(canvas);
 }finally{canvas.width=1;canvas.height=1;}
 check(signal);
 const image=document.createElement('img');
 image.className='kd-texture kd-export-paper';
 image.alt='';image.draggable=false;image.loading='eager';image.decoding='sync';
 image.setAttribute('aria-hidden','true');
 image.style.cssText='position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block;object-fit:fill;opacity:1;mix-blend-mode:normal;z-index:1;pointer-events:none;';
 await decode(image,src);
 check(signal);
 if(image.naturalWidth!==w||image.naturalHeight!==h)throw new Error('高清纸张解码尺寸不一致');
 if(old)old.replaceWith(image);else screen.prepend(image);
 screen.style.setProperty('background',data.paper,'important');
 screen.style.setProperty('box-shadow',device?'0 0 0 1px rgba(3,4,3,.96),0 1px 0 rgba(255,255,255,.045)':'none','important');
 screen.style.setProperty('--kd-grain','0');
 page.classList.add('kd-material-export');
 log('✓ Kindle 高清纸张已合成');
 log(device?'✓ 屏幕内阴影已按真实边缘绘制':'✓ 纯屏幕模式，无机身阴影');
}
