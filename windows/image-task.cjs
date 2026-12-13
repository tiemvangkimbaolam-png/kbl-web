'use strict';
function imageTask(job,load=require){
 const story=job?.context?.story;
 if(story?.kind==='guide')return load('./guide-cards.cjs').createGuideImages;
 if(story?.newsPolicy==='api-local-news-v1')return load('./news-cards.cjs').createNewsImages;
 if(story?.kind==='gold')return load('./cards.cjs').createGoldImages;
 throw Error('Chưa có bộ dựng ảnh local cho loại bài này; giữ hồ sơ để đối soát.');
}
module.exports={imageTask};
