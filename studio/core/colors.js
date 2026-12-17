export function rgbHex(r,g,b){
 return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
}
export function hexRgb(value){
 if(!/^#[0-9a-f]{6}$/i.test(value))return null;
 return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
}
export function rgbHsl(red,green,blue){
 const r=red/255,g=green/255,b=blue/255;
 const max=Math.max(r,g,b),min=Math.min(r,g,b),difference=max-min;
 const lightness=(max+min)/2;
 let hue=0,saturation=0;
 if(difference>.001){
  saturation=difference/(1-Math.abs(2*lightness-1));
  if(max===r)hue=((g-b)/difference)%6;
  else if(max===g)hue=(b-r)/difference+2;
  else hue=(r-g)/difference+4;
  hue=(hue*60+360)%360;
 }
 return {hue,saturation,lightness,difference};
}
export function colorSample(value){
 const rgb=hexRgb(value);
 if(!rgb)return null;
 const [r,g,b]=rgb;
 return {rgb,hex:rgbHex(r,g,b),average:(.2126*r+.7152*g+.0722*b)/255,colors:[rgbHex(r,g,b)]};
}
export function sampleImage(image,size=48){
 const canvas=document.createElement('canvas');
 const side=Math.max(8,Math.min(128,Math.round(size)||48));
 canvas.width=side;canvas.height=side;
 try{
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)throw new Error('无法创建颜色采样画布');
  ctx.drawImage(image,0,0,side,side);
  const pixels=ctx.getImageData(0,0,side,side).data;
  const groups=new Map();let weight=0,brightness=0;
  for(let i=0;i<pixels.length;i+=4){
   const alpha=pixels[i+3]/255;if(alpha<.1)continue;
   const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
   const key=(r>>5)*64+(g>>5)*8+(b>>5);
   let group=groups.get(key);
   if(!group){group={weight:0,r:0,g:0,b:0};groups.set(key,group);}
   group.weight+=alpha;group.r+=r*alpha;group.g+=g*alpha;group.b+=b*alpha;
   weight+=alpha;brightness+=(.2126*r+.7152*g+.0722*b)/255*alpha;
  }
  if(!weight)return null;
  const sorted=Array.from(groups.values()).sort((a,b)=>b.weight-a.weight);
  const values=sorted.map(g=>[g.r/g.weight,g.g/g.weight,g.b/g.weight]);
  const rgb=values[0];const picked=[];
  for(const candidate of values){
   if(picked.every(old=>Math.hypot(...candidate.map((v,i)=>v-old[i]))>=43))picked.push(candidate);
   if(picked.length===6)break;
  }
  return {rgb,hex:rgbHex(...rgb),average:brightness/weight,colors:picked.map(c=>rgbHex(...c))};
 }finally{canvas.width=1;canvas.height=1;}
}
export function sampleImageURL(src){
 return new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>{try{resolve(sampleImage(image));}catch(error){reject(error);}};
  image.onerror=()=>reject(new Error('图片取色失败'));
  image.src=src;
 });
}
