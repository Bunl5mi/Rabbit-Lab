const assetUrl=name=>new URL('../../assets/notes/'+name,import.meta.url).href;

export const notesAssets={
 top:{
  light:assetUrl('top-light.png'),
  dark:assetUrl('top-dark.png')
 },
 bottom:{
  light:assetUrl('bottom-light.png'),
  dark:assetUrl('bottom-dark.png')
 }
};

export const markers=[
 ['灰','#cbd5e1','#64748b','rgba(148,163,184,.22)'],
 ['豆沙','#e8cccc','#a35f63','rgba(190,130,130,.18)'],
 ['米灰','#e9e2d2','#8f7f59','rgba(177,164,132,.18)'],
 ['青绿','#cceee9','#36aaa0','rgba(74,190,174,.18)'],
 ['蓝','#d5e9f5','#438dbb','rgba(92,160,205,.17)'],
 ['橙','#f8d8b8','#d67f2c','rgba(235,154,74,.20)'],
 ['粉','#f6d3e2','#cf6692','rgba(224,112,158,.17)'],
 ['红','#930510','#930510','rgba(147,5,16,.18)'],
 ['淡绿','#c9d2cb','#66736a','rgba(201,210,203,.50)']
];
