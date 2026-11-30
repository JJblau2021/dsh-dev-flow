import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import React from 'react'
import { createRoot } from 'react-dom/client'

const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost/' })
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.Node = dom.window.Node
globalThis.IS_REACT_ACT_ENVIRONMENT = true
globalThis.React = React
globalThis.localStorage = dom.window.localStorage

const out = await build({
  entryPoints: ['src/client/diff-tab.tsx'],
  bundle: true, format: 'esm', write: false,
  jsx: 'transform', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment',
  logLevel: 'silent',
  plugins: [
    { name: 'react', setup(b) { b.onResolve({ filter: /^react$/ }, () => ({ path: process.cwd() + '/tools/react-shim.mjs' })) } },
    { name: 'prims', setup(b) { b.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: process.cwd() + '/tools/preview-shim.mjs' })) } },
    { name: 'css', setup(b) { b.onLoad({ filter: /\.css$/ }, () => ({ contents: 'export default new Proxy({}, { get: (_, k) => String(k) })', loader: 'js' })) } },
  ],
})
const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))

const patch = ['@@ -1,2 +1,2 @@', '-const a = 1', '+const a = 2', ' const b = 3'].join('\n')
const file = { repo: 'repo', path: 'src/a.ts', added: 1, deleted: 1, binary: false, patch }
const snapshot = { workspace: '/ws', tasks: [{ id: 't1', title: 'T', kind: 'dev', status: 'developing', slots: { repo: { number: '01', path: '/ws/repo', branch: 'b', target: 'main', port: 0 } } }] }
const diff = { taskId: 't1', files: process.env.EMPTY === '1' ? [] : [file] }
const calls = []
const call = async (endpoint) => { calls.push(endpoint); return endpoint === 'task-diff' ? diff : snapshot }
const controller = new AbortController()
const root = createRoot(document.getElementById('root'))
root.render(React.createElement(mod.DiffTab, {
  sessionId: 's1', call, t: (k) => k, ui: {},
  useTabInfo: () => ({ tab: { id: 'tab1', navigation: { address: 'dsh-resource://dev-flow-diff/t1/T', revision: 0 }, signal: controller.signal } }),
  openFile: () => {},
  openApps: async () => ({ apps: [{ id: 'cursor', name: 'Cursor' }, { id: 'vscode', name: 'VS Code' }] }),
  openPath: async () => true,
}))
await new Promise((r) => setTimeout(r, 250))
const html = document.getElementById('root').innerHTML
console.log('calls:', calls.join(','))
console.log('files shown:', !html.includes('review.empty'))
console.log('has df-openin:', html.includes('df-openin'))
console.log('main disabled:', /df-openin-main[^>]*disabled/.test(html))

// 菜单结构：图标 + 名称 + 勾选 + 分隔线
const more = document.querySelector('.df-openin-more')
more?.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
await new Promise((r) => setTimeout(r, 60))
const menuHtml = document.getElementById('root').innerHTML
console.log('menu icons:', (menuHtml.match(/df-openin-appicon/g) ?? []).length)
console.log('has check:', menuHtml.includes('df-openin-check'))
