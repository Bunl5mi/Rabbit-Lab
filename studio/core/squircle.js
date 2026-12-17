const cache=new WeakMap();
const rad=deg=>deg*Math.PI/180;

export function squirclePath(width,height,radius=10,smoothing=.8){
 const budget=Math.min(width,height)/2;
 const r=Math.max(.1,Math.min(radius,budget));
 const s=Math.max(0,Math.min(smoothing,1,budget/r-1));
 const p=Math.min((1+s)*r,budget);
 const measure=90*(1-s);
 const arc=Math.sin(rad(measure)/2)*r*Math.SQRT2;
 const distance=r*Math.tan(rad((90-measure)/2)/2);
 const c=distance*Math.cos(rad(45*s));
 const d=c*Math.tan(rad(45*s));
 const b=(p-arc-c-d)/3,a=2*b;
 const q=p-a,t=p-a-b,u=p-a-b-c;
 const w=width,h=height;
 const curve=(x,y)=>s<1?`a ${r} ${r} 0 0 1 ${x} ${y}`:'';
 return [
  `M ${w-p} 0`,
  `C ${w-q} 0 ${w-t} 0 ${w-u} ${d}`,
  curve(arc,arc),
  `C ${w} ${t} ${w} ${q} ${w} ${p}`,
  `L ${w} ${h-p}`,
  `C ${w} ${h-q} ${w} ${h-t} ${w-d} ${h-u}`,
  curve(-arc,arc),
  `C ${w-t} ${h} ${w-q} ${h} ${w-p} ${h}`,
  `L ${p} ${h}`,
  `C ${q} ${h} ${t} ${h} ${u} ${h-d}`,
  curve(-arc,-arc),
  `C 0 ${h-t} 0 ${h-q} 0 ${h-p}`,
  `L 0 ${p}`,
  `C 0 ${q} 0 ${t} ${d} ${u}`,
  curve(arc,-arc),
  `C ${t} 0 ${q} 0 ${p} 0 Z`
 ].join(' ');
}

export function applySquircle(element,radius=10,smoothing=.8){
 if(!element)return;
 const width=element.offsetWidth,height=element.offsetHeight;
 if(!width||!height)return;
 const key=[width,height,radius,smoothing].join('|');
 if(cache.get(element)===key)return;
 const path=squirclePath(width,height,radius,smoothing);
 const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='none'><path d='${path}' fill='black'/></svg>`;
 const mask='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
 if(!globalThis.CSS||(!CSS.supports('mask-image',mask)&&!CSS.supports('-webkit-mask-image',mask)))return;
 cache.set(element,key);
 element.style.webkitMaskImage=mask;
 element.style.maskImage=mask;
 element.style.webkitMaskSize='100% 100%';
 element.style.maskSize='100% 100%';
 element.style.webkitMaskRepeat='no-repeat';
 element.style.maskRepeat='no-repeat';
 element.style.borderRadius='0';
}
