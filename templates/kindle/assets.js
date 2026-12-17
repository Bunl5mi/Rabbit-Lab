const asset=name=>new URL('../../assets/kindle/'+name,import.meta.url).href;

export const kindleTextures=Object.freeze({
 none:'',
 warm:asset('paper-warm.png'),
 gray:asset('paper-gray.png')
});

export const kindlePaperColors=Object.freeze([
 '#d3d4ce',
 '#e0e6e4',
 '#d0cecc',
 '#c8c7c4'
]);

export const kindleDefaultInk='#19171b';
export const kindleDefaultPaper='#d3d4ce';

export const kindleHighlightColors=Object.freeze({
 dark:'#a4a5a0',
 medium:'#bbbbb7',
 light:'#c8c9c4'
});
