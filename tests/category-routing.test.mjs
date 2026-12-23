import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('category URLs and event memberships remain dynamic and legacy links stable',()=>{
 const ctx={window:{},URLSearchParams,encodeURIComponent};
 runInNewContext(readFileSync(new URL('../assets/js/data.js',import.meta.url),'utf8'),ctx);
 const S=ctx.window.SHRI;
 S.categories.push({id:'new-category',title:'Environment',color:'#228866',glyph:'E'});
 assert.equal(S.categoryPath('science','events'),'science.html?tab=events');
 assert.equal(S.categoryPath('new-category'),'category.html?c=new-category');
 assert.equal(S.categoryPath('new-category','calendar'),'category.html?c=new-category&tab=calendar');
 assert.equal(Array.from(S.eventCategories({category:'science',secondaryCategory:'new-category'}),c=>c.id).join(','),'science,new-category');
 assert.equal(S.eventCategories({category:'science',secondaryCategory:'science'}).length,1);
});
