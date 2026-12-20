export const sampleAvatar='https://s3.bmp.ovh/2026/09/12/9RFEnps8.jpg';
export const samplePost='https://s3.bmp.ovh/2026/09/12/qs65Zz4o.jpg';
export const sampleStories=Object.freeze([
 Object.freeze({name:'你的快拍',src:'https://s3.bmp.ovh/2026/09/15/hML0C5HN.jpg'}),
 Object.freeze({name:'bunbun.exe',src:'https://s3.bmp.ovh/2026/09/15/nQ3fSfaM.jpg'}),
 Object.freeze({name:'miss.placeholder',src:'https://s3.bmp.ovh/2026/09/15/QyUiEDPo.jpg'}),
 Object.freeze({name:'sleepy_marshmallow',src:'https://s3.bmp.ovh/2026/09/13/B6eYKtxs.jpg'})
]);
const samples=new Set([sampleAvatar,samplePost,...sampleStories.map(s=>s.src)]);
export function isSampleImage(src){return samples.has(src);}
export function defaultStories(){return sampleStories.map(s=>({...s}));}
