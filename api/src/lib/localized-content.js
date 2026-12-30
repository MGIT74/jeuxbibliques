'use strict';
// Match the complete French source record, rather than a generated database
// ID. If an editor updates a question or answer, never serve a stale translation.
const locales = new Set(['en','mg','es','pt']);
const fields = {
  bible_words: ['word','hint','category','difficulty'],
  bible_characters: ['name','story_title','story_description','book','difficulty'],
  verses: ['reference','text','book','chapter','verse_number','difficulty','speaker'],
  quiz_questions: ['game_type','question','correct_answer','wrong_answers','explanation','difficulty','category','verse_reference'],
};
const catalogs = {
  bible_words: require('../../data/i18n/bible_words.json'),
  bible_characters: require('../../data/i18n/bible_characters.json'),
  verses: require('../../data/i18n/verses.json'),
  quiz_questions: require('../../data/i18n/quiz_questions.json'),
};
function key(kind, row) {
  return JSON.stringify(fields[kind].map(field => {
    const value = row[field] ?? null;
    // MySQL drivers may return numeric columns as strings.
    if (['chapter','verse_number'].includes(field)) return value===null ? null : Number(value);
    if (field==='wrong_answers' && typeof value==='string') {
      try { return JSON.parse(value); } catch { return value; }
    }
    return value;
  }));
}
const indexes = Object.fromEntries(Object.entries(catalogs).map(([kind,rows])=>[kind,new Map(rows.map(row=>[key(kind,row.source),row.translated]))]));
function localizeRows(kind, rows, requestedLocale) {
  if (!locales.has(requestedLocale)) return rows;
  return rows.map(row=>{
    const translation=indexes[kind].get(key(kind,row))?.[requestedLocale];
    // Preserve all identifiers, difficulty, score-related metadata and all
    // French source fields for rows without a verified matching translation.
    return translation ? {...row,...translation,content_locale:requestedLocale} : {...row,content_locale:'fr'};
  });
}
module.exports={localizeRows};
