export const tweetAssets={
 navigation:'https://s3.bmp.ovh/2026/09/17/pgovDC0P.jpg',
 subscribe:'https://s3.bmp.ovh/2026/09/17/NdHwyfz7.jpg',
 rate:{
  light:'https://s3.bmp.ovh/2026/08/27/kSa6IGly.jpg',
  dark:'https://s3.bmp.ovh/2026/10/05/P5DoBiS0.jpg'
 },
 actions:{
  light:'https://s3.bmp.ovh/2026/07/01/w6x9UB9d.png',
  dark:'https://s3.bmp.ovh/2026/07/01/u5UTX6B5.png'
 },
 comments:{
  light:'https://s3.bmp.ovh/2026/10/05/MWLynLs1.png',
  dark:'https://s3.bmp.ovh/2026/10/05/ZwFX6Zdl.png'
 },
 bottom:{
  light:'https://s3.bmp.ovh/2026/09/17/2qHwT7sv.jpg',
  dark:'https://s3.bmp.ovh/2026/09/17/Fi8uWQIC.jpg'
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
