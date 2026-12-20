const svg=(body,view='0 0 24 24',attrs='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" ${attrs} aria-hidden="true">${body}</svg>`;
const line=(body,w=2)=>svg(body,'0 0 24 24',`fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
const heartOuter='M1262 4830 c-319 -40 -586 -171 -812 -399 -203 -204 -325 -420 -395 -701 -124 -487 -34 -967 264 -1418 191 -289 438 -554 891 -958 288 -257 1167 -1007 1210 -1032 40 -24 55 -27 140 -27 85 0 100 3 140 27 43 25 924 776 1210 1032 455 406 700 670 891 958 298 451 388 931 264 1418 -70 281 -192 497 -395 701 -202 203 -418 320 -701 380 -142 30 -404 33 -528 5 -346 -75 -611 -248 -853 -556 l-28 -35 -27 35 c-239 302 -500 475 -833 551 -99 23 -327 33 -438 19z';
const heartInner='m334 -305 c284 -50 529 -214 723 -485 33 -47 74 -103 90 -126 74 -104 228 -104 302 0 16 23 57 79 90 126 265 370 634 544 1036 489 446 -61 794 -373 927 -832 105 -363 59 -744 -132 -1087 -160 -287 -427 -588 -892 -1005 -225 -201 -1171 -1015 -1180 -1015 -10 0 -952 811 -1180 1015 -715 641 -997 1041 -1065 1510 -44 303 19 629 172 886 230 387 678 599 1109 524z';
export function heart(filled=false,nav=false){
 const d=heartOuter+(filled?'':' '+heartInner);
 return svg(`<g transform="translate(0,512) scale(0.1,-0.1)" fill="currentColor" stroke="currentColor" stroke-width="${filled?0:nav?160:220}" stroke-linejoin="round" paint-order="stroke fill"><path d="${d}"/></g>`,nav?'-80 -80 672 672':'-60 -60 632 632');
}
export function repost(type='classic'){
 const paths={
  classic:['M4.5 13.5V9.5C4.5 7.015 6.515 5 9 5H15.5M12.5 2L15.5 5L12.5 8',1.85],
  slim:['M4.9 13.4V9.3C4.9 6.925 6.825 5 9.2 5H15.6M12.7 2.1L15.6 5L12.7 7.9',1.7],
  round:['M4.3 13.25V10C4.3 7.24 6.54 5 9.3 5H15.7M12.65 1.95L15.7 5L12.65 8.05',1.95]
 };
 const [d,w]=paths[type]||paths.classic;
 return line(`<path d="${d}"/><path d="${d}" transform="rotate(180 12 12)"/>`,w);
}
export const plus=line('<path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 5l0 14"/><path d="M5 12l14 0"/>',1.75);
export const smallPlus=svg('<path d="M8 12h8"/><path d="M12 8v8"/>','6 6 12 12','fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"');
export const down=line('<polyline points="6,9 12,15 18,9"/>',2.2);
export const more=svg('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>','0 0 24 24','fill="currentColor"');
export const comment=line('<path d="M12 21a9 9 0 1 0-7.605-4.185L3 21l4.185-1.395A8.96 8.96 0 0 0 12 21"/>');
export const share=svg('<path fill="currentColor" d="M19.5 2a3.5 3.5 0 0 1 3.031 5.25l-7.5 12.99a3.5 3.5 0 0 1-6.41-.842l-1.768-6.594l-4.828-4.83A3.5 3.5 0 0 1 4.5 2zm-15 2a1.5 1.5 0 0 0-1.06 2.56l4.474 4.475l6.977-4.028a1 1 0 0 1 1 1.732l-6.977 4.029 1.638 6.11a1.5 1.5 0 0 0 2.747.361l7.5-12.989A1.5 1.5 0 0 0 19.5 4z"/>');
export function bookmark(saved){return svg('<path d="M5 3V21L12 16L19 21V3Z"/>','0 0 24 24',`fill="${saved?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`);}
export const music=svg('<path d="M212.92,17.71a7.89,7.89,0,0,0-6.86-1.46l-128,32A8,8,0,0,0,72,56V166.1A36,36,0,1,0,88,196V102.25l112-28V134.1A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.71Z"/>','0 0 256 256','fill="currentColor"');
const speakerWaves='<path d="M186.77,100.84a8,8,0,0,0-.72,11.3,24,24,0,0,1,0,31.72,8,8,0,1,0,12,10.58,40,40,0,0,0,0-52.88A8,8,0,0,0,186.74,100.84Zm40.89-26.17a8,8,0,1,0-11.92,10.66,64,64,0,0,1,0,85.34,8,8,0,1,0,11.92,10.66,80,80,0,0,0,0-106.66Z"/>';
export const sound=svg('<path d="M160 32.25V223.69a8.29 8.29 0 0 1-3.91 7.18 8 8 0 0 1-9-.56L77.25 176H32A16 16 0 0 1 16 160V96A16 16 0 0 1 32 80H77.25L147.12 25.69a8 8 0 0 1 10 .16A8.27 8.27 0 0 1 160 32.25Z"/>'+speakerWaves,'0 0 256 256','fill="currentColor"');
export const mute=svg('<path d="M213.92 210.62a8 8 0 1 1-11.84 10.76L160 175.09V223.69a8.29 8.29 0 0 1-3.91 7.18 8 8 0 0 1-9-.56L77.25 176H32A16 16 0 0 1 16 160V96A16 16 0 0 1 32 80H73.55L42.08 45.38A8 8 0 1 1 53.92 34.62ZM153 119.87a4 4 0 0 0 7-2.7V32.25a8.27 8.27 0 0 0-2.88-6.4 8 8 0 0 0-10-.16L103.83 59.33a4 4 0 0 0-.5 5.85Z"/>'+speakerWaves,'0 0 256 256','fill="currentColor"');
export const picture=line('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',1.4);
