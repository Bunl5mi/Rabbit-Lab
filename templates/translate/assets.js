export const translateAssets={
 light:'https://s3.bmp.ovh/2026/06/29/Q3S4ASbr.png',
 dark:'https://s3.bmp.ovh/2026/06/29/4PQANYkm.png',
 nativeLight:'https://s3.bmp.ovh/2026/10/03/c6m7d14K.png',
 nativeDark:'https://s3.bmp.ovh/2026/10/03/uNDFACHH.png'
};
export const assetNames={light:'默认 · 浅色',dark:'默认 · 深色',nativeLight:'原生 · 浅色',nativeDark:'原生 · 深色'};
const cacheName='rabbit-lab-translate-assets-v1';
const memory=new Map();
const versions=new Map();
const path=key=>new URL('../../assets/translate/local-'+key+'.png',import.meta.url).href;
export function assetKey(data){return data.native?(data.dark?'nativeDark':'nativeLight'):(data.dark?'dark':'light');}
function readFile(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('素材读取失败'));reader.readAsDataURL(blob);
 });
}
export async function resolveAsset(key){
 if(memory.has(key))return memory.get(key);
 const version=versions.get(key)||0;
 let value=translateAssets[key];
 try{
  if('caches' in window){
   const cache=await caches.open(cacheName);
   const response=await cache.match(path(key));
   if(response){const blob=await response.blob();if(blob.type==='image/png'&&blob.size<=4194304)value=await readFile(blob);}
  }
 }catch{}
 if((versions.get(key)||0)!==version)return memory.get(key)||translateAssets[key];
 memory.set(key,value);return value;
}
export async function storeAsset(key,file){
 if(!Object.hasOwn(translateAssets,key))throw new Error('素材类型无效');
 if(!file||file.size>4194304)throw new Error('请选择不超过 4MB 的原始 PNG');
 const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
 if(bytes.length!==8||![137,80,78,71,13,10,26,10].every((x,i)=>bytes[i]===x))throw new Error('请使用原始 PNG 图片');
 const blob=file.slice(0,file.size,'image/png');
 const value=await readFile(blob);const image=new Image();image.src=value;
 await image.decode();
 if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>6000000)throw new Error('图片尺寸异常');
 versions.set(key,(versions.get(key)||0)+1);memory.set(key,value);
 try{
  const cache=await caches.open(cacheName);
  await cache.put(path(key),new Response(blob,{headers:{'Content-Type':'image/png'}}));
  return true;
 }catch{return false;}
}
export async function restoreAsset(key){
 if(!Object.hasOwn(translateAssets,key))return;
 if('caches' in window){const cache=await caches.open(cacheName);await cache.delete(path(key));}
 versions.set(key,(versions.get(key)||0)+1);memory.set(key,translateAssets[key]);
}
export function bottomImage(data){
 const key=assetKey(data);const image=document.createElement('img');
 image.className='tr-bottom-image';image.alt='';image.draggable=false;
 image.dataset.translateAsset=key;
 image.rabbitTranslateReady=resolveAsset(key).then(src=>new Promise(resolve=>{
  image.onload=()=>resolve(true);
  image.onerror=()=>{image.classList.add('tr-asset-failed');resolve(false);};
  image.src=src;
 })).catch(()=>false);
 return image;
}
