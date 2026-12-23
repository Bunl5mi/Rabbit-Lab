import {sampleAvatar,samplePost,defaultStories} from './assets.js';
import {createProfileData} from './profile-model.js';
export function createInstagramData(){
 return {
  edition:'classic',
  page:'feed',
  profile:createProfileData(),
  dark:false,
  gradient:'silk',
  repostStyle:'classic',
  radius:8,
  smoothing:.9,
  avatar:sampleAvatar,
  username:'Tutao_ooo',
  subtitle:'为你推荐',
  subtitleMode:'text',
  musicArtist:'Lana Del Rey',
  musicTitle:'Young And Beautiful',
  followed:false,
  liked:false,
  saved:false,
  notification:true,
  showNavigation:true,
  showStories:true,
  showCounter:true,
  soundMode:'hidden',
  translationPrompt:'translate',
  caption:'生命是一场穿透黑暗的白色飞行，而爱是我们唯一的导航仪。\n\n可是导航仪坏了，\n我们只能靠记忆的残骸辨认方向。\n\n#Angel #Witness',
  time:'2 小时前',
  metrics:['12,483','328','87','156'],
  metricVisible:[true,true,true,true],
  stories:defaultStories(),
  images:[samplePost],
  imageIndex:0,
  ratio:'original'
 };
}
