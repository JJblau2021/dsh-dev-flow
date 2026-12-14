import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// 面板的组件引用若漏了 import，esbuild 不会报错，运行时才会抛 ReferenceError。
// 这里重新构建一次客户端，再静态检查构建产物里每个 createElement 的组件都有定义。
const root = new URL('..', import.meta.url);

execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'ignore' });
const bundle = readFileSync(new URL('client.js', root), 'utf8');

function defined(name) {
  return new RegExp(`(?:function|class)\\s+${name}\\b`, 'u').test(bundle)
    || new RegExp(`(?:var|let|const)\\s+${name}\\b`, 'u').test(bundle);
}

test('the built client defines every component it renders', () => {
  const used = new Set([...bundle.matchAll(/React\.createElement\(([A-Za-z_$][\w$]*)(?=[,)\s])/gu)].map((match) => match[1]));
  const missing = [...used].filter((name) => name !== 'React' && !defined(name));
  assert.deepEqual(missing, [], `client.js 渲染了未定义的组件：${missing.join(', ')}`);
});

test('the comparison component is in the bundle', () => {
  assert.match(bundle, /function FileDiff\(/u);
});

test('css module class names are scoped to the panel', () => {
  // 面板样式注入 document.head，全局生效；类名必须带文件哈希，不能是裸的 .text/.line。
  assert.match(bundle, /df-text-[0-9a-f]{6}/u);
  const registered = [...bundle.matchAll(/register\("((?:[^"\\]|\\.)*)"\)/gu)].map((match) => JSON.parse(`"${match[1]}"`));
  const css = registered.join('\n');
  assert.notEqual(css, '');
  assert.deepEqual([...css.matchAll(/\.(text|line|header|body|status|number)\s*(?=[,{:[])/gu)].map((match) => match[0]), []);
});

// 同类的另一种翻车：调用了一个并不存在的函数（例如删了实现但漏了调用点），
// esbuild 同样不报错。这里把「小写开头、直接以标识符形式调用」的名字挑出来，
// 逐个确认在构建产物里有声明，或者是内置/全局的名字。
const CALLABLE_GLOBALS = new Set([
  'if', 'for', 'while', 'switch', 'catch', 'return', 'typeof', 'function', 'await', 'new', 'super',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent',
  'structuredClone', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'console', 'Math', 'JSON', 'Object', 'Array', 'String', 'Number', 'Boolean', 'Date', 'RegExp',
  'Promise', 'Map', 'Set', 'WeakMap', 'Error', 'Symbol', 'Intl', 'Blob', 'URL', 'fetch',
  'require', 'decodeURI', 'encodeURI', 'escape', 'unescape', 'eval', 'String',
]);

test('the built client calls only functions it declares', () => {
  const declared = new Set();
  for (const match of bundle.matchAll(/(?:function|class)\s+([A-Za-z_$][\w$]*)/gu)) declared.add(match[1]);
  for (const match of bundle.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)/gu)) declared.add(match[1]);
  // 形参与解构出来的名字同样算已定义（React 的 setState、事件回调都在这里）。
  const collect = (text) => {
    for (const part of text.split(',')) {
      const name = part.trim().replace(/\s*=.*$/su, '').replace(/^[.{[]+|[}\]]+$/gu, '').trim();
      const plain = name.split(':').pop()?.trim() ?? '';
      if (/^[A-Za-z_$][\w$]*$/u.test(plain)) declared.add(plain);
      if (/^[A-Za-z_$][\w$]*$/u.test(name)) declared.add(name);
    }
  };
  for (const match of bundle.matchAll(/(?:function[^(]*|\()?\s*\(([^()]*)\)\s*=?>?/gu)) collect(match[1]);
  // 数组/对象解构出来的名字（React 的 [x, setX] = useState 全在这里）。
  for (const match of bundle.matchAll(/(?:const|let|var)\s*[[{]([^\]}]*)[\]}]/gu)) collect(match[1]);
  // 类/对象里的方法简写（static getDerivedStateFromError、render…）。
  for (const match of bundle.matchAll(/(?:^|[\s;{}])([A-Za-z_$][\w$]*)\s*\([^()]*\)\s*\{/gu)) declared.add(match[1]);
  const called = new Set(
    [...bundle.matchAll(/(?:^|[^.\w$])([a-z][\w$]*)\s*\(/gmu)].map((match) => match[1]),
  );
  const missing = [...called]
    .filter((name) => !CALLABLE_GLOBALS.has(name) && !declared.has(name))
    // CSS 关键字（minmax/rgba 等）与语言关键字会出现在字符串里，这里按白名单跳过。
    .filter((name) => !/^(?:factory|transform|if|for|while|switch|catch|return|typeof|void|async|await|new|not|var|media|calc|rgba|rgb|min|max|minmax|repeat|rotate|translate|translateX|gradient|has|mix|bezier|blur|saturate)$/u.test(name));
  assert.deepEqual(missing, [], `client.js 调用了未定义的函数：${missing.join(', ')}`);
});
