export function createImageViewer(view,image,resetButton){
 let scale=1,base=1,pinch=null,lastTap=null,start=null,lastZoom=0;
 const zoomValue=resetButton.querySelector('.re-zoom-value')||resetButton;
 const space=image.parentElement;
 function imageTop(){
  if(!image.isConnected||!view.clientHeight)return 0;
  const rect=image.getBoundingClientRect();
  return Math.max(0,rect.top-view.getBoundingClientRect().top+view.scrollTop);
 }
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 function point(x,y){
  const rect=view.getBoundingClientRect();
  return {x:x-rect.left,y:y-rect.top};
 }
 function update(){
  const width=base*scale;
  image.style.width=width.toFixed(2)+'px';
  if(space?.classList.contains('re-image-space'))space.style.width=width.toFixed(2)+'px';
  zoomValue.textContent=Math.round(scale*100)+'%';
  resetButton.setAttribute('aria-label','恢复图片显示比例，当前 '+Math.round(scale*100)+'%');
 }
 function reset(){
  pinch=null;lastTap=null;start=null;scale=1;
  base=Math.max(1,view.clientWidth);
  update();view.scrollLeft=0;view.scrollTop=0;
 }
 function zoomTo(value,x,y){
  const next=clamp(value,1,5);
  const ratio=next/scale;
  const p=point(x,y);
  const left=(view.scrollLeft+p.x)*ratio-p.x;
  const top=(view.scrollTop+p.y-imageTop())*ratio-p.y;
  scale=next;update();view.scrollLeft=left;view.scrollTop=top+imageTop();
 }
 function toggle(x,y){
  lastZoom=Date.now();
  zoomTo(scale>1.05?1:2.5,x,y);
 }
 view.addEventListener('touchstart',e=>{
  if(e.touches.length===2){
   const [a,b]=e.touches;
   const p=point((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
   pinch={distance:Math.max(1,distance(a,b)),scale,x:(view.scrollLeft+p.x)/scale,y:(view.scrollTop+p.y-imageTop())/scale};
   start=null;lastTap=null;
   if(e.cancelable)e.preventDefault();
  }else if(e.touches.length===1){
   const t=e.touches[0];start={x:t.clientX,y:t.clientY,time:Date.now(),moved:false};
  }else{start=null;lastTap=null;}
 },{passive:false});
 view.addEventListener('touchmove',e=>{
  if(pinch&&e.touches.length===2){
   if(e.cancelable)e.preventDefault();
   const [a,b]=e.touches;
   const p=point((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
   scale=clamp(pinch.scale*distance(a,b)/pinch.distance,1,5);
   update();
   view.scrollLeft=pinch.x*scale-p.x;view.scrollTop=pinch.y*scale-p.y+imageTop();
  }else if(start&&e.touches.length===1){
   const t=e.touches[0];
   if(Math.hypot(t.clientX-start.x,t.clientY-start.y)>8)start.moved=true;
  }
 },{passive:false});
 view.addEventListener('touchend',e=>{
  if(pinch){
   if(e.touches.length<2){pinch=null;start=null;lastTap=null;}
   return;
  }
  if(e.touches.length||!start)return;
  const tap=start;start=null;
  if(tap.moved||Date.now()-tap.time>280){lastTap=null;return;}
  const now=Date.now();
  if(lastTap&&now-lastTap.time<320&&Math.hypot(tap.x-lastTap.x,tap.y-lastTap.y)<30){
   if(e.cancelable)e.preventDefault();
   lastTap=null;toggle(tap.x,tap.y);
  }else lastTap={x:tap.x,y:tap.y,time:now};
 },{passive:false});
 view.addEventListener('touchcancel',()=>{pinch=null;start=null;lastTap=null;},{passive:true});
 view.addEventListener('dblclick',e=>{
  e.preventDefault();if(Date.now()-lastZoom<500)return;toggle(e.clientX,e.clientY);
 });
 view.addEventListener('gesturestart',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
 view.addEventListener('gesturechange',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
 resetButton.onclick=reset;
 let observer=null;
 if(window.ResizeObserver){
  observer=new ResizeObserver(()=>{
   if(!view.clientWidth||Math.abs(view.clientWidth-base)<1)return;
   const before=base;
   const left=view.scrollLeft,top=view.scrollTop;
   base=view.clientWidth;update();
   view.scrollLeft=left*base/before;view.scrollTop=top*base/before;
  });
  observer.observe(view);
 }
 return {reset,destroy(){observer?.disconnect();}};
}
