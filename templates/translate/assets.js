const asset=name=>new URL('../../assets/translate/'+name,import.meta.url).href;

export const translateAssets={
 light:asset('default-light.png'),
 dark:asset('default-dark.png'),
 nativeLight:asset('native-light.png'),
 nativeDark:asset('native-dark.png')
};

export function assetKey(data){
 return data.native?(data.dark?'nativeDark':'nativeLight'):(data.dark?'dark':'light');
}

export function bottomImage(data){
 const key=assetKey(data);
 const image=document.createElement('img');
 image.className='tr-bottom-image';
 image.alt='';image.draggable=false;
 image.loading='eager';image.decoding='async';
 image.dataset.translateAsset=key;
 image.rabbitTranslateReady=new Promise(resolve=>{
  let settled=false;
  function finish(ok){
   if(settled)return;
   settled=true;
   image.onload=null;image.onerror=null;
   if(!ok)image.classList.add('tr-asset-failed');
   resolve(ok);
  }
  image.onload=()=>finish(image.naturalWidth>0&&image.naturalHeight>0);
  image.onerror=()=>finish(false);
  image.src=translateAssets[key];
  if(image.complete&&image.naturalWidth)finish(true);
 });
 return image;
}
