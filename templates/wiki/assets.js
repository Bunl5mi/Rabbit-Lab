const assetUrl=name=>new URL('../../assets/wiki/'+name,import.meta.url).href;

export const wikiAssets={
 top:{
  zh:assetUrl('top-zh.jpg'),
  en:assetUrl('top-en.jpg')
 }
};

export function wikiTopImage(language){
 const key=language==='en'?'en':'zh';
 const img=document.createElement('img');
 img.alt=key==='en'?'Wikipedia':'维基百科';
 img.draggable=false;
 img.loading='eager';
 img.decoding='async';
 img.dataset.wikiAsset=key==='en'?'维基百科英文顶栏':'维基百科中文顶栏';
 img.dataset.wikiAssetSource='local';
 img.addEventListener('error',()=>{
  img.dataset.wikiAssetSource='error';
  img.title='仓库顶栏素材加载失败，请刷新后重试';
 },{once:true});
 img.src=wikiAssets.top[key];
 return img;
}
