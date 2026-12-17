const assetUrl=name=>new URL('../../assets/tweet/'+name,import.meta.url).href;

export const tweetAssets={
 navigation:assetUrl('navigation.jpg'),
 subscribe:assetUrl('subscribe.jpg'),
 rate:{
  light:assetUrl('rate-light.jpg'),
  dark:assetUrl('rate-dark.jpg')
 },
 actions:{
  light:assetUrl('actions-light.png'),
  dark:assetUrl('actions-dark.png')
 },
 comments:{
  light:assetUrl('comments-light.png'),
  dark:assetUrl('comments-dark.png')
 },
 bottom:{
  light:assetUrl('bottom-light.jpg'),
  dark:assetUrl('bottom-dark.jpg')
 }
};

export function tweetImage(key,dark,cls){
 const asset=tweetAssets[key];
 const image=document.createElement('img');
 image.className=cls;
 image.alt='';image.draggable=false;
 image.decoding='async';
 image.addEventListener('error',()=>{
  image.hidden=true;
  image.parentElement?.classList.add('tw-asset-missing');
 });
 image.src=typeof asset==='string'?asset:asset[dark?'dark':'light'];
 return image;
}
