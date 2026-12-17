import {tweetAssets} from './assets.js';

const geometry={
 subscribe:{
  light:{size:[187,110],boxes:[[18,17,152,74]]},
  dark:{size:[187,110],boxes:[[18,17,152,74]]}
 },
 actions:{
  light:{size:[1290,201],boxes:[[27,105,60,56],[317,111,68,46],[615,108,60,53],[914,105,50,56],[1207,106,52,54]]},
  dark:{size:[1289,201],boxes:[[28,105,58,56],[317,111,68,46],[615,108,60,53],[914,105,50,56],[1207,107,52,53]]}
 },
 comments:{
  light:{size:[1288,157],boxes:[[187,72,48,47],[409,77,56,38],[638,74,50,44],[870,74,38,44],[1095,72,41,47],[1211,73,44,45]]},
  dark:{size:[1288,157],boxes:[[186,69,49,47],[409,74,56,38],[638,71,50,44],[870,71,39,44],[1095,69,41,47],[1212,70,44,45]]}
 },
 rate:{
  light:{size:[165,42],boxes:[[20,0,39,39],[101,2,39,38]]},
  dark:{size:[1024,260],boxes:[[130,7,232,224],[629,17,232,225]]}
 }
};
const sources=new Map();
const crops=new Map();
function sourceImage(url){
 if(sources.has(url))return sources.get(url);
 const task=new Promise((resolve,reject)=>{
  const image=new Image();
  const timer=setTimeout(()=>reject(new Error('图标原图加载超时')),15000);
  image.onload=()=>{clearTimeout(timer);resolve(image);};
  image.onerror=()=>{clearTimeout(timer);reject(new Error('图标原图加载失败'));};
  image.src=url;
 });
 sources.set(url,task);
 task.catch(()=>sources.delete(url));
 return task;
}
function cropIcon(kind,theme,index){
 const key=[kind,theme,index].join(':');
 if(crops.has(key))return crops.get(key);
 const config=geometry[kind][theme];
 const asset=tweetAssets[kind];
 const url=typeof asset==='string'?asset:asset[theme];
 const task=sourceImage(url).then(image=>{
  const [sw,sh]=config.size;
  const [x,y,w,h]=config.boxes[index];
  if(image.naturalWidth!==sw||image.naturalHeight!==sh)throw new Error('素材尺寸发生变化，请重新分析');
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  try{
   const ctx=canvas.getContext('2d');
   if(!ctx)throw new Error('无法裁切原版图标');
   ctx.drawImage(image,x,y,w,h,0,0,w,h);
   if(kind==='subscribe'&&theme==='dark'){
    const pixels=ctx.getImageData(0,0,w,h);
    const values=pixels.data;
    for(let i=0;i<values.length;i+=4){
     values[i]=255-values[i];
     values[i+1]=255-values[i+1];
     values[i+2]=255-values[i+2];
    }
    ctx.putImageData(pixels,0,0);
   }
   const result=canvas.toDataURL('image/png');
   if(!result.startsWith('data:image/png'))throw new Error('图标生成失败');
   return result;
  }finally{canvas.width=1;canvas.height=1;}
 });
 crops.set(key,task);task.catch(()=>crops.delete(key));return task;
}
export function assetIcon(kind,dark,index,displayWidth,label){
 const theme=dark?'dark':'light';
 const box=geometry[kind][theme].boxes[index];
 const node=document.createElement('img');
 node.className='tw-piece tw-piece-'+kind;
 node.alt='';node.draggable=false;node.decoding='async';
 node.dataset.assetIcon=label;
 node.style.width=displayWidth+'px';
 node.style.height=(displayWidth*box[3]/box[2]).toFixed(3)+'px';
 node.dataset.assetStatus='loading';
 node.rabbitAssetReady=cropIcon(kind,theme,index).then(src=>{
  node.src=src;
  return node.decode?node.decode():new Promise((resolve,reject)=>{
   if(node.complete&&node.naturalWidth){resolve();return;}
   node.onload=resolve;node.onerror=()=>reject(new Error('图标解码失败'));
  });
 }).then(()=>{node.dataset.assetStatus='ready';return true;}).catch(error=>{
  node.dataset.assetStatus='error';node.title=error.message;node.style.visibility='hidden';
  console.warn('Rabbit icon:',label,error.message);return false;
 });
 return node;
}
export function iconSlot(kind,dark,index,width,label){
 const slot=document.createElement('span');slot.className='tw-piece-slot';
 slot.append(assetIcon(kind,dark,index,width,label));return slot;
}
