const assert = require('node:assert/strict');
const { localizeRows } = require('../src/lib/localized-content');
const counts = {bible_words:64,bible_characters:40,verses:69,quiz_questions:98};
for(const [kind,count] of Object.entries(counts)){
 const source=require('../data/'+kind+'.json').map((r,i)=>({...r,id:'example-'+i}));
 assert.equal(source.length,count);
 assert.deepEqual(localizeRows(kind,source,'fr'),source);
 assert.deepEqual(localizeRows(kind,source,'invalid'),source);
 assert.deepEqual(localizeRows(kind,source,'mg'),source);
 for(const lang of ['en','es','pt','de']){
   const localized=localizeRows(kind,source,lang);
   assert.equal(localized.length,count);
   for(let i=0;i<count;i++){
    const original=source[i],row=localized[i];
    assert.equal(row.id,original.id);assert.equal(row.difficulty,original.difficulty);assert.equal(row.content_locale,lang);
    if(kind==='quiz_questions'){
      assert.equal(row.game_type,original.game_type);
      assert.equal(row.wrong_answers.length,original.wrong_answers.length);
      assert.equal(new Set([row.correct_answer,...row.wrong_answers]).size,1+row.wrong_answers.length);
      if(row.game_type==='true_false')assert.equal(row.correct_answer,original.correct_answer);
    }
    if(kind==='bible_words')assert.match(row.word.normalize('NFD').replace(/[\u0300-\u036f]/g,''),/^[A-Z]+$/);
    if(kind==='verses'){assert.equal(row.chapter,original.chapter);assert.equal(row.verse_number,original.verse_number);assert.ok(row.text.split(' ').length>=2);}
   }
   if(kind==='bible_words'){
     for(const [difficulty,max] of [['easy',8],['medium',10],['hard',12]])assert.ok(localized.filter(row=>row.difficulty===difficulty&&row.word.length>=3&&row.word.length<=max).length>=8);
   }
 }
}
const q=require('../data/quiz_questions.json')[0];
const edited={...q,correct_answer:'CUSTOM'};
assert.deepEqual(localizeRows('quiz_questions',[edited],'en'),[{...edited,content_locale:'fr'}]);
console.log('271 records across 4 active translated locales; unchanged IDs, difficulty, answer cardinality, French fallback and playable word grids verified.');
