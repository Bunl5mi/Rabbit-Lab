export function isLocalImage(value){
 return typeof value==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value);
}

export function compressLocalImage(file,{maxSize=400,quality=.86,square=false}={}){
 return new Promise((resolve,reject)=>{
  if(!file||file.type&&!file.type.startsWith('image/')){reject(new Error('请选择图片文件'));return;}
  if(file.size>30*1024*1024){reject(new Error('图片太大，请选择小于 30MB 的图片'));return;}
  const url=URL.createObjectURL(file);
  const image=new Image();
  image.onload=()=>{
   try{
    const w=image.naturalWidth,h=image.naturalHeight;
    if(!w||!h)throw new Error('无法读取图片尺寸');
    const sw=square?Math.min(w,h):w;
    const sh=square?Math.min(w,h):h;
    const scale=Math.min(1,maxSize/Math.max(sw,sh));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(sw*scale));
    canvas.height=Math.max(1,Math.round(sh*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('当前浏览器无法处理图片');
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,(w-sw)/2,(h-sh)/2,sw,sh,0,0,canvas.width,canvas.height);
    const alpha=['image/png','image/webp','image/gif'].includes(file.type);
    const result=canvas.toDataURL(alpha?'image/webp':'image/jpeg',quality);
    if(!isLocalImage(result))throw new Error('图片压缩失败');
    resolve(result);
   }catch(e){reject(new Error('图片处理失败，请换一张试试'));}
   finally{URL.revokeObjectURL(url);}
  };
  image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('无法读取这张图片'));};
  image.src=url;
 });
}
