import { settings,get } from './store';
export type PublicationVariant='images'|'video';
// The operator connects accounts once; each platform gets the formats it can
// actually publish. Facebook/Instagram/Threads/Telegram post approved images
// first, then the rendered video after the configured gap.
export const PUBLICATION_FORMATS:Record<string,PublicationVariant[]>={facebook:['images','video'],instagram:['images','video'],threads:['images','video'],telegram:['images','video'],youtube:['video'],tiktok:['video'],zalo:['images']};
export const DEFAULT_PUBLICATION_SPACING_MINUTES=120;
export function spacingMinutes(value:any){const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.min(1440,Math.round(n))):DEFAULT_PUBLICATION_SPACING_MINUTES;}
export const GOLD_PUBLICATION_POLICY='gold-platform-v1';
export const PUBLICATION_PLATFORMS=Object.keys(PUBLICATION_FORMATS);
// Gold uses one post per slot/channel; all four video channels share the frozen local card render.
export function goldFormatFor(platform:string):PublicationVariant{return ['facebook','threads','youtube','tiktok'].includes(platform)?'video':'images';}
// Evening 9:16 Gold Guide publishes vertical video directly to all video-capable channels (and crisp infographic cards to Zalo OA).
export function guideFormatFor(platform:string):PublicationVariant{return platform==='zalo'?'images':'video';}
export function desiredPublicationChannels(cfg:any){return Object.fromEntries(PUBLICATION_PLATFORMS.map(p=>[p,cfg.publicationAutomation?.[p]===true]));}
export function publicationVariants(story:any,platform:string):PublicationVariant[]{
 if(platform==='youtube'||platform==='tiktok')return ['video'];
 if(platform==='zalo')return ['images'];
 const planned=story.publicationFormats?.[platform]||PUBLICATION_FORMATS[platform]||['video'];
 return planned.filter((v:string,i:number,a:string[])=>['images','video'].includes(v)&&a.indexOf(v)===i);
}
export function selectedPublicationConnections(cfg:any){
 const map:Record<string,string>={};
 for(const [platform,id] of Object.entries(cfg.publicationConnections||{}))if(PUBLICATION_PLATFORMS.includes(platform)&&typeof id==='string'&&/^[a-f0-9]{32}$/.test(id))map[platform]=id;
 return map;
}
export async function publicationPlan(kind?:string){
 const cfg=await settings(),map=selectedPublicationConnections(cfg),preparationConnections={...map};
 // TikTok is prepared separately until the owner has approved the individual
 // post. Connecting OAuth must never silently consent to an upload.
 if(cfg.publicationStandbyEnabledAt)delete map.tiktok;
 // Only new editions omit disconnected targets; captured plans are never rewritten.
 for(const [platform,id] of Object.entries(map)){const connection=await get('social-connection',id);if(connection?.platform!==platform||connection.status!=='connected'||!connection.targetId)delete map[platform];}
 const platforms=Object.keys(map);
 return {platforms:['website',...platforms],publicationConnections:map,publicationFormats:Object.fromEntries(platforms.map(p=>[p,kind==='gold'?[goldFormatFor(p)]:kind==='guide'?[guideFormatFor(p)]:(PUBLICATION_FORMATS[p]||['video'])])),publicationSpacingMinutes:spacingMinutes(cfg.publicationSpacingMinutes),...(cfg.publicationStandbyEnabledAt?{preparationPolicy:'all-platforms-v1',preparationEpoch:cfg.publicationStandbyEnabledAt,preparationConnections}:{}),...(kind==='gold'?{publicationPolicy:GOLD_PUBLICATION_POLICY}:{})};
}
