import {rgbHsl,colorSample} from '../../studio/core/colors.js';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function doubanPalette(sample){
 if(!sample||!Array.isArray(sample.rgb)||sample.rgb.length!==3)return {};
 const {hue,saturation,lightness,difference}=rgbHsl(...sample.rgb);
 const h=Math.round(hue);
 const s=Math.round(Math.min(saturation*55,difference*200,32));
 const light=lightness*.7+sample.average*.3>=.62;
 const surface=light?clamp(lightness*100,80,93):clamp(lightness*65+12,25,40);
 const text=Math.min(s,16);
 const hsl=(sat,l)=>`hsl(${h}, ${sat}%, ${l}%)`;
 const hsla=(sat,l,a)=>`hsla(${h}, ${sat}%, ${l}%, ${a})`;
 return {
  '--outer-bg':hsl(s,surface-(light?13:7)),
  '--surface':hsl(s,surface),
  '--review-bg':hsl(s,surface+3),
  '--main-text':hsl(text,light?18:97),
  '--secondary-text':hsl(text,light?36:80),
  '--score-bg':light?hsla(s,99,.48):hsla(s,10,.42),
  '--star-color':'#FC9909',
  '--star-empty':light?hsla(text,30,.25):hsla(text,88,.3),
  '--header-shadow':hsla(s,light?28:9,light?.18:.28)
 };
}
export function activePalette(data){
 if(data.colorMode==='manual')return doubanPalette(colorSample(data.color));
 if(data.colorMode==='image')return doubanPalette(data.sample);
 return {};
}
