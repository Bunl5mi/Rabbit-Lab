import {prepareExportFonts} from './fonts.js';

const NS='http://www.w3.org/2000/svg';
const XHTML='http://www.w3.org/1999/xhtml';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function timeout(promise,ms,message){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}
function asData(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=()=>reject(new Error('资源读取失败'));
  reader.readAsDataURL(blob);
 });
}
function imageName(img,index){
 if(img.dataset.wikiAsset)return img.dataset.wikiAsset;
 if(img.closest('.wk-cover'))return '维基百科文章头图';
 if(img.classList.contains('wiki-preview-notice-icon'))return '维基百科维护提示图标';
 if(img.closest('.wk-facts-figure'))return '维基百科事实速览图片';
 if(img.closest('.wiki-preview-relation-person'))return '维基百科人物头像';
 if(img.closest('.wiki-preview-figure'))return '维基百科正文图片';
 if(img.classList.contains('kd-texture'))return 'Kindle 硫酸纸原始素材';
 if(img.dataset.translateAsset)return '苹果翻译底部原版图标';
 if(img.dataset.assetIcon)return img.dataset.assetIcon;
 const names={
  'tw-nav-img':'推文顶栏','tw-subscribe-img':'订阅按钮','tw-rate-img':'评价翻译','tw-actions-img':'推文互动栏','tw-bottom-img':'底部回复栏','tw-avatar-img':'账号头像','lab-tw-comment-actions-img':'评论互动栏'
 };
 for(const [key,value] of Object.entries(names))if(img.classList.contains(key))return value;
 if(img.closest('.rn-top'))return '备忘录顶栏';
 if(img.closest('.rn-bottom'))return '备忘录底栏';
 if(img.closest('.lab-tw-comment-avatar'))return '评论头像';
 if(img.closest('.lab-media-frame'))return '推文图片';
 if(img.hasAttribute('data-rn-image'))return '备忘录正文图片';
 return '图片 '+(index+1);
}
function resourceLabel(src){
 if(/^data:/i.test(src))return '本地图片';
 if(/^blob:/i.test(src))return '临时图片';
 try{const u=new URL(src,location.href);return u.hostname+'/'+u.pathname.split('/').pop();}catch{return '未知资源';}
}
async function embedImage(src){
 if(/^data:image\/(png|jpeg|jpg|webp|gif|avif);/i.test(src))return src;
 const url=new URL(src,location.href);
 if(!['https:','http:','blob:'].includes(url.protocol))throw new Error('不支持的图片格式');
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),14000);
 try{
  const response=await fetch(url.href,{mode:'cors',credentials:'omit',signal:controller.signal});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const blob=await response.blob();
  if(!/^image\/(png|jpeg|jpg|webp|gif|avif)$/i.test(blob.type))throw new Error('图片类型不支持');
  if(blob.size>12582912)throw new Error('单张素材超过 12MB');
  return await asData(blob);
 }catch(error){
  if(error.name==='AbortError')throw new Error('读取超时');
  if(error instanceof TypeError)throw new Error('跨域限制或网络请求失败');
  throw error;
 }finally{clearTimeout(timer);}
}
function readStyles(log,templateId,extraStyles){
 const result=[];
 const wanted=extraStyles?.length?extraStyles:templateId==='tweet'?['/templates/tweet/preview.css','/templates/tweet/comments.css','/studio/styles/media.css']:['/templates/notes/preview.css'];
 result.push(`
  .lab-export-root,.lab-export-root *{box-sizing:border-box;-webkit-text-size-adjust:100%}
  .lab-export-root{display:block;position:relative;margin:0;padding:0;background:transparent;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',Arial,sans-serif;font-size:16px;line-height:normal;color:#222}
  .lab-export-root button{font:inherit;color:inherit;appearance:none;-webkit-appearance:none;background:none;border:0;border-radius:0;padding:0;margin:0;min-width:0;min-height:0;box-shadow:none;text-align:inherit}
  .lab-export-root img{border:0}
  .lab-export-root svg{display:block;overflow:visible}
  .lab-export-root [hidden]{display:none!important}
  .lab-export-root h1,.lab-export-root h2,.lab-export-root p{margin:0;padding:0}
  .lab-export-root>.page-fixed-height{box-sizing:border-box;min-height:0;overflow:hidden}
  .lab-export-root .tw-comment-piece-number{position:relative;top:.3333px}
  .lab-export-root img{animation:none!important;transition:none!important}
 `);
 let count=0;
 function walk(rules){
  for(const rule of Array.from(rules)){
   if(rule.type===1){
    const css=rule.cssText;
    if(/url\(\s*['"]?(?:https?:|\/\/)/i.test(css))continue;
    result.push(css);
   }else if(rule.type===4){
    if(window.matchMedia(rule.conditionText).matches)walk(rule.cssRules);
   }else if(rule.type===12&&rule.cssRules){
    if(CSS.supports(rule.conditionText))walk(rule.cssRules);
   }
  }
 }
 for(const sheet of Array.from(document.styleSheets)){
  if(sheet.disabled||!sheet.href)continue;
  const url=new URL(sheet.href,location.href);
  if(url.origin!==location.origin||!wanted.some(path=>url.pathname.endsWith(path)))continue;
  try{walk(sheet.cssRules);count++;log('✓ 成品样式：'+url.pathname.split('/').pop());}catch{log('! 成品样式表不可读取');}
 }
 if(!count||!result.length)throw new Error('无法读取本地成品样式');
 log('✓ 本地样式表：'+count+' 份');
 return result.join('\n');
}
function measure(el){return Math.ceil(el.getBoundingClientRect().height);}
function prepareClone(original,full){
 const clone=original.cloneNode(true);
 clone.querySelectorAll('[contenteditable]').forEach(n=>n.removeAttribute('contenteditable'));
 clone.querySelectorAll('.selected,.rn-picked,.rich-size-guard').forEach(n=>n.classList.remove('selected','rn-picked','rich-size-guard'));
 clone.querySelectorAll('[tabindex]').forEach(n=>n.removeAttribute('tabindex'));
 clone.querySelectorAll('button').forEach(n=>n.setAttribute('type','button'));
 const scroll=clone.querySelector('[data-page-scroll]');
 const live=original.querySelector('[data-page-scroll]');
 if(scroll&&live){
  if(full){
   clone.classList.remove('page-fixed-height');clone.style.removeProperty('height');clone.style.removeProperty('min-height');
   scroll.removeAttribute('data-page-scroll');
  }else{
   const clip=document.createElement('div');
   clip.style.cssText='position:relative;overflow:hidden;flex:0 0 '+live.offsetHeight+'px;height:'+live.offsetHeight+'px;width:100%;min-height:0;box-sizing:border-box;';
   scroll.replaceWith(clip);clip.append(scroll);
   scroll.removeAttribute('data-page-scroll');
   scroll.style.setProperty('position','relative','important');
   scroll.style.setProperty('top',-live.scrollTop+'px','important');
   scroll.style.setProperty('overflow','visible','important');
   scroll.style.setProperty('flex','none','important');
   scroll.style.setProperty('height','auto','important');
   scroll.style.setProperty('width','100%','important');
  }
 }
 return clone;
}
function createStage(width,clone){
 const host=document.createElement('div');
 host.setAttribute('aria-hidden','true');host.inert=true;
 host.style.cssText='position:fixed;left:-99999px;top:0;pointer-events:none;visibility:hidden;width:'+width+'px;height:auto;overflow:visible;z-index:-1;';
 const holder=document.createElement('div');holder.className='lab-export-root';
 holder.style.cssText='display:block;position:relative;width:'+width+'px;height:auto;margin:0;padding:0;transform:none;';
 holder.append(clone);host.append(holder);document.body.append(host);
 return {host,holder};
}
function loadSvg(url){
 return timeout(new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve(img);
  img.onerror=()=>reject(new Error('浏览器无法解析 SVG 成品'));img.src=url;
 }),15000,'SVG 渲染超时');
}
function inspectCanvas(canvas){
 const check=document.createElement('canvas');
 check.width=Math.min(180,canvas.width);
 check.height=Math.min(900,canvas.height);
 const ctx=check.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw new Error('无法建立像素检测画布');
 try{
  ctx.drawImage(canvas,0,0,check.width,check.height);
  const data=ctx.getImageData(0,0,check.width,check.height).data;
  let opaque=0,min=255,max=0;
  const colors=new Map();
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]<32)continue;
   opaque++;
   const r=data[i],g=data[i+1],b=data[i+2];
   const light=(r*299+g*587+b*114)/1000;
   min=Math.min(min,light);max=Math.max(max,light);
   const key=(r>>4)*256+(g>>4)*16+(b>>4);
   colors.set(key,(colors.get(key)||0)+1);
  }
  let dominant=0;
  for(const count of colors.values())dominant=Math.max(dominant,count);
  const different=opaque-dominant;
  return {opaque,colors:colors.size,contrast:Math.round(max-min),different,blank:opaque===0||colors.size<2||(max-min<3&&different<12)};
 }finally{check.width=1;check.height=1;}
}
let verifiedCapabilities=null;
async function checkCapabilities(log,signal){
 if(signal.aborted)throw new Error('已取消');
 if(verifiedCapabilities){
  log('✓ 当前页面已完成浏览器绘制能力验证');
  return verifiedCapabilities;
 }
 const results=await runDiagnostics(log,signal);
 if(!signal.aborted&&results.canvas&&results.svg&&results.html&&results.text&&results.png)verifiedCapabilities=Object.freeze({...results});
 return results;
}
async function runDiagnostics(log,signal){
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=64;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw new Error('当前浏览器无法创建检测画布');
 const results={};
 function sample(x,y){return ctx.getImageData(x,y,1,1).data;}
 function red(p){return p[3]>200&&p[0]>180&&p[1]<100&&p[2]<100;}
 function green(p){return p[3]>200&&p[0]<120&&p[1]>140&&p[2]<150;}
 function report(key,label,ok){results[key]=ok;log((ok?'✓ ':'× ')+label);}
 async function test(key,label,content,verify){
  if(signal.aborted)throw new Error('已取消');
  try{
   const xml=`<svg xmlns='${NS}' width='96' height='64' viewBox='0 0 96 64'>${content}</svg>`;
   const image=await loadSvg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml));
   if(image.decode)await image.decode().catch(()=>{});
   await delay(180);
   ctx.clearRect(0,0,96,64);ctx.drawImage(image,0,0,96,64);
   let ok=verify();
   if(!ok){await delay(350);ctx.clearRect(0,0,96,64);ctx.drawImage(image,0,0,96,64);ok=verify();}
   report(key,label,ok);
  }catch(error){results[key]=false;log('× '+label+'：'+error.name);}
 }
 function html(content){return `<foreignObject x='0' y='0' width='96' height='64'><div xmlns='${XHTML}' style='display:block;width:96px;height:64px;margin:0;padding:0;'>${content}</div></foreignObject>`;}
 try{
  log('--- 浏览器渲染能力检测 ---');
  ctx.fillStyle='#e83232';ctx.fillRect(0,0,96,64);
  report('canvas','Canvas 基础绘制',red(sample(24,24)));
  const png=canvas.toDataURL('image/png');
  await test('svg','普通 SVG 绘制',`<rect width='96' height='64' fill='#e83232'/>`,()=>red(sample(24,24)));
  await test('html','SVG 内嵌 HTML 色块',html(`<div style='width:96px;height:64px;background:#20c060'></div>`),()=>green(sample(24,24)));
  await test('text','SVG 内嵌 HTML 文字',html(`<div style='width:96px;height:64px;background:#fff;color:#000;font:32px Arial;line-height:64px;'>ABC</div>`),()=>{
   const bytes=ctx.getImageData(0,0,96,64).data;let dark=0,light=0;
   for(let i=0;i<bytes.length;i+=4){if(bytes[i+3]<200)continue;if(bytes[i]<80)dark++;if(bytes[i]>220)light++;}
   return dark>30&&light>500;
  });
  await test('png','SVG 内嵌 PNG 图片',html(`<img src='${png}' style='display:block;width:96px;height:64px;'/>`),()=>red(sample(24,24)));
  log('--- 成品导出检测 ---');
  return results;
 }finally{canvas.width=1;canvas.height=1;}
}
function collectIconProbes(holder,width,height,scale){
 const root=holder.getBoundingClientRect();
 const probes=[];
 const sample=document.createElement('canvas');
 sample.width=32;sample.height=32;
 const ctx=sample.getContext('2d',{willReadFrequently:true});
 if(!ctx)return probes;
 try{
  for(const img of holder.querySelectorAll('img[data-asset-icon],img[data-translate-asset]')){
   if(img.closest('[hidden]')||!img.naturalWidth||!img.complete)continue;
   const rect=img.getBoundingClientRect();
   if(rect.width<4||rect.height<4)continue;
   const left=rect.left-root.left,top=rect.top-root.top;
   const right=left+rect.width,bottom=top+rect.height;
   if(left<0||top<0||right>width||bottom>height)continue;
   let clipped=false;
   for(let p=img.parentElement;p&&p!==holder;p=p.parentElement){
    const style=getComputedStyle(p);
    if(!['hidden','clip','auto','scroll'].includes(style.overflowY))continue;
    const bounds=p.getBoundingClientRect();
    if(rect.top<bounds.top-1||rect.bottom>bounds.bottom+1){clipped=true;break;}
   }
   if(clipped)continue;
   ctx.clearRect(0,0,32,32);
   ctx.fillStyle=img.closest('.dark')?'#000':'#fff';ctx.fillRect(0,0,32,32);
   ctx.drawImage(img,0,0,32,32);
   const pixels=ctx.getImageData(0,0,32,32).data;
   let min=255,max=0;
   for(let i=0;i<pixels.length;i+=4){
    const value=(pixels[i]*299+pixels[i+1]*587+pixels[i+2]*114)/1000;
    min=Math.min(min,value);max=Math.max(max,value);
   }
   if(max-min<25)continue;
   const x=Math.max(0,Math.floor(left*scale));
   const y=Math.max(0,Math.floor(top*scale));
   const w=Math.min(width*scale-x,Math.ceil(right*scale)-x);
   const h=Math.min(height*scale-y,Math.ceil(bottom*scale)-y);
   if(w<3||h<3)continue;
   if(img.classList.contains('tw-piece-subscribe')){
    probes.push({name:img.dataset.assetIcon||'订阅按钮',x,y,w,h,subscribe:true,dark:!!img.closest('.dark')});
   }else{
    probes.push({name:img.dataset.assetIcon||(img.dataset.translateAsset?'翻译底部图标':'互动图标'),x,y,w,h});
   }
  }
 }finally{sample.width=1;sample.height=1;}
 return probes;
}
function inspectIconProbes(ctx,probes){
 const missing=[];
 for(const probe of probes){
  const {x,y,w,h,name}=probe;
  const pixels=ctx.getImageData(x,y,w,h).data;
  if(probe.subscribe){
   let matched=0,total=0;
   for(let py=Math.floor(h*.36);py<Math.ceil(h*.64);py++){
    for(let px=0;px<w;px++){
     const ratio=(px+.5)/w;
     if(!((ratio>.09&&ratio<.19)||(ratio>.81&&ratio<.91)))continue;
     const i=(py*w+px)*4;
     const brightness=(pixels[i]*299+pixels[i+1]*587+pixels[i+2]*114)/1000;
     total++;
     if(pixels[i+3]>180&&(probe.dark?brightness>155:brightness<100))matched++;
    }
   }
   if(!total||matched/total<.5)missing.push(name);
   continue;
  }
  let min=255,max=0,visible=0;
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i+3]<40)continue;
   visible++;
   const v=(pixels[i]*299+pixels[i+1]*587+pixels[i+2]*114)/1000;
   min=Math.min(min,v);max=Math.max(max,v);
  }
  if(!visible||max-min<12)missing.push(name);
 }
 return missing;
}
async function decodeExportSvg(xml,attempt,signal){
 if(signal.aborted)throw new Error('已取消');
 const version='<'+ '!--rabbit-render-'+attempt+'-'+Date.now()+'-->';
 const source='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml.replace('</svg>',version+'</svg>'));
 const image=await loadSvg(source);
 if(image.decode){
  await timeout(image.decode().catch(()=>{}),8000,'SVG 解码超时');
 }
 if(signal.aborted)throw new Error('已取消');
 return image;
}
async function checkKindleShadows(holder,copy,scale,log,signal){
 const source=holder.querySelector('.kd-device .kd-screen');
 const screen=copy.querySelector('.kd-device .kd-screen');
 if(!source||!screen)return;
 const value=getComputedStyle(source).boxShadow;
 const shadows=[];let depth=0,start=0;
 for(let i=0;i<value.length;i++){
  const c=value[i];
  if(c==='(')depth++;
  else if(c===')')depth--;
  else if(c===','&&depth===0){shadows.push(value.slice(start,i).trim());start=i+1;}
 }
 shadows.push(value.slice(start).trim());
 log('--- LAB 13.16 · Kindle 阴影方向初检 ---');
 log('原版阴影层数：'+shadows.length);
 let changed=0;
 const mirrored=shadows.map(shadow=>{
  if(!shadow.includes('inset'))return shadow;
  const lengths=Array.from(shadow.matchAll(/-?(?:[0-9]*[.])?[0-9]+px/g));
  if(lengths.length<3)return shadow;
  const y=lengths[1];
  const amount=parseFloat(y[0]);
  if(!Number.isFinite(amount)||amount===0)return shadow;
  changed++;
  return shadow.slice(0,y.index)+(-amount)+'px'+shadow.slice(y.index+y[0].length);
 });
 log('垂直内阴影层数：'+changed);
 if(shadows.length!==8||changed!==3){log('! 阴影结构与原版不同，保留 CSS 原样');return;}
 const normal=shadows.join(', ');
 const reverse=mirrored.join(', ');
 let compensated=false;
 const width=128*scale,height=64*scale;
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 try{
  if(signal.aborted)throw new Error('已取消');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)throw new Error('检测画布不可用');
  const photo=holder.querySelector('.kd-photo');
  const rotation=photo?getComputedStyle(photo).transform:'none';
  const card=(x,shadow)=>`<div style='position:absolute;left:${x}px;top:8px;width:48px;height:48px;box-sizing:border-box;overflow:hidden;isolation:isolate;border-radius:4px;background:#fff;box-shadow:${shadow};transform:${rotation};transform-origin:center;'></div>`;
  const xml=`<svg xmlns='${NS}' width='${width}' height='${height}'><foreignObject x='0' y='0' width='${width}' height='${height}'><div xmlns='${XHTML}' style='display:block;position:relative;width:${width}px;height:${height}px;overflow:hidden;'><div style='display:block;position:relative;width:128px;height:64px;zoom:${scale};background:#333;'>${card(8,normal)}${card(72,reverse)}</div></div></foreignObject></svg>`;
  const image=await decodeExportSvg(xml,1,signal);
  await delay(180);
  if(signal.aborted)throw new Error('已取消');
  if(image.naturalWidth!==width||image.naturalHeight!==height)throw new Error('检测图尺寸不一致');
  ctx.drawImage(image,0,0,width,height);
  const pixels=ctx.getImageData(0,0,width,height).data;
  function brightness(cx,cy){
   let sum=0,count=0;
   const py=Math.min(height-1,Math.floor(cy*scale));
   for(let px=Math.floor((cx-8)*scale);px<Math.floor((cx+8)*scale);px++){
    const i=(py*width+px)*4;
    if(pixels[i+3]<245)continue;
    sum+=(pixels[i]*299+pixels[i+1]*587+pixels[i+2]*114)/1000;count++;
   }
   if(count<12*scale)throw new Error('检测区域未完整绘制');
   return Math.round(sum/count);
  }
  const read=x=>[brightness(x,9.5),brightness(x,32),brightness(x,54.5)];
  const a=read(32),b=read(96);
  log('检测倍率：'+scale+'×');
  log('原版亮度 上/中/下：'+a.join(' / '));
  log('镜像亮度 上/中/下：'+b.join(' / '));
  const valid=a[1]>=245&&b[1]>=245&&Math.abs(a[0]-b[2])<=25&&Math.abs(a[2]-b[0])<=25;
  const inverted=valid&&a[0]-a[2]>=30&&b[2]-b[0]>=30;
  const correct=valid&&a[2]-a[0]>=30&&b[0]-b[2]>=30;
  if(inverted){
   screen.style.setProperty('box-shadow',reverse,'important');
   compensated=true;
   log('✓ 检测到垂直内阴影方向反转');
   log('✓ 已对导出副本补偿三层垂直内阴影');
  }else if(correct){
   log('✓ 垂直内阴影方向正常，完整保留原版八层阴影');
  }else{
   log('! 阴影检测结果不确定，完整保留原版八层阴影');
  }
  log('✓ 保留原版圆角、四向渐变及机身接缝');
 }catch(error){
  if(signal.aborted)throw new Error('已取消');
  log('! 方向检测未完成：'+error.message+'，保留原版阴影');
 }finally{canvas.width=1;canvas.height=1;}
 return {normal,reverse,compensated,outer:shadows.filter(item=>!item.includes('inset'))};
}
async function prepareKindleSurface(holder,copy,scale,mode,log,signal){
 const source=holder.querySelector('.kd-device .kd-screen');
 const target=copy.querySelector('.kd-device .kd-screen');
 if(!source||!target||!mode?.compensated||mode.outer.length!==2)throw new Error('屏幕结构不符合整体渲染条件');
 const css=getComputedStyle(source);
 const width=parseFloat(css.width),height=parseFloat(css.height);
 const radius=parseFloat(css.borderTopLeftRadius);
 const w=Math.round(width*scale),h=Math.round(height*scale);
 const pad=2*scale,pw=w+pad*2,ph=h+pad*2;
 if(!(w>100&&h>100&&radius>=0&&radius<=20)||pw*ph>2700000)throw new Error('整体屏幕尺寸超出安全范围');
 const bg=css.backgroundImage,color=css.backgroundColor;
 if(!bg.includes('gradient')||!color||!CSS.supports('background-image',bg))throw new Error('无法读取原版屏幕底色渐变');
 const check=()=>{if(signal.aborted)throw new Error('已取消');};
 const physical=value=>value.replace(/-?(?:[0-9]*[.])?[0-9]+px/g,text=>String(parseFloat(text)*scale)+'px');
 const canvas=document.createElement('canvas');canvas.width=pw;canvas.height=ph;
 try{
  const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true});
  if(!ctx)throw new Error('无法建立整体屏幕画布');
  log('--- LAB 13.16 · 原版屏幕整体渲染 ---');
  log('屏幕像素：'+w+' × '+h);
  log('含接缝素材：'+pw+' × '+ph);
  log('原版纸张底色：'+color);
  log('高清圆角：'+radius*scale+' px');
  function sample(side,d){
   const offset=Math.floor(d*scale);
   const horizontal=side<2;
   const n=96;
   const x=horizontal?Math.floor((pw-n)/2):side===2?pad+offset:pad+w-1-offset;
   const y=horizontal?(side===0?pad+offset:pad+h-1-offset):Math.floor((ph-n)/2);
   const bytes=ctx.getImageData(x,y,horizontal?n:1,horizontal?1:n).data;
   let light=0,alpha=0;
   for(let i=0;i<bytes.length;i+=4){light+=(bytes[i]*299+bytes[i+1]*587+bytes[i+2]*114)/1000;alpha+=bytes[i+3];}
   return {light:light/n,alpha:alpha/n};
  }
  let accepted=false;
  for(const [label,value] of [['垂直补偿',mode.reverse],['原始方向',mode.normal]]){
   check();
   const svg=document.createElementNS(NS,'svg');
   svg.setAttribute('width',String(pw));svg.setAttribute('height',String(ph));
   const foreign=document.createElementNS(NS,'foreignObject');
   foreign.setAttribute('x','0');foreign.setAttribute('y','0');
   foreign.setAttribute('width',String(pw));foreign.setAttribute('height',String(ph));
   const host=document.createElementNS(XHTML,'div');
   host.style.cssText='display:block;position:relative;margin:0;padding:0;border:0;width:'+pw+'px;height:'+ph+'px;background:transparent;overflow:hidden;';
   const screen=document.createElementNS(XHTML,'div');
   screen.style.cssText='display:block;position:absolute;box-sizing:border-box;margin:0;padding:0;border:0;left:'+pad+'px;top:'+pad+'px;width:'+w+'px;height:'+h+'px;border-radius:'+radius*scale+'px;overflow:hidden;transform:none;';
   screen.style.backgroundColor=color;screen.style.backgroundImage=bg;
   screen.style.backgroundSize='100% 100%';screen.style.backgroundRepeat='no-repeat';
   screen.style.boxShadow=physical(value);
   if(!screen.style.boxShadow||!screen.style.backgroundImage)throw new Error('原版屏幕 CSS 解析失败');
   host.append(screen);foreign.append(host);svg.append(foreign);
   const xml=new XMLSerializer().serializeToString(svg);
   const image=await decodeExportSvg(xml,41,signal);
   check();await delay(180);check();
   if(image.naturalWidth!==pw||image.naturalHeight!==ph)throw new Error('整体屏幕解码尺寸异常');
   ctx.clearRect(0,0,pw,ph);ctx.drawImage(image,0,0,pw,ph);
   const near=[0,1,2,3].map(side=>sample(side,1.5));
   const inside=[0,1,2,3].map(side=>sample(side,18.5));
   const seam=[0,1,2,3].map(side=>sample(side,-.5));
   const losses=near.map((v,i)=>(inside[i].light-v.light)/Math.max(1,inside[i].light));
   const center=ctx.getImageData(Math.floor(pw/2),Math.floor(ph/2),1,1).data;
   const corner=ctx.getImageData(0,0,1,1).data[3];
   log(label+' · 四边亮度：'+near.map(v=>v.light.toFixed(1)).join(' / '));
   log(label+' · 四边阴影暗度：'+losses.map(v=>(v*100).toFixed(1)+'%').join(' / '));
   log(label+' · 接缝透明通道：'+seam.map(v=>v.alpha.toFixed(0)).join(' / '));
   log(label+' · 中心与外角透明通道：'+center[3]+' / '+corner);
   const valid=center[3]===255&&corner<10&&near.every(v=>v.alpha>250)&&inside.every(v=>v.alpha>250&&v.light>65)&&seam.every(v=>v.alpha>130&&v.light<65)&&losses[0]>.2&&losses[0]<.8&&losses[1]>.025&&losses[1]<.33&&losses[0]-losses[1]>.1&&losses[2]>.025&&losses[3]>.025;
   if(valid){accepted=true;log('✓ 整体屏幕方向与黑色接缝检测通过：'+label);break;}
  }
  if(!accepted)throw new Error('整体屏幕方向或接缝未通过检测');
  check();
  const blob=await timeout(new Promise((resolve,reject)=>{canvas.toBlob(value=>value?resolve(value):reject(new Error('整体屏幕编码失败')),'image/png');}),15000,'整体屏幕编码超时');
  if(blob.size>3000000)throw new Error('整体屏幕素材容量过大');
  const url=await timeout(asData(blob),8000,'整体屏幕读取超时');
  check();
  const test=new Image();
  await timeout(new Promise((resolve,reject)=>{test.onload=resolve;test.onerror=()=>reject(new Error('整体屏幕图片解码失败'));test.src=url;}),10000,'整体屏幕解码超时');
  if(test.decode)await timeout(test.decode(),8000,'整体屏幕解码超时');
  if(test.naturalWidth!==pw||test.naturalHeight!==ph)throw new Error('整体屏幕 PNG 尺寸异常');
  check();
  const layer=document.createElementNS(XHTML,'img');
  layer.setAttribute('class','kd-export-inset-image');layer.setAttribute('alt','');
  layer.setAttribute('aria-hidden','true');layer.setAttribute('draggable','false');
  layer.setAttribute('loading','eager');layer.setAttribute('decoding','sync');
  layer.setAttribute('width',String(pw));layer.setAttribute('height',String(ph));
  layer.style.cssText='display:block;position:absolute;left:-2px;top:-2px;width:calc(100% + 4px);height:calc(100% + 4px);max-width:none;max-height:none;min-width:0;min-height:0;box-sizing:border-box;margin:0;padding:0;border:0;border-radius:0;object-fit:fill;pointer-events:none;opacity:1;visibility:visible;z-index:0;mix-blend-mode:normal;transform:none;';
  layer.setAttribute('src',url);
  mode.beforeLayer=target.getAttribute('style');
  target.style.setProperty('background','transparent','important');
  target.style.setProperty('box-shadow','none','important');
  target.style.setProperty('overflow','visible','important');
  target.setAttribute('data-kd-surface','');
  target.prepend(layer);
  mode.isolated=true;mode.surface=true;
  log('整体屏幕素材容量：'+(blob.size/1024).toFixed(1)+' KB');
  log('✓ 原版底色、两层底色渐变、六层内阴影及两层外阴影已共同绘制');
  log('✓ 屏幕接缝与纸张底色共用一次原生圆角绘制');
  log('✓ 保留独立颗粒、硫酸纸、文字、环境光和四向渐变');
  return true;
 }finally{canvas.width=1;canvas.height=1;}
}
async function prepareKindleInsetLayer(holder,copy,scale,mode,log,signal){
 const source=holder.querySelector('.kd-device .kd-screen');
 const target=copy.querySelector('.kd-device .kd-screen');
 if(!source||!target||!mode?.compensated||mode.outer.length!==2)return false;
 const computed=getComputedStyle(source);
 const width=parseFloat(computed.width),height=parseFloat(computed.height);
 const w=Math.round(width*scale),h=Math.round(height*scale);
 if(!(w>100&&h>100)||w*h>2600000||w>4096||h>8192){log('! 独立阴影尺寸超出安全范围，保留原方案');return false;}

 const radius=parseFloat(computed.borderTopLeftRadius);
 if(!Number.isFinite(radius)||radius<0||radius>20)return false;
 function check(){if(signal.aborted)throw new Error('已取消');}
 function split(value){
  const result=[];let depth=0,start=0;
  for(let i=0;i<value.length;i++){
   if(value[i]==='(')depth++;
   else if(value[i]===')')depth--;
   else if(value[i]===','&&depth===0){result.push(value.slice(start,i).trim());start=i+1;}
  }
  result.push(value.slice(start).trim());return result;
 }
 function physical(value){
  const shadows=split(value).filter(item=>item.includes('inset'));
  if(shadows.length!==6)throw new Error('原版内阴影数量异常');
  return shadows.map(item=>item.replace(/-?(?:[0-9]*[.])?[0-9]+px/g,text=>String(parseFloat(text)*scale)+'px')).join(', ');
 }
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 try{
  const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true});
  if(!ctx)throw new Error('无法建立透明阴影画布');
  log('--- LAB 13.15 · 原生 CSS 独立内阴影 ---');
  log('阴影逻辑尺寸：'+width+' × '+height);
  log('阴影真实像素：'+w+' × '+h);
  log('高清圆角：'+radius*scale+' px');
  log('绘制环境：无旋转、无 zoom、无外层 viewBox');
  function alpha(side,d){
   const n=Math.min(120,Math.floor(Math.min(w,h)*.2));
   const offset=Math.floor(d*scale);
   const horizontal=side<2;
   const x=horizontal?Math.floor((w-n)/2):side===2?offset:w-1-offset;
   const y=horizontal?(side===0?offset:h-1-offset):Math.floor((h-n)/2);
   const data=ctx.getImageData(x,y,horizontal?n:1,horizontal?1:n).data;
   let sum=0;
   for(let i=3;i<data.length;i+=4)sum+=data[i];
   return Math.round(sum/(data.length/4));
  }
  let accepted=false;
  for(const [label,value] of [['原版方向',mode.normal],['垂直镜像方向',mode.reverse]]){
   check();
   const shadow=physical(value);
   const svg=document.createElementNS(NS,'svg');
   svg.setAttribute('width',String(w));svg.setAttribute('height',String(h));
   const foreign=document.createElementNS(NS,'foreignObject');
   foreign.setAttribute('width',String(w));foreign.setAttribute('height',String(h));
   foreign.setAttribute('x','0');foreign.setAttribute('y','0');
   const layer=document.createElementNS(XHTML,'div');
   layer.style.cssText='display:block;position:relative;box-sizing:border-box;width:'+w+'px;height:'+h+'px;margin:0;padding:0;border:0;overflow:hidden;background:transparent;border-radius:'+radius*scale+'px;transform:none;opacity:1;';
   layer.style.setProperty('box-shadow',shadow);
   if(!layer.style.boxShadow)throw new Error('独立 CSS 阴影解析失败');
   foreign.append(layer);svg.append(foreign);
   const xml=new XMLSerializer().serializeToString(svg);
   const image=await decodeExportSvg(xml,31,signal);
   check();await delay(160);check();
   if(image.naturalWidth!==w||image.naturalHeight!==h)throw new Error('独立阴影解码尺寸异常');
   ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
   const center=ctx.getImageData(Math.floor(w/2),Math.floor(h/2),1,1).data[3];
   const near=[0,1,2,3].map(side=>alpha(side,1.5));
   const middle=[0,1,2,3].map(side=>alpha(side,3.5));
   const far=[0,1,2,3].map(side=>alpha(side,16.5));
   log(label+' · 中心透明通道：'+center);
   log(label+' · 1.5px 上下左右浓度：'+near.join(' / '));
   log(label+' · 3.5px 上下左右浓度：'+middle.join(' / '));
   log(label+' · 16.5px 上下左右浓度：'+far.join(' / '));
   const valid=center===0&&far.every(v=>v<=4)&&near[0]>=50&&near[0]<=195&&near[1]>=5&&near[1]<=75&&near[0]-near[1]>=25&&near[2]>=5&&near[3]>=5&&near[3]>=near[2]-5&&near.every((v,i)=>v>=middle[i]-3);
   if(valid){accepted=true;log('✓ 独立阴影方向和透明区域通过检测：'+label);break;}
   log('! '+label+'未通过独立阴影检测');
  }
  if(!accepted)throw new Error('无法取得方向正确的独立 CSS 内阴影');
  check();
  const blob=await timeout(new Promise((resolve,reject)=>{
   canvas.toBlob(value=>value?resolve(value):reject(new Error('透明阴影 PNG 编码失败')),'image/png');
  }),12000,'透明阴影编码超时');
  if(blob.size>2000000)throw new Error('独立阴影素材过大');
  const url=await timeout(asData(blob),8000,'透明阴影读取超时');
  check();
  const test=new Image();
  await timeout(new Promise((resolve,reject)=>{
   test.onload=resolve;test.onerror=()=>reject(new Error('独立阴影 PNG 解码失败'));test.src=url;
  }),8000,'独立阴影图片加载超时');
  if(test.naturalWidth!==w||test.naturalHeight!==h)throw new Error('独立阴影 PNG 尺寸变化');
  check();
  if(test.decode)await timeout(test.decode(),8000,'透明阴影实体图片解码超时');
  check();
  const layer=document.createElementNS(XHTML,'img');
  layer.setAttribute('class','kd-export-inset-image');
  layer.setAttribute('alt','');
  layer.setAttribute('aria-hidden','true');
  layer.setAttribute('draggable','false');
  layer.setAttribute('loading','eager');
  layer.setAttribute('decoding','sync');
  layer.setAttribute('width',String(w));
  layer.setAttribute('height',String(h));
  layer.style.cssText='display:block;position:absolute;inset:0;left:0;top:0;width:100%;height:100%;min-width:0;min-height:0;max-width:none;max-height:none;box-sizing:border-box;margin:0;padding:0;border:0;object-fit:fill;object-position:center;pointer-events:none;user-select:none;-webkit-user-drag:none;opacity:1;visibility:visible;z-index:0;mix-blend-mode:normal;background:transparent;transform:none;';
  layer.setAttribute('src',url);
  mode.beforeLayer=target.getAttribute('style');
  try{
   target.querySelectorAll('.kd-export-inset-image').forEach(node=>node.remove());
   target.style.setProperty('box-shadow',mode.outer.join(', '),'important');
   target.prepend(layer);
   if(target.firstElementChild!==layer||!layer.getAttribute('src')?.startsWith('data:image/png'))throw new Error('透明阴影实体图片未成功插入');
   if(target.querySelectorAll('.kd-export-inset-image').length!==1)throw new Error('独立阴影图片数量异常');
   log('✓ 实体透明阴影图片已嵌入');
   log('✓ 已保留屏幕原生背景及底色渐变');
   log('✓ 实体阴影层级：0，颗粒与纸张层级：1');
   log('✓ 已停用多层 CSS 背景图片嵌入方式');
  }catch(error){
   layer.remove();
   if(mode.beforeLayer===null)target.removeAttribute('style');else target.setAttribute('style',mode.beforeLayer);
   throw error;
  }
  mode.isolated=true;
  log('独立透明阴影容量：'+(blob.size/1024).toFixed(1)+' KB');
  log('✓ 六层内阴影由原生 CSS 独立绘制');
  log('✓ 保留两层原版外阴影和四向渐变');
  log('✓ 阴影位于底色渐变之上、颗粒和硫酸纸之下');
  return true;
 }finally{canvas.width=1;canvas.height=1;}
}
async function inspectKindleEdges(holder,svg,ctx,scale,mode,log,signal,progress,wait,verify=false){
 log(verify?'--- LAB 13.16 · 成品方向保护 ---':'--- LAB 13.16 · Kindle 成品光影检测 ---');
 if(!mode||mode.outer.length!==2){log('! 原版阴影结构不符合检测条件');return;}
 const canvas=ctx.canvas,w=canvas.width,h=canvas.height;
 if(w*h>3000000){log('! 为保护手机内存，跳过大尺寸光影对照');return;}
 const screen=holder.querySelector('.kd-device .kd-screen');
 const photo=holder.querySelector('.kd-photo');
 const copy=svg.querySelector('.kd-device .kd-screen');
 const style=svg.getElementsByTagNameNS(XHTML,'style')[0];
 if(!screen||!photo||!copy||!style)throw new Error('未找到成品检测区域');
 const root=holder.getBoundingClientRect(),rect=screen.getBoundingClientRect();
 const computed=getComputedStyle(screen);
 const sw=parseFloat(computed.width),sh=parseFloat(computed.height);
 const cx=rect.left-root.left+rect.width/2,cy=rect.top-root.top+rect.height/2;
 const transform=getComputedStyle(photo).transform;
 const matrix=transform==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(transform);
 if(!(sw>90&&sh>90&&Number.isFinite(cx)&&Number.isFinite(cy)))throw new Error('屏幕测量异常');
 const angle=Math.atan2(matrix.b,matrix.a)*180/Math.PI;
 log('实测屏幕：'+sw.toFixed(3)+' × '+sh.toFixed(3)+' px');
 log('屏幕中心：'+cx.toFixed(3)+' / '+cy.toFixed(3));
 log('实测倾斜：'+angle.toFixed(4)+'deg');
 log('成品方向：'+(mode.surface?'原版屏幕整体渲染':mode.isolated?'实体 PNG · 独立原生 CSS 内阴影':mode.compensated?'三层垂直内阴影已补偿':'原版 CSS'));
 function topSeam(action){
  if(!mode.isolated||scale!==3||matrix.a<.98||Math.abs(matrix.b)>.08)return;
  const radius=parseFloat(computed.borderTopLeftRadius);
  if(!Number.isFinite(radius))return;
  const mx=(cx-matrix.c*sh/2)*scale;
  const my=(cy-matrix.d*sh/2)*scale;
  const half=(sw/2-radius-1)*matrix.a*scale;
  const slope=matrix.b/matrix.a;
  const x0=Math.ceil(mx-half),x1=Math.floor(mx+half);
  const y0=Math.floor(my-Math.abs(slope)*half)-7;
  const y1=Math.ceil(my+Math.abs(slope)*half)+7;
  const width=x1-x0+1,height=y1-y0+1;
  if(width<100||height>220||x0<0||y0<0||x1>=w||y1>=h)return;
  const image=ctx.getImageData(x0,y0,width,height);
  const bytes=image.data;
  const rows=[],bases=[];
  function index(x,y){return ((y-y0)*width+x)*4;}
  for(let x=0;x<width;x++){
   const base=Math.floor(my+(x0+x+.5-mx)*slope);
   bases.push(base);
   const row=[];
   for(let d=-5;d<=5;d++){
    const i=index(x,base+d);
    if(i<0||i+3>=bytes.length||bytes[i+3]!==255)return;
    row.push((bytes[i]*299+bytes[i+1]*587+bytes[i+2]*114)/1000);
   }
   rows.push(row);
  }
  function profile(values){return Array.from({length:11},(_,k)=>median(values.map(row=>row[k])).toFixed(1)).join(' / ');}
  if(action==='compare'){
   if(!mode.topRows||mode.topRows.length!==rows.length)return;
   const delta=rows.map((row,x)=>row.map((v,k)=>v-mode.topRows[x][k]));
   const changes=delta.map(row=>Math.max(...row.map(v=>Math.abs(v)))).sort((a,b)=>a-b);
   log('E · 关闭白色外反光后的顶部亮度：'+profile(rows));
   log('E · 与修整前顶部亮度差：'+profile(delta));
   log('白色外反光影响 P95：'+changes[Math.floor(changes.length*.95)].toFixed(2));
   return;
  }
  mode.topRows=rows;
  log('--- LAB 13.16 · 顶部接缝精检 ---');
  log('物理像素位置：-5 / -4 / -3 / -2 / -1 / 0 / 1 / 2 / 3 / 4 / 5');
  log('原始顶部亮度：'+profile(rows));
  const drops=rows.map(row=>Math.max(0,row[5]-row[6],row[6]-row[7]));
  log('顶部亮度回落超过5的列数：'+drops.filter(v=>v>5).length+' / '+width);
  log('✓ 仅检测接缝，不修改成品像素');
 }
 const depths=[-3.5,1.5,2.5,3.5,5.5,8.5,12.5,18.5,24.5,32.5];
 const names=['上','下','左','右'];
 function point(side,d,t){
  const x=side<2?(t-.5)*sw:side===2?-sw/2+d:sw/2-d;
  const y=side<2?(side===0?-sh/2+d:sh/2-d):(t-.5)*sh;
  return [Math.floor((cx+matrix.a*x+matrix.c*y)*scale),Math.floor((cy+matrix.b*x+matrix.d*y)*scale)];
 }
 const regions=names.map((name,side)=>{
  const rows=depths.map(d=>Array.from({length:61},(_,i)=>point(side,d,.2+.6*i/60)));
  const points=rows.flat();
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  const width=Math.max(...xs)-x+1,height=Math.max(...ys)-y+1;
  if(x<0||y<0||x+width>w||y+height>h)throw new Error(name+'边采样超出成品范围');
  return {name,rows,x,y,width,height};
 });
 function median(values){
  const a=values.filter(Number.isFinite).sort((a,b)=>a-b);
  if(a.length<40)throw new Error('有效采样像素不足');
  return a[Math.floor(a.length/2)];
 }
 function read(){
  return regions.map(region=>{
   const {x,y,width,height,rows}=region;
   const bytes=ctx.getImageData(x,y,width,height).data;
   return rows.map(row=>row.map(([px,py])=>{
    const i=((py-y)*width+px-x)*4;
    if(bytes[i+3]<245)return NaN;
    return (bytes[i]*299+bytes[i+1]*587+bytes[i+2]*114)/1000;
   }));
  });
 }
 function show(label,values){
  log(label);
  values.forEach((rows,i)=>log(names[i]+'：'+rows.map(row=>median(row).toFixed(1)).join(' / ')));
 }
 function difference(values,base){
  return values.map((rows,i)=>rows.map((row,j)=>row.map((value,k)=>value-base[i][j][k])));
 }
 function check(){if(signal.aborted)throw new Error('已取消');}
 check();
 const original=read();
 if(verify){
  const near=original.map(rows=>median(rows[1]));
  const inside=original.map(rows=>median(rows[6]));
  const loss=near.map((v,i)=>(inside[i]-v)/Math.max(1,inside[i]));
  log('成品 1.5px 上下左右亮度：'+near.map(v=>v.toFixed(1)).join(' / '));
  log('成品 12.5px 上下左右亮度：'+inside.map(v=>v.toFixed(1)).join(' / '));
  log('成品边缘相对暗度：'+loss.map(v=>(v*100).toFixed(1)+'%').join(' / '));
  if(inside.some(v=>v<65)){log('! 深色纸张不适用亮度方向判定');return;}
  if(loss[0]<.22||loss[0]>.78||loss[1]>.31||loss[1]<.025||loss[0]-loss[1]<.1)throw new Error('成品上下边缘未通过方向保护');
  log('✓ 最终成品上深下浅，方向保护通过');
  if(mode.isolated){
   try{topSeam('inspect');}
   catch(error){log('! 顶部接缝检测未完成：'+error.message+'，保留原有高清阴影');}
  }
  return;
 }
 log('距离边缘（逻辑 px）：'+depths.join(' / '));
 log('负数为机身，正数为屏幕内部；亮度越低越暗');
 show('A · 实际保存成品亮度',original);
 const contrast=original.map(rows=>median(rows[9])-median(rows[0]));
 log('屏幕与机身亮度差：'+contrast.map(v=>v.toFixed(1)).join(' / '));
 if(contrast.some(v=>v<35))throw new Error('屏幕边缘定位可信度不足');
 const oldStyle=copy.getAttribute('style');
 const oldCSS=style.textContent;
 const insetImage=copy.querySelector('.kd-export-inset-image');
 function restore(){
  if(oldStyle===null)copy.removeAttribute('style');else copy.setAttribute('style',oldStyle);
  style.textContent=oldCSS;
  if(insetImage&&insetImage.parentNode!==copy)copy.prepend(insetImage);
  if(mode.surface)copy.setAttribute('data-kd-surface','');
 }
 function removeInsetImage(){
  if(mode.surface)copy.removeAttribute('data-kd-surface');
  if(insetImage)insetImage.remove();
  if(mode.beforeLayer===null)copy.removeAttribute('style');else if(typeof mode.beforeLayer==='string')copy.setAttribute('style',mode.beforeLayer);
 }
 const variants=[
  {name:mode.isolated?'B · 恢复13.12补偿方案':'B · '+(mode.compensated?'恢复原版方向':'切换为补偿方向'),apply:()=>{
   if(mode.isolated)removeInsetImage();
   else copy.style.setProperty('box-shadow',mode.compensated?mode.normal:mode.reverse,'important');
  }},
  {name:mode.surface?'C · 原版底色及外阴影对照':'C · 仅关闭六层内阴影',apply:()=>{
   if(mode.isolated)removeInsetImage();
   copy.style.setProperty('box-shadow',mode.outer.join(', '),'important');
  }},
  {name:'D · 仅关闭四向渐变',apply:()=>{style.textContent=oldCSS+' .lab-export-root .kd-device .kd-screen::after{display:none!important}';}}
 ];
 if(mode.isolated&&!mode.surface&&mode.topRows&&mode.outer.length===2){
  variants.push({name:'E · 仅关闭白色外反光',seamOnly:true,apply:()=>{
   copy.style.setProperty('box-shadow',mode.outer[0],'important');
  }});
 }
 try{
  for(let i=0;i<variants.length;i++){
   check();restore();
   const variant=variants[i];
   progress('正在检测 Kindle 屏幕光影 '+(i+1)+' / '+variants.length+'…');
   variant.apply();
   let source=new XMLSerializer().serializeToString(svg);
   if(source.length>10000000)throw new Error('对照图资源超过手机检测限制');
   let image=await decodeExportSvg(source,20+i,signal);
   source='';
   check();await delay(wait);check();
   if(image.naturalWidth!==w||image.naturalHeight!==h)throw new Error('对照图解码尺寸异常');
   ctx.clearRect(0,0,w,h);
   ctx.drawImage(image,0,0,w,h);
   image=null;
   const summary=inspectCanvas(canvas);
   const coverage=summary.opaque/(Math.min(180,w)*Math.min(900,h));
   if(summary.blank||coverage<.98)throw new Error('对照图未完整绘制');
   if(variant.seamOnly){
    log('--- LAB 13.15 · 顶部外反光对照 ---');
    topSeam('compare');
    await frame();continue;
   }
   const values=read();
   const delta=difference(values,original);
   const reference=delta.map(rows=>median(rows[9].map(v=>Math.abs(v))));
   show(variant.name+' · 实际亮度',values);
   log('内部参考区变化：'+reference.map(v=>v.toFixed(1)).join(' / '));
   if(reference.some(v=>v>5)){log('! 参考区变化较大，本组结果仅供参考');}
   show(variant.name+' · 与 A 亮度差',delta);
   await frame();
  }
  log('✓ 光影对照完成，正差代表对照图更亮');
  log('✓ 对照图未写入保存文件');
 }finally{restore();}
}
async function renderPNG(holder,css,width,height,scale,log,signal,edgeProgress=null,insetPlan=null){
 const w=width*scale,h=height*scale;
 if(w*h>12500000||h>14500||w>8192){
  const suggestion=[3,2,1].find(n=>width*n*height*n<=12500000&&height*n<=14500&&width*n<=8192);
  throw new Error(suggestion?'当前图片过长，请选择 '+suggestion+'× 或更低倍率':'图片过长，请尝试固定高度并导出当前画面');
 }
 log('逻辑画布：'+width+' × '+height);
 log('高清画布：'+w+' × '+h);
 log('预计像素：'+(w*h/10000).toFixed(1)+' 万');
 const svg=document.createElementNS(NS,'svg');
 svg.setAttribute('width',String(w));svg.setAttribute('height',String(h));
 const logicalWidth=w;
 const logicalHeight=h;
 svg.style.cssText='display:block!important;width:'+w+'px!important;height:'+h+'px!important;overflow:hidden;visibility:visible;opacity:1;';
 const foreign=document.createElementNS(NS,'foreignObject');
 foreign.setAttribute('x','0');foreign.setAttribute('y','0');foreign.setAttribute('width',String(logicalWidth));foreign.setAttribute('height',String(logicalHeight));
 foreign.style.cssText='display:block;overflow:hidden;visibility:visible;opacity:1;';
 const shell=document.createElementNS(XHTML,'div');
 shell.style.cssText='display:block;width:'+logicalWidth+'px;height:'+logicalHeight+'px;margin:0;padding:0;overflow:hidden;position:relative;visibility:visible;box-sizing:border-box;-webkit-text-size-adjust:100%;text-size-adjust:100%;';
 const style=document.createElementNS(XHTML,'style');
 style.textContent=css+'\n.lab-export-root,.lab-export-root *{animation:none!important;transition:none!important;caret-color:transparent!important} .lab-export-root [hidden]{display:none!important} .lab-export-root button{outline:none!important} .lab-export-root{visibility:visible!important;transform:none!important}';
 const copy=holder.cloneNode(true);
 copy.style.visibility='visible';copy.style.opacity='1';
 copy.style.position='relative';copy.style.left='0';copy.style.top='0';
 copy.style.width=width+'px';copy.style.height='auto';
 copy.style.margin='0';copy.style.padding='0';
 const page=copy.firstElementChild;
 if(page){page.style.visibility='visible';page.style.opacity='1';page.style.width=width+'px';}
 let kindleShadowMode=null;
 if(page?.classList.contains('kd-device')){
  kindleShadowMode=await checkKindleShadows(holder,copy,scale,log,signal);
  if(insetPlan?.enabled&&kindleShadowMode?.compensated){
   try{
    insetPlan.active=insetPlan.surface?await prepareKindleSurface(holder,copy,scale,kindleShadowMode,log,signal):await prepareKindleInsetLayer(holder,copy,scale,kindleShadowMode,log,signal);
   }catch(error){
    if(signal.aborted)throw new Error('已取消');
    if(insetPlan.surface)throw error;
    log('! 独立 CSS 阴影未启用：'+error.message);
    log('✓ 保留13.12方向补偿方案');
   }
  }
  if(signal.aborted)throw new Error('已取消');
  log('✓ 已移除实验性底部替换渐变');
 }
 if(kindleShadowMode?.surface){
  style.textContent+=' .lab-export-root .kd-screen[data-kd-surface]::before,.lab-export-root .kd-screen[data-kd-surface]::after,.lab-export-root .kd-screen[data-kd-surface]>.kd-texture,.lab-export-root .kd-screen[data-kd-surface]>.kd-light,.lab-export-root .kd-screen[data-kd-surface]>.kd-reflection{border-radius:inherit!important} .lab-export-root .kd-screen[data-kd-surface]>.kd-reader{border-radius:inherit;overflow:hidden}';
 }
 const magnifier=document.createElementNS(XHTML,'div');
 magnifier.style.cssText='display:block;position:relative;left:0;top:0;width:'+width+'px;height:'+height+'px;margin:0;padding:0;overflow:hidden;box-sizing:border-box;visibility:visible;opacity:1;';
 if(scale>1)magnifier.style.setProperty('zoom',String(scale));
 magnifier.append(copy);
 shell.append(style,magnifier);foreign.append(shell);svg.append(foreign);
 log('渲染方式：'+(scale===1?'原生 1× 坐标':'HTML zoom '+scale+'×，无 SVG viewBox'));
 const xml=new XMLSerializer().serializeToString(svg);
 log('SVG 序列化长度：'+(xml.length/1000000).toFixed(2)+' M 字符');
 if(insetPlan?.active&&kindleShadowMode?.isolated){
  const count=(xml.match(/kd-export-inset-image/g)||[]).length;
  const embedded=svg.querySelector('.kd-export-inset-image');
  if(count!==1||!embedded||!embedded.getAttribute('src')?.startsWith('data:image/png'))throw new Error('实体阴影图片序列化异常');
  log('✓ SVG 内实体阴影图片数量：'+count);
  log('✓ 阴影图片内嵌地址长度：'+embedded.getAttribute('src').length+' 字符');
 }
 if(xml.length>24000000)throw new Error('字体与图片的合计体积过大，请减少图片或改用较轻量的字体');
 const probes=collectIconProbes(holder,width,height,scale);
 log('✓ SVG 成品已构建');
 log('可见互动图标检测点：'+probes.length+' 个');
 const hasEmbeddedFonts=css.includes('@font-face');
 let image=await decodeExportSvg(xml,1,signal);
 log('SVG 实际解码尺寸：'+image.naturalWidth+' × '+image.naturalHeight);
 await delay(hasEmbeddedFonts?850:450);
 if(signal.aborted)throw new Error('已取消');
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 try{
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('手机无法创建图片画布');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(image.naturalWidth!==w||image.naturalHeight!==h){
   log('! SVG 解码尺寸与目标画布不同');
  }else log('✓ SVG 与输出画布尺寸一致');
  let result=null;
  try{
   for(const wait of [0,300,700]){
    if(signal.aborted)throw new Error('已取消');
    if(wait)await delay(wait);
    ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
    result=inspectCanvas(canvas);
    if(!result.blank)break;
   }
   let missing=inspectIconProbes(ctx,probes);
   let attempt=1;
   const coverageOf=value=>value.opaque/(Math.min(180,w)*Math.min(900,h));
   while(attempt<3&&(result.blank||missing.length||coverageOf(result)<.92)){
    log('! 第 '+attempt+' 次渲染：'+(result.blank?'空白画面':missing.length?'疑似缺失 '+missing.join('、'):'覆盖率不足'));
    attempt++;
    if(signal.aborted)throw new Error('已取消');
    image=await decodeExportSvg(xml,attempt,signal);
    await delay(attempt===2?700:1100);
    for(const wait of [0,320,600]){
     if(signal.aborted)throw new Error('已取消');
     if(wait)await delay(wait);
     ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
     result=inspectCanvas(canvas);
     missing=inspectIconProbes(ctx,probes);
     if(!result.blank&&!missing.length&&coverageOf(result)>=.92)break;
    }
   }
   log('实际渲染轮次：'+attempt+' / 3');
   log('互动图标可见性：'+(probes.length-missing.length)+' / '+probes.length);
   if(missing.length){
    log('! 疑似未绘制：'+missing.join('、'));
    throw new Error('部分互动图标可能未正确绘制，已停止保存，请复制检测报告');
   }
  }catch(error){
   if(error.name==='SecurityError')throw new Error('浏览器安全策略阻止读取渲染画布');
   throw error;
  }
  log('颜色分组：'+result.colors);
  log('明暗差值：'+result.contrast+' / 255');
  log('非主背景采样像素：'+result.different);
  const sampleWidth=Math.min(180,w),sampleHeight=Math.min(900,h);
  const coverage=result.opaque/(sampleWidth*sampleHeight);
  log('画面不透明覆盖率：'+(coverage*100).toFixed(1)+'%');
  const cornerPoints=[[3,3],[w-4,3],[3,h-4],[w-4,h-4]];
  const corners=cornerPoints.map(([x,y])=>ctx.getImageData(x,y,1,1).data[3]);
  log('四角透明度：'+corners.join(' / '));
  if(coverage<.92){
   log('! 检测到大面积透明区域，可能存在渲染尺寸或坐标异常');
   if(scale>1)throw new Error('浏览器未正确渲染 '+scale+'× 画面，请尝试更低倍率');
  }
  if(result.blank)throw new Error(result.opaque?'检测到纯色空白图片，已停止保存':'检测到全透明图片，已停止保存');
  log('✓ 通过基础空白图片检测');
  if(insetPlan?.active&&kindleShadowMode?.isolated){
   await inspectKindleEdges(holder,svg,ctx,scale,kindleShadowMode,log,signal,null,0,true);
   if(signal.aborted)throw new Error('已取消');
  }
  const blob=await timeout(new Promise((resolve,reject)=>{
   canvas.toBlob(value=>value?resolve(value):reject(new Error('PNG 编码失败')),'image/png');
  }),20000,'PNG 编码超时');
  log('✓ PNG 已生成：'+w+' × '+h);
  if(page?.classList.contains('kd-device')){
   log('最终保存路径：'+(kindleShadowMode?.surface?'13.16 原版屏幕整体渲染':kindleShadowMode?.isolated?'13.14 实体高清透明阴影':kindleShadowMode?.compensated?'13.12 兼容方向补偿':'原版 CSS 阴影'));
  }
  if(edgeProgress&&page?.classList.contains('kd-device')){
   image=null;
   try{
    if(xml.length>10000000)log('! 资源较大，已跳过成品光影对照');
    else await inspectKindleEdges(holder,svg,ctx,scale,kindleShadowMode,log,signal,edgeProgress,hasEmbeddedFonts?850:450);
   }catch(error){
    if(signal.aborted)throw new Error('已取消');
    log('! 光影检测未完成：'+error.message);
    log('✓ 已保留检测前生成的 PNG');
   }
   if(signal.aborted)throw new Error('已取消');
  }
  return {blob,width:w,height:h};
 }finally{canvas.width=1;canvas.height=1;}
}
export async function capture({paper,template,data,full,log,progress,signal,multiplier=3,edgeTest=false,surfaceTest=false}){
 const original=paper.firstElementChild;
 if(!original)throw new Error('没有找到成品');
 const width=template.width;
 const fixed=!!original.querySelector('[data-page-scroll]');
 const scroll=original.querySelector('[data-page-scroll]');
 const scale=[1,2,3].includes(Number(multiplier))?Number(multiplier):1;
 log('导出方式：本地高清渲染与按需字体嵌入');
 log('清晰度：'+scale+'×');
 if(template.id==='kindle'){
  log('Kindle 导出内核：LAB 13.16');
  log('整体屏幕渲染：'+(surfaceTest?'开启':'关闭'));
  log('成品光影检测：'+(edgeTest?'开启':'关闭'));
  log('缩放方案：'+(scale===1?'原生 1×':'HTML zoom '+scale+'×'));
  log('材质方案：'+(surfaceTest?'整体屏幕与原版纸张分层':'独立透明内阴影'));
  log('纸张参数：'+data.texture+' · '+data.opacity+'% · '+data.paper);
  log('屏幕颗粒：'+data.screenGrain+'% · 机身磨砂：'+data.shellGrain+'%');
  log('环境光：'+data.light+'% · 反射：'+data.reflection+'%');
  log('设备倾斜：'+data.tilt+'deg');
 }
 if(scale>1&&(!globalThis.CSS||!CSS.supports('zoom','2')))throw new Error('当前浏览器不支持高清缩放，请选择 1×');
 log('模板：'+template.name);
 log('模式：'+(full?'完整长图':'当前画面'));
 log('页面：'+(fixed?'固定高度':'适应内容'));
 log('画布宽度：'+width+' px');
 log('工作室显示比例：'+Math.round(original.getBoundingClientRect().width/width*100)+'%');
 if(scroll)log('内部滚动：'+Math.round(scroll.scrollTop)+' px');
 log('字体：'+(data.font||'system'));
 progress('正在检测浏览器绘制能力…');
 const diagnostics=await checkCapabilities(log,signal);
 if(!diagnostics.canvas||!diagnostics.svg)throw new Error('浏览器基础绘制检测失败');
 if(!diagnostics.html||!diagnostics.text)log('! 当前浏览器的 SVG 内嵌 HTML 渲染可能受限');
 if(!diagnostics.png)log('! 当前浏览器的内嵌 PNG 绘制可能受限');
 progress('正在准备字体与资源…');
 const fontCSS=await prepareExportFonts({
  root:original,key:data.font||'system',log,progress,signal
 });
 if(signal.aborted)throw new Error('已取消');
 if(template.id==='kindle'){
  log('--- Kindle 专属字体排版检查 ---');
  log('✓ 当前作品所需字体已完成精确准备');
  if(document.fonts){
   log('文档字体队列状态：'+document.fonts.status);
   try{
    const pending=Array.from(document.fonts).filter(face=>face.status==='loading');
    const failed=Array.from(document.fonts).filter(face=>face.status==='error');
    const describe=face=>face.family+' · '+face.weight;
    const pendingNames=[...new Set(pending.map(describe))];
    const failedNames=[...new Set(failed.map(describe))];
    log('文档其他待处理字体声明：'+pending.length+' 条');
    if(pendingNames.length)log('· 仍在加载：'+pendingNames.slice(0,10).join('、'));
    if(failedNames.length)log('· 文档中已有失败记录：'+failedNames.slice(0,10).join('、'));
   }catch(error){log('· 当前浏览器无法枚举字体队列');}
  }
  progress('正在确认 Kindle 文字排版…');
  await frame();
  if(signal.aborted)throw new Error('已取消');
  const reader=original.querySelector('.kd-reader');
  const body=original.querySelector('.kd-body');
  if(!reader||!body)throw new Error('没有找到 Kindle 阅读区域');
  const initialWidth=reader.offsetWidth;
  if(!initialWidth||!original.offsetHeight)throw new Error('Kindle 阅读区域尺寸尚未就绪');
  let previous='',stable=0;
  for(let i=0;i<10;i++){
   if(signal.aborted)throw new Error('已取消');
   await frame();
   const geometry=[original.offsetWidth,original.offsetHeight,reader.offsetWidth,reader.offsetHeight,body.offsetWidth,body.offsetHeight,body.scrollHeight].join('/');
   if(geometry===previous)stable++;else stable=0;
   previous=geometry;
   if(stable>=2)break;
  }
  if(signal.aborted)throw new Error('已取消');
  if(stable<2)throw new Error('Kindle 文字布局仍在变化，请等待页面稳定后重试');
  log('✓ Kindle 文字布局已稳定');
  log('正文区域：'+body.offsetWidth+' × '+body.offsetHeight+' px');
  log('✓ 使用当前作品精确字体结果，不重复等待全局字体队列');
 }else if(document.fonts){
  const readyTask=document.fonts.ready;
  try{
   await timeout(readyTask,10000,'字体加载超时');
  }catch(error){
   if(signal.aborted)throw new Error('已取消');
   if(error.message!=='字体加载超时')throw error;
   log('! 浏览器字体队列等待超过 10 秒，继续等待');
   progress('正在等待浏览器完成字体排版…');
   await timeout(readyTask,20000,'浏览器字体排版超时，请稍后重试');
  }
  if(signal.aborted)throw new Error('已取消');
  log('✓ 浏览器字体加载队列已完成');
 }
 await frame();
 const translationArt=original.querySelector('img[data-translate-asset]');
 if(translationArt){
  progress('正在准备翻译原版素材…');
  const loaded=await timeout(translationArt.rabbitTranslateReady||Promise.resolve(false),18000,'翻译底部素材加载超时');
  if(!loaded)throw new Error('翻译底部仓库素材加载失败，请等待部署完成后刷新重试');
  log('✓ 苹果翻译底部仓库素材已加载：'+translationArt.dataset.translateAsset);
 }
 const pieces=Array.from(original.querySelectorAll('img[data-asset-icon]')).filter(img=>!img.closest('[hidden]'));
 if(pieces.length){
  progress('正在准备独立互动图标…');
  await timeout(Promise.all(pieces.map(img=>img.rabbitAssetReady||Promise.resolve(false))),18000,'独立图标准备超时');
  const failedPieces=pieces.filter(img=>img.dataset.assetStatus!=='ready'||!img.naturalWidth);
  log('独立互动图标：'+(pieces.length-failedPieces.length)+' / '+pieces.length);
  if(failedPieces.length){
   failedPieces.forEach(img=>log('× '+img.dataset.assetIcon+'：'+(img.title||'未准备完成')));
   throw new Error('部分原版图标未准备完成');
  }
  await frame();
 }
 const originalImgs=Array.from(original.querySelectorAll('img'));
 await Promise.allSettled(originalImgs.map(img=>timeout(img.decode?img.decode():Promise.resolve(),8000,'图片加载超时')));
 if(signal.aborted)throw new Error('已取消');
 const clone=prepareClone(original,full);
 const {host,holder}=createStage(width,clone);
 try{
  const baseCSS=readStyles(log,template.id,template.exportStyles);
  const css=fontCSS?fontCSS+'\n'+baseCSS:baseCSS;
  if(fontCSS)log('✓ 字体声明已加入成品 SVG 样式');
  const imgs=Array.from(clone.querySelectorAll('img'));
  const cache=new Map();let ok=0,failed=0,skipped=0;
  const jobs=[];
  for(let i=0;i<imgs.length;i++){
   const img=imgs[i];const source=originalImgs[i];
   const name=imageName(img,i);
   const src=source?.currentSrc||source?.getAttribute('src')||img.getAttribute('src')||'';
   if(img.parentElement?.closest('[hidden]')||(source&&!source.getClientRects().length&&!source.parentElement?.classList.contains('tw-asset-missing')&&!source.parentElement?.classList.contains('rn-missing'))){
    img.removeAttribute('src');img.removeAttribute('srcset');skipped++;continue;
   }
   jobs.push({img,source,name,src});
  }
  log('待检查图片：'+jobs.length+' 张');
  let cursor=0,done=0;
  async function worker(){
   while(cursor<jobs.length){
    if(signal.aborted)return;
    const {img,source,name,src}=jobs[cursor++];
    try{
     if(!src)throw new Error('没有图片地址');
     if(!cache.has(src))cache.set(src,embedImage(src));
     const embedded=await cache.get(src);
     if(signal.aborted)return;
     img.removeAttribute('srcset');img.removeAttribute('crossorigin');
     img.loading='eager';img.decoding='sync';
     img.removeAttribute('sizes');img.src=embedded;
     if(img.decode)await timeout(img.decode(),8000,'图片解码超时');
     if(!img.naturalWidth)throw new Error('图片尺寸无效');
     if(source?.hidden&&source.parentElement?.matches('.tw-asset-missing,.rn-missing'))throw new Error('原页面素材加载失败，请刷新后再试');
     const size=img.naturalWidth+'×'+img.naturalHeight;
     const shown=(source?.offsetWidth||img.offsetWidth)+'×'+(source?.offsetHeight||img.offsetHeight);
     log('✓ '+name+' '+size+' → '+shown);ok++;
    }catch(error){
     failed++;log('× '+name+'：'+error.message+' ['+resourceLabel(src)+']');
    }finally{done++;progress('正在嵌入素材 '+done+' / '+jobs.length);}
   }
  }
  await Promise.all([worker(),worker(),worker()]);
  if(signal.aborted)throw new Error('已取消');
  log('素材：成功 '+ok+'，失败 '+failed+'，隐藏 '+skipped);
  if(failed){
   if(template.id==='translate')throw new Error('翻译原版素材嵌入失败，请刷新后重试或复制检测报告');
   throw new Error('有 '+failed+' 张素材未能嵌入，请复制检测报告');
  }
  progress('正在确认图片解码状态…');
  await Promise.all(jobs.map(async({img,name})=>{
   if(signal.aborted)throw new Error('已取消');
   if(img.decode){
    try{await timeout(img.decode(),8000,'图片解码超时');}
    catch{if(!img.complete||!img.naturalWidth)throw new Error(name+' 二次解码失败');}
   }
   if(!img.complete||!img.naturalWidth)throw new Error(name+' 尚未完成加载');
  }));
  log('✓ 嵌入图片二次解码检查：'+jobs.length+' 张');
  await frame();await delay(100);
  await frame();await frame();
  if(typeof template.prepareExport==='function'){
   if(template.id==='kindle')progress('正在准备原版机身与屏幕边缘…');
   await template.prepareExport(clone,{full,scale,data,signal,log,original});
   await frame();
   log('✓ 已重新计算模板专属排版与遮罩');
  }
  const height=measure(clone);
  if(!height||height<1)throw new Error('无法取得成品高度');
  log('成品尺寸：'+width+' × '+height);
  log('预计输出：'+width*scale+' × '+height*scale);
  const masks=Array.from(clone.querySelectorAll('*')).filter(n=>n.style?.maskImage||n.style?.webkitMaskImage).length;
  if(masks)log('保留图片遮罩：'+masks+' 个');
  if(clone.classList.contains('dark'))log('保留深色主题与滤镜');
  progress('正在生成 '+scale+'× 高清 PNG…');
  const edgeProgress=edgeTest&&template.id==='kindle'&&!full&&fixed&&scale===3&&clone.classList.contains('kd-device')?progress:null;
  const insetPlan={enabled:template.id==='kindle'&&!full&&fixed&&scale===3&&clone.classList.contains('kd-device')&&width*height*scale*scale<=3000000&&css.length<4000000,active:false};
  if(surfaceTest&&insetPlan.enabled){
   const trial={...insetPlan,surface:true};
   try{
    progress('正在绘制 Kindle 原版完整屏幕…');
    return await renderPNG(holder,css,width,height,scale,log,signal,edgeProgress,trial);
   }catch(error){
    if(signal.aborted)throw new Error('已取消');
    log('! 整体屏幕渲染未通过：'+error.message);
    log('正在恢复13.14高清透明阴影…');
    progress('正在恢复兼容的高清屏幕…');
    await frame();await delay(100);
   }
  }else if(surfaceTest){log('! 当前尺寸不适用整体屏幕方案，保留兼容路径');}
  try{
   return await renderPNG(holder,css,width,height,scale,log,signal,edgeProgress,insetPlan);
  }catch(error){
   if(signal.aborted)throw new Error('已取消');
   if(!insetPlan.active)throw error;
   log('! 独立阴影成品未通过保护：'+error.message);
   log('正在自动恢复13.12稳定导出方案…');
   progress('正在恢复兼容的屏幕光影…');
   await frame();await delay(100);
   if(signal.aborted)throw new Error('已取消');
   return await renderPNG(holder,css,width,height,scale,log,signal,edgeProgress,null);
  }
 }finally{host.remove();}
}
