const asset=name=>new URL('../../assets/weread/'+name,import.meta.url).href;

export const wereadAssets=Object.freeze({
 topbar:asset('topbar.jpg'),
 bottom:asset('bottom-bar.jpg'),
 progress:asset('progress.jpg'),
 copyright:asset('copyright.jpg'),
 reviewActions:asset('review-actions.jpg')
});

export const wereadRanks=Object.freeze({
 '不显示':'',
 '飙升榜':asset('rank-rising.jpg'),
 '热搜榜':asset('rank-search.jpg'),
 '新书榜':asset('rank-new.jpg'),
 '影视原著榜':asset('rank-film.jpg'),
 '总榜':asset('rank-total.jpg'),
 '神作榜':asset('rank-masterpiece.jpg')
});

export const wereadBadges=Object.freeze({
 '值得一读':asset('badge-worth.jpg'),
 '脍炙人口':asset('badge-popular.jpg'),
 '好评如潮':asset('badge-acclaimed.jpg'),
 '神作/潜力':asset('badge-potential.jpg'),
 '神作':asset('badge-masterpiece.jpg')
});

export const wereadRankOptions=Object.keys(wereadRanks).map(value=>[value,value]);
export const wereadBadgeOptions=Object.keys(wereadBadges).map(value=>[value,value]);

export const wereadNumberFont='https://fontsapi.zeoseven.com/845/main.woff2';
