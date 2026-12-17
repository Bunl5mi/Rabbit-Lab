import {squirclePath} from '../../studio/core/squircle.js';
import {ensureFont} from '../../studio/core/fonts.js';
const starPath='M11.334 3.549c.21-.645 1.122-.645 1.332 0L14.2 8.272a.7.7 0 0 0 .666.483h4.966c.678 0 .96.868.411 1.267l-4.017 2.918a.7.7 0 0 0-.254.783l1.534 4.723c.21.645-.529 1.18-1.077.782l-4.017-2.918a.7.7 0 0 0-.823 0L7.57 19.228c-.548.399-1.287-.137-1.077-.782l1.534-4.723a.7.7 0 0 0-.254-.783l-4.017-2.918c-.549-.399-.267-1.267.411-1.267h4.966a.7.7 0 0 0 .666-.483z';
const starsSVG=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 24' aria-hidden='true'>${[0,24,48,72,96].map(x=>`<svg x='${x}' y='0' width='24' height='24' viewBox='2 2 20 20'><path fill='currentColor' d='${starPath}'/></svg>`).join('')}</svg>`;
export function stars(fill,label){
 const box=document.createElement('div');box.className='db-stars';
 box.setAttribute('role','img');box.setAttribute('aria-label',label);
 box.style.setProperty('--db-fill',Math.min(100,Math.max(0,fill))+'%');
 box.innerHTML=`<div class='db-star-base'>${starsSVG}</div><div class='db-star-fill'>${starsSVG}</div>`;
 return box;
}
let brandCache='',brandVersion=0,started=false;
function drawBrand(){
 const canvas=document.createElement('canvas');
 const ratio=6;canvas.width=91*ratio;canvas.height=35*ratio;
 const ctx=canvas.getContext('2d');
 if(!ctx)return '';
 ctx.scale(ratio,ratio);
 ctx.save();ctx.translate(0,.5);
 ctx.fillStyle='#fff';ctx.fill(new Path2D(squirclePath(34,34,6,.7)));
 ctx.globalCompositeOperation='destination-out';
 ctx.textAlign='center';ctx.textBaseline='alphabetic';
 ctx.font='700 24.5px '+ensureFont('nowar');ctx.fillText('豆',17,25.5);
 ctx.restore();ctx.save();ctx.translate(41,0);
 ctx.font='700 23px '+ensureFont('nowar');ctx.fillStyle='#fff';
 ctx.textAlign='left';ctx.textBaseline='alphabetic';
 const width=ctx.measureText('豆瓣').width;
 if(width>0)ctx.scale(48/width,1);
 ctx.fillText('豆瓣',0,25.5);ctx.restore();
 const output=canvas.toDataURL('image/png');canvas.width=1;canvas.height=1;
 return output;
}
function redrawBrand(){
 try{
  const output=drawBrand();if(!output)return;
  brandCache=output;brandVersion++;
  document.querySelectorAll('#paper .db-brand-img').forEach(img=>{if(img.getAttribute('src')!==output)img.src=output;});
 }catch{}
}
function startBrand(){
 if(started)return;started=true;
 ensureFont('nowar');redrawBrand();
 if(document.fonts){
  document.fonts.ready.then(redrawBrand);
  document.fonts.addEventListener('loadingdone',redrawBrand);
  const load=()=>document.fonts.load('700 24px '+ensureFont('nowar'),'豆瓣').then(redrawBrand).catch(()=>{});
  load();setTimeout(load,1200);setTimeout(load,3500);
 }
}
export function brand(){
 startBrand();
 const row=document.createElement('div');row.className='db-brand';
 if(brandCache){
  const image=document.createElement('img');image.className='db-brand-img';image.alt='豆瓣';image.draggable=false;image.src=brandCache;image.dataset.brandVersion=String(brandVersion);row.append(image);
 }else{row.textContent='豆瓣';}
 return row;
}
