export const TOP_DISPLAY_SECTIONS=Object.freeze([
 ['featured','Nổi bật'],
 ['ring','Nhẫn'],
 ['necklace','Dây'],
 ['pendant','Mặt dây'],
 ['earring','Bông tai'],
 ['bracelet','Lắc tay'],
 ['bangle','Vòng'],
 ['gold-group','Sản phẩm 999.9 / 980']
]);
export const SECTION_CHILDREN=Object.freeze({
 ring:Object.freeze([['ring-men','Nhẫn nam'],['ring-women','Nhẫn nữ'],['ring-couple','Nhẫn cặp']]),
 necklace:Object.freeze([['necklace-pendant','Dây có mặt'],['necklace-plain','Dây lẻ']]),
 bangle:Object.freeze([['bangle-baby','Vòng em bé'],['bangle-adult','Vòng người lớn']])
});
export const CHILD_TO_PARENT=Object.freeze({
 'ring-men':'ring','ring-women':'ring','ring-couple':'ring',
 'necklace-pendant':'necklace','necklace-plain':'necklace',
 'bangle-baby':'bangle','bangle-adult':'bangle'
});
export const DISPLAY_SECTIONS=Object.freeze([
 ['featured','Nổi bật'],
 ['ring','Nhẫn'],['ring-men','Nhẫn nam'],['ring-women','Nhẫn nữ'],['ring-couple','Nhẫn cặp'],
 ['necklace','Dây'],['necklace-pendant','Dây có mặt'],['necklace-plain','Dây lẻ'],
 ['pendant','Mặt dây'],
 ['earring','Bông tai'],
 ['bracelet','Lắc tay'],
 ['bangle','Vòng'],['bangle-baby','Vòng em bé'],['bangle-adult','Vòng người lớn'],
 ['gold-group','Sản phẩm 999.9 / 980']
]);
export function productSections(p){return [...new Set(Array.isArray(p?.displaySections)?p.displaySections.filter(x=>DISPLAY_SECTIONS.some(([id])=>id===x)):[])];}
export function toggleProductSection(current,section,checked){
 const set=new Set(Array.isArray(current)?current.filter(x=>DISPLAY_SECTIONS.some(([id])=>id===x)):[]);
 const parent=CHILD_TO_PARENT[section];
 if(checked){
  set.add(section);
  if(parent)set.add(parent);
 }else{
  set.delete(section);
  const children=SECTION_CHILDREN[section];
  if(children)for(const [cid] of children)set.delete(cid);
 }
 return [...set];
}
export function inProductSection(p,section){
 const sections=productSections(p);
 if(!p?.published||!p?.available)return false;
 if(section==='all')return sections.length>0;
 const children=SECTION_CHILDREN[section];
 if(children)return sections.includes(section)||children.some(([cid])=>sections.includes(cid));
 return sections.includes(section);
}
