export function isFrozenNews(story) {
    return story?.kind==='news' && story.newsPolicy==='api-local-news-v1' && story.newsMediaVersion===1;
}
export function newsNearGold(at) {
    const local=new Date(at+7*3600000), minutes=local.getUTCHours()*60+local.getUTCMinutes();
    return [480,960].some(slot=>minutes>=slot-15&&minutes<slot+20);
}
export function publicNewsCredits(story) {
    if (!isFrozenNews(story) || story.newsMedia?.fixture!==false) return [];
    const rows=new Map();
    for(const row of (story.newsMedia.segments||[]).slice(0,10)) {
        const photo=row.photo, price=row.price;
        if (photo && /^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|(?:www\.)?flickr\.com\/photos\/|(?:www\.)?rawpixel\.com\/image\/|wordpress\.org\/photos\/photo\/|stocksnap\.io\/photo\/)[^\s]+$/.test(photo.sourceUrl) &&
            /^https:\/\/creativecommons\.org\/(?:licenses\/by|publicdomain\/(?:zero|mark))\/[1-4]\.[05]\/$/.test(photo.license?.url)) {
            rows.set(photo.hash,{title:photo.title,creator:photo.creator,license:photo.license.name,licenseUrl:photo.license.url,
                sourceUrl:photo.sourceUrl,changes:photo.changes,kind:'photo'});
        }
        if (price?.source && /^https:\/\/[^\s]+$/.test(price.sourceUrl)) rows.set(price.sourceUrl,{title:price.source,sourceUrl:price.sourceUrl,kind:'price'});
    }
    return [...rows.values()];
}
export function frozenNewsCaption(story,write,limit,landing,hashes,compactOnly=false) {
    const rows=publicNewsCredits(story);
    const compact=rows.map(x=>x.kind==='price'?'Dữ liệu giá: '+String(x.title).slice(0,55):
        'Ảnh minh họa: '+String(x.creator).slice(0,48)+' · '+x.license);
    const full=rows.map(x=>x.kind==='price'?'Dữ liệu giá: '+x.title+' · '+x.sourceUrl:
        'Ảnh minh họa: '+x.title+' · '+x.creator+' · '+x.license+' '+x.licenseUrl+' · '+x.sourceUrl+' · '+x.changes);
    const tail=(compactOnly?'\n\n':'\n\nNguồn và giấy phép tại bài viết:\n')+landing+'\n'+hashes;
    const fullText=compactOnly?compact.join('\n'):full.join('\n'), compactText=compact.join('\n');
    const listing=fullText.length<=limit-tail.length-90?fullText:compactText.length<=limit-tail.length-90?compactText:'';
    const credits=listing?'\n'+listing:'';
    return String(write.summary||write.headline||story.title).slice(0,Math.max(0,limit-tail.length-credits.length))+credits+tail;
}
