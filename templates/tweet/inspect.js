import {tweetAssets} from './assets.js';

const assets=[
 ['主推文 · 浅色',tweetAssets.actions.light,5,false],
 ['主推文 · 深色',tweetAssets.actions.dark,5,true],
 ['评论区 · 浅色',tweetAssets.comments.light,6,false],
 ['评论区 · 深色',tweetAssets.comments.dark,6,true],
 ['评价翻译 · 浅色',tweetAssets.rate.light,2,false],
 ['评价翻译 · 深色',tweetAssets.rate.dark,2,true],
 ['订阅按钮',tweetAssets.subscribe,1,false]
];
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function groups(values,gap){
 const list=[];
 for(const value of values){
  const last=list[list.length-1];
  if(!last||value-last[1]>gap+1)list.push([value,value]);else last[1]=value;
 }
 return list;
}
function load(src){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  const timer=setTimeout(()=>reject(new Error('图片加载超时')),15000);
  img.onload=()=>{clearTimeout(timer);resolve(img);};
  img.onerror=()=>{clearTimeout(timer);reject(new Error('图片加载失败'));};
  img.src=src;
 });
}
function analyze(img,expected,dark){
 const w=img.naturalWidth,h=img.naturalHeight;
 if(!w||!h||w*h>6000000)throw new Error('素材尺寸超出分析范围');
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw new Error('无法创建检测画布');
 ctx.drawImage(img,0,0);
 const pixels=ctx.getImageData(0,0,w,h).data;
 const background=dark?0:255;
 const colors=new Map();let transparent=0;
 function rgb(i){
  const alpha=pixels[i+3]/255;
  return [0,1,2].map(k=>Math.round(pixels[i+k]*alpha+background*(1-alpha)));
 }
 const step=Math.max(1,Math.floor(Math.max(w,h)/1200));
 for(let y=0;y<h;y+=step){
  for(let x=0;x<w;x+=step){
   if(x>2&&x<w-3&&y>2&&y<h-3)continue;
   const i=(y*w+x)*4;
   const c=rgb(i);const key=c.map(v=>Math.round(v/8)*8).join(',');
   const entry=colors.get(key)||{count:0,sum:[0,0,0]};
   entry.count++;for(let k=0;k<3;k++)entry.sum[k]+=c[k];colors.set(key,entry);
  }
 }
 const dominant=Array.from(colors.values()).sort((a,b)=>b.count-a.count)[0];
 const bg=dominant?dominant.sum.map(v=>Math.round(v/dominant.count)):[background,background,background];
 const mask=new Uint8Array(w*h);const rows=new Uint32Array(h);
 let visible=0;
 for(let p=0;p<w*h;p++){
  const i=p*4;const alpha=pixels[i+3]/255;
  if(alpha<.04)transparent++;
  const diff=Math.max(...[0,1,2].map(k=>Math.abs(pixels[i+k]*alpha+background*(1-alpha)-bg[k])));
  if(diff>30&&alpha>.08){mask[p]=1;rows[Math.floor(p/w)]++;visible++;}
 }
 const ys=[];
 for(let y=0;y<h;y++)if(rows[y]>=1&&(expected===1||rows[y]<w*.76))ys.push(y);
 const bands=groups(ys,Math.max(1,Math.round(w*.002))).filter(([a,b])=>b-a+1>=Math.max(2,w*.006));
 const score=([a,b])=>{let sum=0;for(let y=a;y<=b;y++)sum+=rows[y];return sum;};
 bands.sort((a,b)=>score(b)-score(a));
 const band=bands[0]||[0,h-1];
 const xs=[];
 for(let x=0;x<w;x++){
  let count=0;
  for(let y=band[0];y<=band[1];y++)count+=mask[y*w+x];
  if(count>=1)xs.push(x);
 }
 let segments=groups(xs,0).filter(([a,b])=>b-a+1>=Math.max(1,w*.001));
 if(segments.length>expected){
  const gaps=[];
  for(let i=1;i<segments.length;i++)gaps.push({index:i,size:segments[i][0]-segments[i-1][1]-1});
  const split=new Set(gaps.sort((a,b)=>b.size-a.size).slice(0,expected-1).map(g=>g.index));
  const merged=[];
  segments.forEach(([a,b],i)=>{if(!i||split.has(i))merged.push([a,b]);else merged[merged.length-1][1]=b;});
  segments=merged;
 }
 const boxes=[];
 for(const [x0,x1] of segments){
  let minY=h,maxY=-1,total=0,sx=0,sy=0;
  for(let y=band[0];y<=band[1];y++){
   for(let x=x0;x<=x1;x++){
    if(!mask[y*w+x])continue;
    minY=Math.min(minY,y);maxY=Math.max(maxY,y);total++;sx+=x+.5;sy+=y+.5;
   }
  }
  if(!total)continue;
  const pad=Math.max(1,Math.round(w*.001));
  const left=Math.max(0,x0-pad),top=Math.max(0,minY-pad),right=Math.min(w,x1+1+pad),bottom=Math.min(h,maxY+1+pad);
  boxes.push({x:left,y:top,w:right-left,h:bottom-top,cx:Number((sx/total).toFixed(2)),cy:Number((sy/total).toFixed(2)),mid:Number(((minY+maxY+1)/2).toFixed(2))});
 }
 const overview=document.createElement('canvas');overview.width=w;overview.height=h;
 const out=overview.getContext('2d');
 out.fillStyle=dark?'#000':'#fff';out.fillRect(0,0,w,h);out.drawImage(img,0,0);
 out.lineWidth=Math.max(1,w/750);out.strokeStyle='#ec5687';
 for(const box of boxes){out.strokeRect(box.x,box.y,box.w,box.h);}
 const crops=[];
 for(const box of boxes){
  const crop=document.createElement('canvas');crop.width=box.w;crop.height=box.h;
  crop.getContext('2d').drawImage(img,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
  crops.push(crop.toDataURL('image/png'));crop.width=1;crop.height=1;
 }
 const preview=overview.toDataURL('image/png');
 canvas.width=1;canvas.height=1;overview.width=1;overview.height=1;
 return {w,h,bg,transparent:Math.round(transparent/(w*h)*1000)/10,visible,band,boxes,preview,crops};
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);return true;}catch{}
 const input=document.createElement('textarea');input.value=text;input.style.cssText='position:fixed;left:-9999px;top:0;font-size:16px;';document.body.append(input);input.select();
 let ok=false;try{ok=document.execCommand('copy');}catch{}input.remove();return ok;
}
export function openAssetInspector(){
 if(document.getElementById('rabbit-inspector'))return;
 if(!document.getElementById('rabbit-inspector-css')){
  const css=node('link');css.id='rabbit-inspector-css';css.rel='stylesheet';css.href=new URL('./inspect.css',import.meta.url).href;document.head.append(css);
 }
 const dialog=node('dialog','ri-dialog');dialog.id='rabbit-inspector';
 const box=node('div','ri-box');const header=node('div','ri-head');
 const close=node('button','','×');close.type='button';close.setAttribute('aria-label','关闭素材分析');
 const title=node('strong','','原版素材分析');const badge=node('span','','LAB');header.append(close,title,badge);
 const body=node('div','ri-body');const status=node('p','ri-status','正在准备素材…');
 const list=node('div','ri-list');const output=node('pre','ri-report');output.hidden=true;
 const actions=node('div','ri-actions');const copyBtn=node('button','','复制分析报告');copyBtn.type='button';copyBtn.disabled=true;
 const showBtn=node('button','','查看数据');showBtn.type='button';showBtn.disabled=true;
 actions.append(showBtn,copyBtn);body.append(status,list,output);box.append(header,body,actions);dialog.append(box);document.body.append(dialog);
 let closed=false;
 function dispose(){if(closed)return;closed=true;if(dialog.open)dialog.close();dialog.remove();}
 close.onclick=dispose;dialog.oncancel=e=>{e.preventDefault();dispose();};dialog.onclick=e=>{if(e.target===dialog)dispose();};
 const lines=['Rabbit LAB · 原版素材像素分析','坐标格式：x,y,w,h,质量中心X,质量中心Y,边界中心Y'];
 const report=()=>lines.join('\n');
 showBtn.onclick=()=>{output.hidden=!output.hidden;list.hidden=!output.hidden;showBtn.textContent=output.hidden?'查看数据':'查看图标';body.scrollTop=0;};
 copyBtn.onclick=async()=>{const ok=await copy(report());copyBtn.textContent=ok?'已复制':'请长按数据复制';if(!ok){output.hidden=false;list.hidden=true;}setTimeout(()=>{copyBtn.textContent='复制分析报告';},1600);};
 dialog.showModal();
 async function run(){
  let success=0;
  for(let i=0;i<assets.length;i++){
   if(closed)return;
   const [name,src,expected,dark]=assets[i];
   status.textContent='正在分析 '+(i+1)+' / '+assets.length;
   const card=node('section','ri-card');card.append(node('strong','ri-title',name));list.append(card);
   try{
    const img=await load(src);if(closed)return;
    const result=analyze(img,expected,dark);
    const {w,h,bg,transparent,band,boxes}=result;
    lines.push('',name+' | '+w+'×'+h+' | 背景 '+bg.join(',')+' | 透明 '+transparent+'%');
    lines.push('图标行 '+band.join('–')+' | 检测 '+boxes.length+'/'+expected);
    boxes.forEach((b,j)=>lines.push((j+1)+': '+[b.x,b.y,b.w,b.h,b.cx,b.cy,b.mid].join(',')));
    const summary=node('p','ri-meta',w+' × '+h+' px · 识别 '+boxes.length+' / '+expected+' · 透明 '+transparent+'%');card.append(summary);
    const original=node('img','ri-original');original.src=result.preview;original.alt=name+'边界分析';card.append(original);
    const row=node('div','ri-crops'+(dark?' dark':''));
    for(const src of result.crops){const slot=node('div','ri-icon');const icon=node('img');icon.src=src;icon.alt='提取图标';slot.append(icon);row.append(slot);}
    card.append(row);
    if(boxes.length!==expected)card.append(node('p','ri-warning','识别数量异常，需要检查原图边界。'));
    if(boxes.length===expected)success++;
   }catch(error){lines.push('',name+'：'+error.message);card.append(node('p','ri-warning',error.message));}
   await new Promise(resolve=>setTimeout(resolve,30));
  }
  if(closed)return;
  status.textContent='完成 '+success+' / '+assets.length+' 组数量匹配，请检查粉色边框和单独图标是否完整。';
  lines.push('','识别数量匹配：'+success+'/'+assets.length);
  output.textContent=report();copyBtn.disabled=false;showBtn.disabled=false;
 }
 run().catch(error=>{status.textContent='分析失败：'+error.message;});
}
