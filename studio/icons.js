const paths={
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