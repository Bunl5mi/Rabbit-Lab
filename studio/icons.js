export const cameraIcon=`<svg xmlns='http://www.w3.org/2000/svg' width='1em' height='1em' viewBox='0 0 24 24' aria-hidden='true'>
 <path d='M0 0h24v24H0z' fill='none'/>
 <g fill='none'>
  <path fill='currentColor' fill-rule='evenodd' d='M7.66 4.87a2.5 2.5 0 0 1-2.05 1.07h-.44c-.31 0-.47 0-.6.02a3 3 0 0 0-2.73 2.72v5.55c0 2.83 0 4.24.87 5.12c.88.88 2.3.88 5.12.88h8.34c2.83 0 4.24 0 5.12-.88s.88-2.3.88-5.12V9.45c0-.47 0-.7-.03-.9a3 3 0 0 0-2.57-2.58c-.2-.03-.44-.03-.9-.03h-.31A3 3 0 0 1 16.24 5l-.1-.12l-.11-.12a3 3 0 0 0-2.12-.95H9.7c-.8 0-1.57.4-2.04 1.07m4.34 12a3.97 3.97 0 1 1 0-7.93a3.97 3.97 0 0 1 0 7.94' clip-rule='evenodd' opacity='.2'/>
  <path stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M12 3.42h2.15c.98 0 1.9.51 2.4 1.35l.07.13a2.5 2.5 0 0 0 2.17 1.23a3.37 3.37 0 0 1 3.38 3.37v3.68c0 2.85 0 4.28-.7 5.3a4 4 0 0 1-1.05 1.05c-1.02.7-2.44.7-5.3.7H8.88c-2.86 0-4.28 0-5.3-.7a4 4 0 0 1-1.05-1.05c-.7-1.02-.7-2.45-.7-5.3V9.5A3.37 3.37 0 0 1 5.2 6.13c.9 0 1.72-.47 2.17-1.24l.07-.12c.5-.84 1.4-1.35 2.38-1.35z'/>
  <path fill='currentColor' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M19.15 9.53a.44.44 0 1 1-.9 0a.44.44 0 0 1 .9 0'/>
  <circle cx='12' cy='12.91' r='3.97' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5'/>
 </g>
</svg>`;

const paths={
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
views:'M4 20V10M9 20V4M14 20V13M19 20V7',
menu:'M3 6h18M3 12h18M3 18h18',
undo:'M9 5 3 11l6 6M4 11h10a7 7 0 0 1 7 7',
redo:'m15 5 6 6-6 6M20 11H10a7 7 0 0 0-7 7',
plus:'M12 4v16M4 12h16',
minus:'M4 12h16',
fit:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',
back:'m15 5-7 7 7 7',
next:'m9 5 7 7-7 7',
down:'m5 9 7 7 7-7',
close:'M5 5l14 14M19 5 5 19',
type:'M2 19 8 5l6 14M4 15h8M16 10h2a3 3 0 0 1 3 3v6M21 14h-3a2.5 2.5 0 1 0 0 5h3',
appearance:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 3v18M15 5v14M18 7v10',
page:'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5',
more:'M5 12h.1M12 12h.1M19 12h.1',
comment:'M20 11a8 8 0 0 1-8 8H9l-5 2 1.5-5A8 8 0 1 1 20 11Z',
retweet:'m4 8 3-3 3 3M7 5v11a2 2 0 0 0 2 2h4M20 16l-3 3-3-3M17 19V8a2 2 0 0 0-2-2h-4',
heart:'M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8-1C-1 10 6 17 12 21 18 17 25 10 20 5Z',
bookmark:'M6 3h12v18l-6-4-6 4z',
share:'M12 15V3m-5 5 5-5 5 5M4 13v7h16v-7',
check:'m5 12 4 4L19 6'
};
export function icon(name){return `<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='${name==='more'?3:1.6}' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='${paths[name]||paths.more}'/></svg>`;}