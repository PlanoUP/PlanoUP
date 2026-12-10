// Lista as declarações de nível superior com literais grandes (dados embutidos) no bundle.
import fs from 'fs';
import * as acorn from 'acorn';
const src = fs.readFileSync(process.argv[2], 'utf8');
const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
const out = [];
for (const node of ast.body) {
  if (node.type !== 'VariableDeclaration') continue;
  for (const d of node.declarations) {
    if (!d.init) continue;
    const size = d.init.end - d.init.start;
    if ((d.init.type === 'ObjectExpression' || d.init.type === 'ArrayExpression') && size > 1500) {
      out.push({ name: d.id.name, type: d.init.type, start: d.init.start, end: d.init.end, size,
        head: src.slice(d.init.start, d.init.start + 160).replace(/\s+/g, ' ') });
    }
  }
}
out.sort((a, b) => a.start - b.start);
for (const o of out) console.log(o.name, o.type, o.start, o.size, '|', o.head);
fs.writeFileSync('inventory.json', JSON.stringify(out, null, 1));
