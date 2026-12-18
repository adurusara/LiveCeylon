export const audienceFields = {
  targetGroup: {label:'Audience', options:['Everyone','Children','Teens','Youth','Adults','Seniors','Students','Families','Parents','Teachers','Professionals']},
  ageRange: {label:'Ages (e.g. 12-18, 18+ or All ages)'},
  genderFocus: {label:'Gender focus', options:['All genders','Women','Men','Girls','Boys','Non-binary people']},
  eventLabels: {label:'Extra labels (up to 3, comma-separated, e.g. Beginners, Free)'}
};

export function validateAudience(record, fail) {
  for (const [key, field] of Object.entries(audienceFields)) {
    if (record[key] && field.options && !field.options.includes(record[key])) fail(400,'Invalid '+field.label);
  }
  const range = record.ageRange.replace(/[–—]/g,'-').replace(/\s*([-+])\s*/g,'$1');
  if (/^all ages$/i.test(range)) record.ageRange='All ages';
  else if (range) {
    const match=/^(0|[1-9]\d{0,2})(?:\+|-(0|[1-9]\d{0,2}))$/.exec(range);
    if (!match || Number(match[1])>120 || Number(match[2])>120 || Number(match[2])<Number(match[1]))
      fail(400,'Use an age range like 12-18, 18+ or All ages (0 to 120).');
    record.ageRange=range;
  }
  const tags=[...new Set(record.eventLabels.split(',').map(v=>v.trim()).filter(Boolean))];
  if(tags.length>3 || tags.some(v=>v.length>24)) fail(400,'Use up to three labels of 24 characters each.');
  record.eventLabels=tags.join(', ');
}
