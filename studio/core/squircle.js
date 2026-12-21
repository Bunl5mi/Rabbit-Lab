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

const capsuleCache=new WeakMap();

export function capsulePath(width,height,smoothing=.7){
 const w=Number(width),h=Number(height);
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return '';
 const s=Number.isFinite(Number(smoothing))?Math.max(0,Math.min(1,Number(smoothing))):.7;
 const vertical=h>w;
 const W=vertical?h:w,H=vertical?w:h;
 const r=H/2,extra=(W-H)/2;
 const t=Math.min(.7*s,2*extra/r);
 const fmt=n=>String(Math.round(n*100000)/100000);
 const pt=(x,y)=>vertical?`${fmt(y)} ${fmt(x)}`:`${fmt(x)} ${fmt(y)}`;
 const sweep=vertical?0:1;
 const arc=(x,y)=>`A ${fmt(r)} ${fmt(r)} 0 0 ${sweep} ${pt(x,y)}`;
 if(t<.00001){
  return [`M ${pt(r,0)}`,`L ${pt(W-r,0)}`,arc(W-r,H),`L ${pt(r,H)}`,arc(r,0),'Z'].join(' ');
 }
 const theta=2*Math.atan(t);
 const delta=.5*r*t;
 const x0=W-r-delta;
 const x1=W-r+r*t-.75*r*t*(1+t*t);
 const x2=W-r+r*t;
 const xe=W-r+r*Math.sin(theta);
 const ye=r*(1-Math.cos(theta));
 const cubic=(a,b,c,d,e,f)=>`C ${pt(a,b)} ${pt(c,d)} ${pt(e,f)}`;
 return [
  `M ${pt(W-x0,0)}`,
  `L ${pt(x0,0)}`,
  cubic(x1,0,x2,0,xe,ye),
  arc(xe,H-ye),
  cubic(x2,H,x1,H,x0,H),
  `L ${pt(W-x0,H)}`,
  cubic(W-x1,H,W-x2,H,W-xe,H-ye),
  arc(W-xe,ye),
  cubic(W-x2,0,W-x1,0,W-x0,0),
  'Z'
 ].join(' ');
}

export function applyCapsule(element,smoothing=.7){
 if(!element)return false;
 const width=element.offsetWidth,height=element.offsetHeight;
 if(!width||!height)return false;
 const s=Number.isFinite(Number(smoothing))?Math.max(0,Math.min(1,Number(smoothing))):.7;
 const key=[width,height,s].join('|');
 const previous=capsuleCache.get(element);
 if(previous&&previous.key===key&&(element.style.maskImage===previous.mask||element.style.webkitMaskImage===previous.mask))return true;
 const path=capsulePath(width,height,s);
 if(!path)return false;
 const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='none'><path d='${path}' fill='black'/></svg>`;
 const mask='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
 if(!globalThis.CSS||(!CSS.supports('mask-image',mask)&&!CSS.supports('-webkit-mask-image',mask))){
  element.style.borderRadius='999px';return false;
 }
 cache.delete(element);
 element.style.webkitMaskImage=mask;
 element.style.maskImage=mask;
 element.style.webkitMaskSize='100% 100%';
 element.style.maskSize='100% 100%';
 element.style.webkitMaskRepeat='no-repeat';
 element.style.maskRepeat='no-repeat';
 element.style.borderRadius='0';
 capsuleCache.set(element,{key,mask:element.style.maskImage||element.style.webkitMaskImage});
 return true;
}

