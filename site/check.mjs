// 內容檢查：結構齊全、測驗題數、大陸用語、原文錨點是否存在。
// 用法：node check.mjs   （有問題時結束代碼為 1）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chapters } from './chapters.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const readme = fs.readFileSync(path.resolve(here, '..', 'README.md'), 'utf8').split(/\r?\n/);

// GitHub 標題錨點（含 setext 標題）
const anchors = new Set();
const gh = t => t.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
readme.forEach((l, i) => {
  const m = l.match(/^#{1,6}\s+(.+?)\s*#*$/);
  if (m) anchors.add(gh(m[1]));
  if (/^(-{2,}|={2,})$/.test(l) && i > 0 && readme[i - 1].trim()) anchors.add(gh(readme[i - 1]));
});

const required = ['這幾年的變化', '延伸閱讀'];
const banned = ['服務器', '數據庫', '網絡', '默認', '賬號', '賬戶', '軟件', '內存', '視頻', '信息', '質量', '程序員', '鏈接', '文件夾', '激活'];
let problems = 0;
const report = [];

for (const c of chapters) {
  const f = path.join(here, 'content', c.slug + '.md');
  const issues = [];
  if (!fs.existsSync(f)) { report.push(`❌ ${c.slug}：檔案不存在`); problems++; continue; }
  const md = fs.readFileSync(f, 'utf8');
  if (!/^# /m.test(md)) issues.push('缺少 # 標題');
  for (const h of required) if (!new RegExp(`^## ${h}`, 'm').test(md)) issues.push(`缺少「${h}」`);
  const quiz = (md.match(/<summary>/g) || []).length;
  if (c.slug !== 'further-reading' && quiz < 3) issues.push(`測驗只有 ${quiz} 題`);
  if ((md.match(/<details>/g) || []).length !== (md.match(/<\/details>/g) || []).length) issues.push('<details> 未成對');
  for (const w of banned) if (md.includes(w)) issues.push(`用語「${w}」`);
  for (const m of md.matchAll(/github\.com\/open-guides\/og-aws(?:\/blob\/master\/README\.md)?#([\w-]+)/g))
    if (!anchors.has(m[1])) issues.push(`原文錨點不存在 #${m[1]}`);
  if (/\$\$|\\frac|\\sum/.test(md)) issues.push('含 LaTeX');
  const lines = md.split('\n').length;
  if (issues.length) problems += issues.length;
  report.push(`${issues.length ? '⚠️' : '✅'} ${c.slug.padEnd(20)} ${String(lines).padStart(4)} 行  測驗 ${quiz} 題${issues.length ? '  → ' + issues.join('；') : ''}`);
}
console.log(report.join('\n'));
console.log(problems ? `\n共 ${problems} 個問題` : '\n全部通過');
process.exit(problems ? 1 : 0);
