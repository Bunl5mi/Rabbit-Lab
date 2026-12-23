export const profileSampleAvatar='https://s3.bmp.ovh/2026/09/15/BHWffFpQ.jpg';
export const profileSampleHighlights=Object.freeze([
 {src:'https://s3.bmp.ovh/2026/09/15/O47iVfx8.jpg',label:'𝜗𝜚'},
 {src:'https://s3.bmp.ovh/2026/09/15/1AA1keD5.jpg',label:'𝓐𝓷𝓰𝓮𝓵'},
 {src:'https://s3.bmp.ovh/2026/09/15/bX9RecWQ.jpg',label:'૮꒰ྀི⸝⸝ɞ̴̶̷ ·̫ ‹⸝⸝꒱ྀིა'},
 {src:'https://s3.bmp.ovh/2026/09/15/CZuqnaIe.jpg',label:'𝓕𝓪𝓷𝓽𝓪𝓼𝔂'},
 {src:'https://s3.bmp.ovh/2026/09/15/isWlAi8K.jpg',label:'𝜗𝜚'}
]);
const sampleImages=new Set([profileSampleAvatar,...profileSampleHighlights.map(item=>item.src)]);
export function isProfileSample(src){return sampleImages.has(src);}
export function createProfileData(){
 return {
  avatar:profileSampleAvatar,
  username:'tutuubunny',
  name:'虔诚信兔',
  posts:'56',followers:'6,329',following:'17',
  bio:'生命是一场穿透黑暗的白色飞行，\n而爱是我们唯一的导航仪。\n\n可是导航仪坏了，\n我们只能靠记忆的残骸辨认方向。',
  link:'404.bunnap.com',threads:'tutuubunny',
  showNavigation:true,showBell:true,showLink:true,showThreads:true,
  showActions:true,showAdd:true,followed:true,
  followText:'关注',followedText:'已关注',messageText:'发消息',
  radius:8,smoothing:.9,
  showHighlights:true,highlights:profileSampleHighlights.map(item=>({...item})),
  showTabs:true,tab:0,showGrid:true,grid:[],gridRatio:'5:7',gridRows:'auto'
 };
}
