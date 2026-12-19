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
readerDevice:'M6 2.5h12a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V4A1.5 1.5 0 0 1 6 2.5ZM7 5h10v12H7zM10.5 19.3h3',
encyclopedia:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-2.5 2.4-3.8 5.6-3.8 9s1.3 6.6 3.8 9c2.5-2.4 3.8-5.6 3.8-9S14.5 5.4 12 3ZM5 6.5c4.6 2 9.4 2 14 0M5 17.5c4.6-2 9.4-2 14 0',
movieBoard:'M3 10h18v10H3zM3 10 2 5.8l17.6-3.5 1 4.2L3 10ZM6 5l3.5 3.5M12 3.8l3.5 3.5M7 14h10M7 17h6',
readingBook:'M12 6.5C9 4.3 5.5 4 2.5 5.2v13.6c3.2-1.1 6.5-.8 9.5 1.2 3-2 6.3-2.3 9.5-1.2V5.2C18.5 4 15 4.3 12 6.5ZM12 6.5V20M5.5 8.5c1.4-.1 2.7.2 4 .8M14.5 9.3c1.3-.6 2.6-.9 4-.8',
notesPage:'M5 3h14v18H5zM5 7h14M8 11h8M8 14.5h8M8 18h5M9 2v3M15 2v3',
contents:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
canvas:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 7h10v10H7z',
guide:'M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8M12 6v2M12 16v2M6 12h2M16 12h2',
profile:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
picture:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15.5 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3',
clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7v5l3.5 2',
folder:'M3 6V4h7l2 3h9v13H3V6ZM3 10h18',
heading:'M4 7V4h16v3M12 4v16M8 20h8',
language:'M3 5h12M9 3v2M5 8c1 4 4 6 8 8M13 5C12 10 9 14 3 17M13 21l4-11 4 11M14.5 17h5',
exchange:'M3 7h17l-4-4M21 17H4l4 4',
write:'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4M4 21h16',
star:'m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z',
info:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
footer:'M4 5h16M4 9h16M4 13h16M10 19h10',
replybar:'M3 7h18v10H3zM6 12h6M17 12h.2',
book:'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14',
film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',
note:'M5 3h14v18H5zM8 3v4M12 3v4M16 3v4M8 11h8M8 15h6',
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