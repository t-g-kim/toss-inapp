// 로컬 검증용: node scripts/run-local.mjs
import { collectData } from '../src/collect.mjs';
const data = await collectData();
console.log(JSON.stringify({
  today: data.today,
  groups: data.quizzes.map(q => ({ app: q.app, items: q.items.length })),
  errors: data.errors,
}, null, 2));
