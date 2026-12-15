/**
 * 由 scripts/build.mjs 从 src/client 构建。不要手改这个文件。
 */
window.__ModuleLoader__.load({
  id: '@jjblau2021/dsh-dev-flow',
  factory(require) {
    const loaded = require('react');
    const React = loaded && typeof loaded.useState === 'function' ? loaded : loaded.default;
    const module = { exports: {} };
    const exports = module.exports;
    "use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all2) => {
  for (var name in all2)
    __defProp(target, name, { get: all2[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/client/diff.ts
var DIFF_TYPE_ID = "@jjblau2021/dsh-dev-flow/diff";
var DIFF_KIND = "devFlowDiff";
var DIFF_SCHEME = "dsh-resource://dev-flow-diff/";
var DIFF_PATTERN = "dsh-resource://dev-flow-diff/**";
function diffAddress(target) {
  const title = target.title === "" ? target.taskId : target.title;
  return DIFF_SCHEME + [target.taskId, title].map((part) => encodeURIComponent(part)).join("/");
}
function parseDiffAddress(address) {
  if (address === void 0 || !address.startsWith(DIFF_SCHEME)) return void 0;
  const parts = address.slice(DIFF_SCHEME.length).split("/");
  if (parts.length !== 2) return void 0;
  try {
    const [taskId, title] = parts.map((part) => decodeURIComponent(part));
    if (taskId === "") return void 0;
    return { taskId, title: title === "" ? taskId : title };
  } catch {
    return void 0;
  }
}
function diffTitle(address) {
  return parseDiffAddress(address)?.title ?? "";
}
function navigatedIndex(params) {
  const index = params?.index;
  return typeof index === "number" && Number.isSafeInteger(index) && index >= 0 ? index : void 0;
}
function absoluteFileAddress(path) {
  const normalized = path.replace(/\\/gu, "/");
  const unc = normalized.startsWith("//");
  const absolute = normalized.replace(/^\/+/, "");
  const encoded = absolute.split("/").map((segment) => encodeURIComponent(segment).replace(/%3A/giu, ":")).join("/");
  return `dsh-resource://file/absolute/${unc ? "/" : ""}${encoded}`;
}
function sessionFileAddress(sessionId, path) {
  const normalized = path.replace(/\\/gu, "/").replace(/^(?:\.\/)+/u, "").replace(/^\/+/, "");
  const encoded = normalized.split("/").map((segment) => encodeURIComponent(segment).replace(/%3A/giu, ":")).join("/");
  return `dsh-resource://file/session/${encodeURIComponent(sessionId)}/${encoded}`;
}
function diffLabelsOf(t) {
  const fallback = {
    "diff.loading": "\u52A0\u8F7D\u4E2D",
    "diff.missing": "\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728",
    "diff.error": "\u8BFB\u53D6\u5931\u8D25",
    "presented.retry": "\u91CD\u8BD5",
    "diff.binary": "\u4E8C\u8FDB\u5236\u6587\u4EF6",
    "diff.oversized": "\u6587\u4EF6\u8FC7\u5927",
    "diff.coarse": "\u5927\u7EB2\u6A21\u5F0F",
    "diff.truncated": "\u53EA\u663E\u793A\u524D {count} \u884C"
  };
  return (key, params) => {
    const localized = t(key);
    const text = localized === key || localized === "" ? fallback[key] ?? key : localized;
    return params ? text.replace(/\{(\w+)\}/gu, (whole, name) => params[name] ?? whole) : text;
  };
}
function hunksFromPatch(patch) {
  const hunks = [];
  let current = null;
  for (const line of patch.split("\n")) {
    const head = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/u.exec(line);
    if (head !== null) {
      current = { oldStart: Number(head[1]), oldLines: Number(head[2] ?? 1), newStart: Number(head[3]), newLines: Number(head[4] ?? 1), lines: [] };
      hunks.push(current);
      continue;
    }
    if (current === null) continue;
    if (line.startsWith("\\")) continue;
    if (line.startsWith("diff --git") || line.startsWith("index ") || line.startsWith("--- ") || line.startsWith("+++ ")) {
      current = null;
      continue;
    }
    if (line === "") continue;
    current.lines.push(line);
  }
  return hunks;
}
function diffStateOf(file) {
  if (file.binary) return { kind: "binary", path: file.path, display: file.path };
  return {
    kind: "text",
    path: file.path,
    display: file.path,
    before: !/^--- \/dev\/null$/mu.test(file.patch),
    after: !/^\+\+\+ \/dev\/null$/mu.test(file.patch),
    hunks: file.hunks?.length ? file.hunks : hunksFromPatch(file.patch),
    coarse: false
  };
}

// src/client/panel/parts.tsx
var React2 = __toESM(require("react"), 1);
var import_react = require("react");

// src/client/panel/store.ts
var PREFIX = "dev-flow:panels:";
var VERSION = 2;
function storage() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
function readPaneLayout(group) {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(PREFIX + group);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || !Array.isArray(value.order) || value.version !== VERSION) {
      store.removeItem(PREFIX + group);
      return null;
    }
    return {
      order: value.order.filter((key) => typeof key === "string"),
      sizes: value.sizes ?? {},
      ...typeof value.total === "number" && value.total > 0 ? { total: value.total } : {},
      version: VERSION,
      collapsed: value.collapsed ?? {}
    };
  } catch {
    return null;
  }
}
function writePaneLayout(group, layout) {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(PREFIX + group, JSON.stringify({ ...layout, version: VERSION }));
  } catch {
  }
}

// df:dev-flow:css-registry
var chunks = [];
function register(text) {
  chunks.push(text);
}
function all() {
  return chunks.join("\n");
}

// src/client/panel/ui.module.css
register("/* \u9762\u677F UI \u57FA\u7840\u4EF6\uFF1A\u9875\u5934\u3001\u5B50\u9762\u677F\u3001\u5217\u8868\u9879\u3001\u72B6\u6001\u3001\u952E\u503C\u4E0E\u8868\u5355\u3002\n   \u989C\u8272\u3001\u5706\u89D2\u3001\u5B57\u53F7\u5168\u90E8\u53D6 DSH \u8BED\u4E49\u53D8\u91CF\uFF0C\u4E0D\u5199\u5B57\u9762\u8272\u503C\u3002 */\n\n.df-pane-edbe86 {\n  position: absolute;\n  inset: 0;\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  min-height: 0;\n  color: var(--dsw-alias-label-primary);\n  font-size: 13px;\n  line-height: 20px;\n}\n\n/* \u2500\u2500 \u9875\u5934\uFF1A\u6587\u672C tab + \u65F6\u95F4 + \u5237\u65B0 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\n.df-head-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  flex: none;\n  height: 38px;\n  padding: 0 8px 0 16px;\n  border-bottom: 0.5px solid var(--dsw-alias-border-l3);\n}\n\n.df-tab-edbe86,\n.df-tabOn-edbe86 {\n  appearance: none;\n  border: 0;\n  flex: none;\n  padding: 0 10px;\n  height: 26px;\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 20px;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: color 0.1s ease, background 0.1s ease;\n}\n\n/* \u7B2C\u4E00\u4E2A tab \u7684\u5185\u8FB9\u8DDD\u62B5\u6D88\u6389\uFF0C\u8BA9\u6587\u5B57\u4E0E\u9875\u5934\u5DE6\u5185\u8FB9\u8DDD\uFF0816px\uFF09\u4E25\u683C\u5BF9\u9F50 */\n.df-tab-edbe86:first-of-type,\n.df-tabOn-edbe86:first-of-type {\n  margin-left: -10px;\n}\n\n.df-tab-edbe86:hover {\n  color: var(--dsw-alias-label-primary);\n}\n\n.df-tab-edbe86:focus-visible,\n.df-tabOn-edbe86:focus-visible {\n  outline: 1px solid var(--dsw-alias-border-l2);\n  outline-offset: 1px;\n}\n\n.df-tabOn-edbe86 {\n  color: var(--dsw-alias-label-primary);\n  font-weight: 500;\n}\n\n@media (hover: hover) {\n  .df-tab-edbe86:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n    color: var(--dsw-alias-label-primary);\n  }\n}\n\n.df-stamp-edbe86 {\n  margin-left: auto;\n  padding: 0 8px 0 12px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n  line-height: 16px;\n  font-variant-numeric: tabular-nums;\n}\n\n.df-iconButton-edbe86 {\n  appearance: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  width: 26px;\n  height: 26px;\n  border: 0;\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  cursor: pointer;\n}\n\n.df-iconButton-edbe86:disabled {\n  color: var(--dsw-alias-label-tertiary);\n  cursor: not-allowed;\n}\n\n@media (hover: hover) {\n  .df-iconButton-edbe86:not(:disabled):hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n    color: var(--dsw-alias-label-primary);\n  }\n}\n\n@media (hover: hover) {\n  .df-iconButton-edbe86:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n    color: var(--dsw-alias-label-primary);\n  }\n}\n\n/* \u2500\u2500 \u5B50\u9762\u677F \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\n.df-group-edbe86 {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: hidden;\n}\n\n.df-panel-edbe86 {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  flex: 0 0 auto;\n  min-height: 0;\n  overflow: hidden;\n  border-top: 0.5px solid var(--dsw-alias-border-l3);\n  /* \u6298\u53E0/\u5C55\u5F00\u65F6\u9AD8\u5EA6\u5E73\u6ED1\u8FC7\u6E21\uFF1B\u62D6\u62FD\u671F\u95F4\u5173\u6389\uFF0C\u907F\u514D\u8DDF\u4E0D\u4E0A\u6307\u9488\u3002 */\n  transition: flex-basis 180ms cubic-bezier(0.2, 0.7, 0.3, 1);\n}\n\n.df-groupResizing-edbe86 .df-panel-edbe86,\n.df-groupMoving-edbe86 .df-panel-edbe86 {\n  transition: none;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .df-panel-edbe86 {\n    transition: none;\n  }\n}\n\n/* \u4E0A\u8FB9\u6846\u5C31\u662F\u62D6\u62FD\u624B\u67C4\uFF1A\u70ED\u533A\u76D6\u5728\u8FB9\u6846\u4E0A\u4E0B\u5404 5px\u3002\n   \u6CE8\u610F .df-panel-edbe86 \u662F overflow:hidden\uFF0C\u865A\u7EBF\u5FC5\u987B\u843D\u5728\u9762\u677F\u5185\u90E8\u90A3\u534A\u533A\uFF08grip \u5185 top>=5\uFF09\uFF0C\n   \u5426\u5219\u4F1A\u88AB\u88C1\u6389\u2014\u2014\u4E4B\u524D\u300C\u60AC\u505C\u6CA1\u9AD8\u4EAE\u300D\u5C31\u662F\u8FD9\u4E2A\u539F\u56E0\u3002 */\n.df-grip-edbe86 {\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: -5px;\n  height: 11px;\n  z-index: 2;\n  cursor: row-resize;\n  background: transparent;\n  touch-action: none;\n}\n\n/* \u901A\u680F\u7EC6\u7EBF\uFF08\u843D\u70B9\u5373\u5206\u5272\u7EBF\u4F4D\u7F6E\uFF09 */\n.df-grip-edbe86::after {\n  content: '';\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: 5px;\n  height: 1px;\n  background: transparent;\n  transition: background-color 120ms ease;\n}\n\n/* \u5C45\u4E2D\u6293\u624B\uFF1A\u5BBD 28\u3001\u9AD8 3 \u7684\u5706\u89D2\u77ED\u6A2A\uFF0C\u544A\u8BC9\u7528\u6237\u8FD9\u91CC\u80FD\u62D6 */\n.df-grip-edbe86::before {\n  content: '';\n  position: absolute;\n  left: 50%;\n  top: 4px;\n  width: 28px;\n  height: 3px;\n  margin-left: -14px;\n  border-radius: 2px;\n  background: transparent;\n  transition: background-color 120ms ease;\n}\n\n@media (hover: hover) {\n  .df-grip-edbe86:hover::after {\n    height: 2px;\n    background: var(--dsw-alias-label-secondary);\n  }\n  .df-grip-edbe86:hover::before {\n    background: var(--dsw-alias-label-secondary);\n  }\n}\n.df-grip-edbe86:focus-visible::after,\n.df-grip-edbe86:focus-visible::before {\n  background: var(--dsw-alias-label-secondary);\n}\n.df-gripActive-edbe86::after {\n  height: 2px;\n  background: var(--dsw-alias-label-primary);\n}\n.df-gripActive-edbe86::before {\n  background: var(--dsw-alias-label-primary);\n}\n/* \u62D6\u52A8\u5206\u9694\u6761\u65F6\u6574\u7EC4\u4E0D\u5403\u6307\u9488\u3001\u6587\u672C\u4E0D\u9009\u4E2D\uFF0C\u5149\u6807\u4FDD\u6301\u4E0A\u4E0B\u7BAD\u5934\u3002 */\n.df-groupResizing-edbe86 {\n  cursor: row-resize;\n  user-select: none;\n}\n.df-groupResizing-edbe86 * {\n  cursor: row-resize !important;\n  user-select: none !important;\n}\n/* \u62D6\u52A8\u6807\u9898\u6362\u5E8F\uFF1A\u88AB\u62D6\u7684\u5757\u534A\u900F\u660E\uFF0C\u843D\u70B9\u753B\u4E00\u6761 2px \u7684\u7EBF\u3002 */\n.df-panelMoving-edbe86 {\n  opacity: 0.55;\n}\n/* \u300C\u5DF2\u62FF\u8D77\u300D\uFF1A\u6807\u9898\u6761\u6362\u6210\u6D45\u8272\u586B\u5145 + \u865A\u7EBF\u63CF\u8FB9\uFF0C\u660E\u786E\u8FD9\u4E00\u5757\u6B63\u5728\u88AB\u62D6\u3002 */\n.df-panelMoving-edbe86 > .df-panelHead-edbe86 {\n  cursor: grabbing;\n  background: var(--dsw-alias-interactive-bg-hover);\n  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l2);\n  border-radius: 6px;\n}\n.df-dragGhost-edbe86 {\n  position: fixed;\n  gap: 6px;\n  max-width: 240px;\n  z-index: 20;\n  display: inline-flex;\n  align-items: center;\n  height: 24px;\n  padding: 0 10px;\n  border-radius: 6px;\n  border: 0.5px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  color: var(--dsw-alias-label-primary);\n  font-size: 13px;\n  line-height: 20px;\n  white-space: nowrap;\n  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);\n  pointer-events: none;\n}\n/* VS Code \u5F0F\u63D2\u5165\u7EBF\uFF1A2px \u4E3B\u8272\u7EBF + \u4E24\u7AEF\u5C0F\u5706\u5934\u3002 */\n.df-dropLine-edbe86 {\n  position: fixed;\n  height: 2px;\n  z-index: 999;\n  border-radius: 1px;\n  background: var(--dsw-alias-label-primary);\n  box-shadow: 0 0 0 1px var(--dsw-alias-bg-base);\n  pointer-events: none;\n}\n.df-dropLine-edbe86::before,\n.df-dropLine-edbe86::after {\n  content: '';\n  position: absolute;\n  top: -1px;\n  width: 4px;\n  height: 4px;\n  border-radius: 50%;\n  background: inherit;\n}\n.df-dropLine-edbe86::before { left: -2px; }\n.df-dropLine-edbe86::after { right: -2px; }\n\n.df-group-edbe86>.df-panel-edbe86:first-child {\n  border-top: 0;\n}\n\n.df-panelHead-edbe86 {\n  appearance: none;\n  outline: none;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex: none;\n  width: auto;\n  margin: 0 8px;\n  /* \u6807\u9898\u884C\u8981\u653E\u5F97\u4E0B 26px \u7684\u56FE\u6807\u952E\uFF1A26 + \u4E0A\u4E0B\u5404 2px */\n  height: 30px;\n  /* \u53F3\u4FA7\u8865\u4E0A\u5185\u5BB9\u533A\u4E3A\u6EDA\u52A8\u6761\u9884\u7559\u7684\u5BBD\u5EA6\uFF0C\u6807\u9898\u529F\u80FD\u533A\u4E0E\u5217\u8868\u884C\u53F3\u7F18\u5BF9\u9F50 */\n  padding: 0 calc(8px + var(--df-gutter, 0px)) 0 8px;\n  border: 0;\n  border-radius: 0;\n  cursor: grab;\n  background: transparent;\n  color: var(--dsw-alias-label-tertiary);\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  transition: color 120ms ease;\n}\n\n/* \u53EA\u9760\u58A8\u8272\u4E0E\u7BAD\u5934\u53D8\u6DF1\u8868\u793A\u53EF\u70B9\uFF1A\u6574\u884C\u94FA\u5E95\u8272\u4F1A\u50CF\u201C\u88AB\u9009\u4E2D\u201D\uFF0C\u592A\u91CD */\n@media (hover: hover) {\n  .df-panelHead-edbe86:hover {\n    color: var(--dsw-alias-label-secondary);\n  }\n\n  .df-panelHead-edbe86:hover .df-headStatus-edbe86 {\n    color: var(--dsw-alias-label-secondary);\n  }\n\n  .df-panelHead-edbe86:hover .df-panelChev-edbe86 {\n  transition: transform 150ms ease;\n    color: var(--dsw-alias-label-secondary);\n  }\n}\n\n.df-panelHead-edbe86:active {\n  color: var(--dsw-alias-label-primary);\n}\n\n/* \u6807\u9898\u4E0A\u4E0D\u753B\u4EFB\u4F55\u76D2\u5B50\uFF1A\u65E0\u5E95\u8272\u3001\u65E0\u63CF\u8FB9\u3001\u65E0\u5706\u89D2 */\n.df-panelHead-edbe86::before,\n.df-panelHead-edbe86::after {\n  content: none;\n}\n\n/* \u70B9\u51FB\u540E\u4E0D\u8981\u7559\u4E0B\u4E00\u4E2A\u65B9\u6846\uFF1A\u9F20\u6807\u70B9\u51FB\u7ED9 background \u53CD\u9988\uFF0C\u952E\u76D8\u805A\u7126\u624D\u663E\u793A\u6D45\u5E95\u3002\n   \u5BBF\u4E3B\u9875\u9762\u7ED9 button \u7684 :focus-visible \u63CF\u8FB9\u4F18\u5148\u7EA7\u66F4\u9AD8\uFF0C\u8FD9\u91CC\u663E\u5F0F\u538B\u6389\u3002 */\n.df-panelHead-edbe86:focus,\n.df-panelHead-edbe86:focus-visible,\n.df-panelHead-edbe86:focus-within {\n  outline: none !important;\n  box-shadow: none !important;\n}\n\n.df-panelHead-edbe86:focus-visible {\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-panelTitle-edbe86 {\n  font-size: 13px;\n  font-weight: 400;\n  white-space: nowrap;\n}\n\n.df-panelCount-edbe86 {\n  color: inherit;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n}\n\n.df-panelTail-edbe86 {\n  margin-left: auto;\n  display: inline-flex;\n  align-items: center;\n  /* \u4E0E\u884C\u5185 .df-trailActions-edbe86 \u7684\u95F4\u8DDD\u4E00\u81F4\uFF0C\u4E24\u9897\u56FE\u6807\u952E\u624D\u4F1A\u843D\u5728\u540C\u4E00\u5217 */\n  gap: 2px;\n  min-width: 0;\n  /* \u4E0E .df-trailActions-edbe86 \u540C\u4E00\u4EFD\u8865\u507F\uFF1A26px \u76D2\u91CC 16px \u5B57\u5F62\u5185\u7F29 5px + \u56FE\u6807\u81EA\u8EAB\u7EA6 2px \u7559\u767D\uFF0C\n     \u4E0D\u8865\u7684\u8BDD\u6807\u9898\u4E0A\u7684\u56FE\u6807\u4F1A\u6BD4\u5217\u8868\u884C\u53F3\u79FB 7px */\n  margin-right: -7px;\n}\n\n/* \u5206\u533A\u6536\u8D77\u65F6\uFF0C\u6807\u9898\u53F3\u4FA7\u7684\u529F\u80FD\u533A\u6574\u5757\u4E0D\u5C55\u793A */\n.df-panelCollapsed-edbe86 .df-panelTail-edbe86 {\n  display: none;\n}\n\n/* \u529F\u80FD\u533A\u91CC\u7684\u77ED\u63D0\u793A\uFF08\u5DF2\u9009 N / \u5931\u8D25\u539F\u56E0\uFF09 */\n.df-tailText-edbe86 {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  margin-right: 4px;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-headStatus-edbe86 {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 11px;\n  line-height: 16px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-panelChev-edbe86 {\n  display: inline-flex;\n  /* \u653E\u5230\u6807\u9898\u5DE6\u4FA7\uFF1A\u5DE6\u4FA7\u7559\u767D\u62B5\u6D88 chevron \u58A8\u8FF9\u5728 24 viewBox \u91CC\u7684\u5185\u7F29 */\n  margin-left: -3px;\n  margin-right: 2px;\n  color: var(--dsw-alias-label-tertiary);\n  transform: rotate(0deg);\n  transition: transform 120ms ease;\n}\n\n.df-panelOpen-edbe86 .df-headStatus-edbe86 {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 11px;\n  line-height: 16px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-panelOpen-edbe86 .df-panelChev-edbe86 {\n  transform: rotate(90deg);\n}\n\n.df-panelBody-edbe86 {\n  flex: 1;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n  overflow: auto;\n  /* \u65E0\u8BBA\u6709\u6CA1\u6709\u6EDA\u52A8\u6761\uFF0C\u53F3\u4FA7\u90FD\u9884\u7559\u540C\u6837\u5BBD\u5EA6\uFF1A\u5185\u5BB9\u53F3\u7F18\u4E0D\u4F1A\u56E0\u4E3A\u6EDA\u52A8\u6761\u51FA\u73B0/\u6D88\u5931\u800C\u8DF3\u52A8 */\n  scrollbar-gutter: stable;\n  padding-bottom: 4px;\n}\n\n/* \u2500\u2500 \u865A\u62DF\u5217\u8868 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\n.df-virtualList-edbe86 {\n  position: relative;\n  flex: none;\n}\n\n.df-virtualRow-edbe86 {\n  position: absolute;\n  left: 0;\n  right: 0;\n}\n\n/* \u6298\u53E0\u65F6 body \u4ECD\u5728\u6D41\u91CC\uFF0C\u7531\u5206\u533A\u9AD8\u5EA6\u88C1\u5207\uFF0C\u8FD9\u6837\u6536\u8D77/\u5C55\u5F00\u65F6\u5185\u5BB9\u662F\u8DDF\u7740\u9AD8\u5EA6\u4E00\u8D77\u88AB\u88C1\u5F00\u7684 */\n.df-panelCollapsed-edbe86 .df-panelBody-edbe86 {\n  overflow: hidden;\n}\n\n.df-panelOpen-edbe86 {\n  flex-grow: 1;\n}\n\n.df-sash-edbe86 {\n  flex: none;\n  height: 9px;\n  cursor: row-resize;\n  position: relative;\n}\n\n.df-sash-edbe86::after {\n  content: '';\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: 3px;\n  height: 1px;\n  background: transparent;\n}\n\n@media (hover: hover) {\n  .df-sash-edbe86:hover::after {\n    background: var(--dsw-alias-border-l2);\n  }\n}\n\n.df-sashActive-edbe86::after {\n  background: var(--dsw-alias-border-l2);\n}\n\n/* \u2500\u2500 \u5217\u8868\u9879 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\n.df-item-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  height: 38px;\n  padding: 0 16px;\n  border-radius: var(--dsw-radius-sm, 6px);\n  color: var(--dsw-alias-label-primary);\n}\n\n/* \u53EF\u70B9\u7684\u884C\u4E00\u5B9A\u6709\u53CD\u9988\uFF1A\u6307\u9488 + \u60AC\u505C\u5E95\u8272\uFF0C\u5426\u5219\u7528\u6237\u4E0D\u77E5\u9053\u80FD\u70B9\u3002 */\n.df-item-edbe86[role='button'] {\n  cursor: pointer;\n}\n\n.df-item-edbe86[role='button']:focus-visible {\n  outline: 2px solid var(--dsw-alias-border-l2);\n  outline-offset: -2px;\n}\n\n@media (hover: hover) {\n  .df-item-edbe86[role='button']:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n\n.df-itemSub-edbe86 {\n  height: 30px;\n  padding-left: 44px;\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n@media (hover: hover) {\n  .df-item-edbe86:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n\n.df-itemOn-edbe86 {\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n\n.df-icon-edbe86 {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  width: 20px;\n  height: 20px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-name-edbe86 {\n  flex: 1;\n  min-width: 0;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n/* \u6807\u9898 + \u5206\u652F\u4F5C\u4E3A\u4E00\u6574\u6BB5\u6587\u5B57\u53C2\u4E0E\u7701\u7565\u4E0E\u6EDA\u52A8 */\n.df-nameRun-edbe86 {\n  display: inline;\n  transform: translateX(0);\n}\n\n/* \u60AC\u505C\u6EDA\u52A8\uFF1A\u53BB\u6389\u7701\u7565\u53F7\uFF0C\u4E24\u4FA7\u6E10\u53D8\u6DE1\u51FA\uFF0C\u6574\u6BB5\u5300\u901F\u5E73\u79FB */\n.df-name-edbe86[data-scroll='on'] {\n  text-overflow: clip;\n  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 14px), transparent 100%);\n  mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 14px), transparent 100%);\n}\n\n.df-name-edbe86[data-scroll='on'] .df-nameRun-edbe86 {\n  display: inline-block;\n  transform: translateX(var(--scroll-shift, 0));\n  transition: transform var(--scroll-duration, 2.4s) linear;\n}\n\n/* \u6EDA\u5230\u5E95\uFF1A\u53EA\u5269\u5DE6\u7F18\u6DE1\u51FA\uFF0C\u53F3\u7F18\u906E\u7F69\u64A4\u6389 */\n.df-name-edbe86[data-scroll='done'] {\n  text-overflow: clip;\n  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 10px);\n  mask-image: linear-gradient(90deg, transparent 0, #000 10px);\n}\n\n.df-name-edbe86[data-scroll='done'] .df-nameRun-edbe86 {\n  display: inline-block;\n  transform: translateX(var(--scroll-shift, 0));\n}\n\n.df-name-edbe86[data-scroll='off'] .df-nameRun-edbe86 {\n  transition: transform 180ms ease;\n}\n\n.df-nameText-edbe86 {\n  flex: 0 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.df-itemHint-edbe86 {\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-suffix-edbe86 {\n  margin-left: 8px;\n  color: var(--dsw-alias-label-tertiary);\n  font-family: var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace);\n  font-size: 11px;\n  line-height: 16px;\n}\n\n.df-trail-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  flex: none;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 12px;\n  white-space: nowrap;\n}\n\n.df-pair-edbe86 {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 5px;\n}\n\n.df-pairLabel-edbe86 {\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 11px;\n}\n\n.df-pairValue-edbe86 {\n  color: var(--dsw-alias-label-primary);\n  font-size: 13px;\n  font-weight: 500;\n  font-variant-numeric: tabular-nums;\n}\n\n/* \u2500\u2500 \u72B6\u6001\uFF1A\u706F + \u8BCD \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\n.df-status-edbe86 {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 12px;\n  white-space: nowrap;\n}\n\n.df-lamp-edbe86 {\n  position: relative;\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  flex: none;\n  background: var(--dsw-alias-label-tertiary);\n}\n\n.df-lampOk-edbe86 { background: var(--dsw-alias-state-success-primary); }\n.df-lampWarn-edbe86 { background: var(--dsw-alias-state-warn-primary); }\n.df-lampErr-edbe86 { background: var(--dsw-alias-state-error-primary); }\n.df-lampIdle-edbe86 { background: var(--dsw-alias-label-tertiary); }\n\n/* \u547C\u5438\u706F\uFF1A\u8FDB\u884C\u4E2D\uFF08\u84DD\uFF09\u4E0E\u9A8C\u6536\u4E2D\uFF08\u7425\u73C0\uFF09\u5171\u7528\u540C\u4E00\u5957\u52A8\u6548\uFF0C\u53EA\u6362 --lamp \u989C\u8272\u3002 */\n.df-lampRun-edbe86,\n.df-lampPulse-edbe86 {\n  width: 7px;\n  height: 7px;\n  background: var(--lamp);\n  animation: breathe 1.9s ease-in-out infinite;\n}\n\n.df-lampRun-edbe86::after,\n.df-lampPulse-edbe86::after {\n  content: '';\n  position: absolute;\n  inset: -2px;\n  border-radius: 50%;\n  background: var(--lamp);\n  opacity: 0.22;\n}\n\n.df-lampRun-edbe86 {\n  --lamp: var(--dsw-alias-state-business-primary);\n}\n\n.df-lampPulse-edbe86 {\n  --lamp: var(--dsw-alias-state-warn-primary);\n}\n\n@keyframes breathe {\n  0%, 100% { opacity: 1; }\n  50% { opacity: 0.45; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .df-lampRun-edbe86,\n  .df-lampPulse-edbe86 { animation: none; }\n}\n\n/* \u2500\u2500 \u6307\u6807\u4E0E\u8BF4\u660E \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\n.df-metrics-edbe86 {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 14px 10px;\n  padding: 14px 16px 14px;\n}\n\n.df-metric-edbe86 {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.df-metricValue-edbe86 {\n  font-size: 22px;\n  line-height: 28px;\n  font-weight: 500;\n  font-variant-numeric: tabular-nums;\n}\n\n.df-metricLabel-edbe86 {\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n}\n\n.df-note-edbe86 {\n  padding: 0 16px 8px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 11px;\n  line-height: 16px;\n}\n\n.df-pane-edbe86,\n.df-pane-edbe86 * {\n  box-sizing: border-box;\n}\n\n/* \u5185\u5BB9\u533A\u662F\u7EB5\u5411 flex\uFF1A\u5217\u8868\u9879\u5FC5\u987B\u4FDD\u6301\u81EA\u8EAB\u9AD8\u5EA6\uFF0C\u4E0D\u80FD\u88AB\u538B\u7F29 */\n.df-panelBody-edbe86 > * {\n  flex-shrink: 0;\n}\n\n.df-empty-edbe86 {\n  /* \u5360\u6EE1\u5185\u5BB9\u533A\uFF0C\u8BA9\u56FE\u4E0E\u6587\u6848\u5728\u7AD6\u76F4\u65B9\u5411\u5C45\u4E2D\uFF1Bmin-height \u53EA\u662F\u515C\u5E95 */\n  flex: 1 0 auto;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  min-height: 96px;\n  padding: 24px 16px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n  line-height: 18px;\n  text-align: center;\n}\n\n.df-emptyIcon-edbe86 {\n  display: inline-flex;\n  color: var(--dsw-alias-label-tertiary);\n  opacity: 0.9;\n}\n\n.df-noteIndent-edbe86 {\n  padding: 2px 16px 6px 44px;\n  line-height: 18px;\n}\n\n.df-disclosure-edbe86 {\n  appearance: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  width: 20px;\n  height: 20px;\n  margin: -2px;\n  padding: 0;\n  border: 0;\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: transparent;\n  color: var(--dsw-alias-label-tertiary);\n  cursor: pointer;\n}\n\n@media (hover: hover) {\n  .df-disclosure-edbe86:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n    color: var(--dsw-alias-label-secondary);\n  }\n}\n\n.df-disclosure-edbe86:focus-visible {\n  outline: 1px solid var(--dsw-alias-border-l3);\n  outline-offset: 1px;\n}\n\n.df-disclosureOpen-edbe86,\n.df-disclosureClosed-edbe86 {\n  display: inline-flex;\n  transition: transform 120ms ease;\n}\n\n.df-disclosureClosed-edbe86 {\n  transform: rotate(0deg);\n}\n\n.df-disclosureOpen-edbe86 {\n  transform: rotate(90deg);\n}\n\n.df-progress-edbe86 {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-secondary);\n  font-variant-numeric: tabular-nums;\n}\n\n/* \u9A8C\u6536\u8FDB\u5EA6\u6761\uFF1A\u672A\u5B8C\u6210\u7528\u7425\u73C0\u3001\u5168\u90E8\u901A\u8FC7\u8F6C\u7EFF\uFF1B\u6761\u5BBD\u56FA\u5B9A\uFF0C\u6570\u5B57\u7D27\u968F\u5176\u540E\u3002 */\n.df-bar-edbe86 {\n  display: inline-block;\n  vertical-align: middle;\n  position: relative;\n  width: 44px;\n  height: 4px;\n  border-radius: 2px;\n  background: var(--dsw-alias-border-l1);\n  overflow: hidden;\n}\n.df-barFill-edbe86 {\n  display: block;\n  height: 100%;\n  border-radius: 2px;\n  background: var(--dsw-alias-state-warn-primary);\n  transition: width 180ms ease-out;\n}\n.df-bar-edbe86[data-done='true'] .df-barFill-edbe86 {\n  background: var(--dsw-alias-state-success-primary);\n}\n@media (prefers-reduced-motion: reduce) {\n  .df-barFill-edbe86 { transition: none; }\n}\n.df-progressText-edbe86 {\n  min-width: 0;\n  text-align: right;\n}\n\n.df-detail-edbe86 {\n  padding: 2px 16px 12px;\n}\n\n.df-detailHead-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 4px 0 8px;\n}\n\n/* \u8BE6\u60C5\u6807\u9898\u524D\u7684\u7C7B\u578B\u56FE\u6807\uFF1A\u4E0E\u5217\u8868\u884C\u540C\u6B3E\uFF0C\u5C3A\u5BF8\u5BF9\u9F50 13px \u6587\u5B57 */\n.df-detailHeadIcon-edbe86 {\n  flex: none;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 18px;\n  height: 18px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-detailHeadTitle-edbe86 {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 13px;\n  line-height: 20px;\n  font-weight: 500;\n  color: var(--dsw-alias-label-primary);\n}\n\n.df-kvGrid-edbe86 {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  column-gap: 24px;\n}\n\n.df-kvRow-edbe86 {\n  display: flex;\n  gap: 12px;\n  align-items: baseline;\n  min-height: 26px;\n  padding: 3px 0;\n}\n\n.df-kvLabel-edbe86 {\n  flex: none;\n  width: 56px;\n  white-space: nowrap;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-kvValue-edbe86 {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-secondary);\n  overflow-wrap: anywhere;\n}\n\n.df-fileList-edbe86 {\n  margin: 4px -16px 6px;\n}\n\n.df-alert-edbe86 {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  margin: 2px 0 10px;\n  padding: 9px 10px;\n  /* \u5DE6\u4FA7 2px \u72B6\u6001\u8272\u7AD6\u6761 + \u4E00\u5708\u53D1\u4E1D\u63CF\u8FB9\uFF1A\u4E0D\u9760\u5E95\u8272\u4E5F\u80FD\u4E00\u773C\u770B\u89C1 */\n  border: 0.5px solid var(--dsw-alias-border-l2);\n  border-left: 2px solid currentColor;\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: var(--dsw-alias-bg-layer-2);\n}\n\n.df-alertIcon-edbe86 {\n  flex: none;\n  display: flex;\n  padding-top: 2px;\n}\n\n.df-alertBody-edbe86 {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.df-alertLine-edbe86 {\n  font-size: 13px;\n  line-height: 20px;\n  color: var(--dsw-alias-label-primary);\n  word-break: break-word;\n}\n\n.df-detailList-edbe86 {\n  display: flex;\n  flex-direction: column;\n  margin: 2px 0 6px;\n}\n\n/* \u8BE6\u60C5\u91CC\u7684\u4EFB\u52A1\u884C\u548C\u5217\u8868\u9875\u5B8C\u5168\u540C\u4E00\u5957\uFF1A\u62B5\u6D88 .df-detail-edbe86 \u7684 16px \u5185\u8FB9\u8DDD\uFF0C\n   \u8BA9 38px \u7684 Item \u4E0E\u5217\u8868\u9875\u7684\u884C\u4E00\u6837\u8D34\u7740\u9762\u677F\u5DE6\u53F3\u8FB9\u754C\u3002 */\n.df-detailList-edbe86 > * {\n  margin: 0 -16px;\n}\n\n.df-fileRow-edbe86 {\n  /* \u590D\u7528\u5217\u8868\u884C\u8BED\u6CD5\uFF1A\u65E0\u8FB9\u6846\u3001\u65E0\u5E95\u8272\uFF0C\u6574\u884C\u53EF\u70B9\uFF0C\u9760 hover \u63D0\u793A\u53EF\u4EA4\u4E92 */\n  display: flex;\n  gap: 10px;\n  align-items: center;\n  width: 100%;\n  min-height: 30px;\n  margin: 0;\n  padding: 0 16px;\n  border: 0;\n  border-radius: 0;\n  background: none;\n  font: inherit;\n  color: inherit;\n  text-align: left;\n}\n\n.df-fileRow-edbe86:focus-visible {\n  outline: 1.5px solid var(--dsw-alias-border-l4);\n  outline-offset: -2px;\n}\n\n@media (hover: hover) {\n  .df-fileRowAction-edbe86:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n\n.df-filePath-edbe86 {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-family: var(--dsw-alias-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);\n  font-size: 11px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-fileStats-edbe86 {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 6px;\n  flex: none;\n  margin-left: 12px;\n  font-variant-numeric: tabular-nums;\n  font-size: 12px;\n  line-height: 18px;\n}\n\n/* \u4E24\u5217\u56FA\u5B9A\u5BBD\u5EA6\u3001\u53F3\u5BF9\u9F50\uFF1A\u4F4D\u6570\u53D8\u5316\u65F6\u6570\u5B57\u4E0D\u5DE6\u53F3\u8DF3 */\n.df-fileAdd-edbe86 {\n  color: var(--dsw-alias-state-success-primary);\n}\n\n.df-fileDel-edbe86 {\n  color: var(--dsw-alias-state-error-primary);\n}\n\n.df-emptyText-edbe86 {\n  margin: 0;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-state-error-primary);\n  text-align: center;\n  word-break: break-word;\n}\n\n\n/* \u6587\u5B57\u6309\u94AE\uFF1A\u5DE5\u5177\u680F\u4E0E\u8BE6\u60C5\u64CD\u4F5C\u5171\u7528 */\n.df-btn-edbe86 {\n  appearance: none;\n  flex: none;\n  border: 0;\n  height: 26px;\n  padding: 0 10px;\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 20px;\n  cursor: pointer;\n  white-space: nowrap;\n}\n\n.df-btn-edbe86:disabled {\n  color: var(--dsw-alias-label-tertiary);\n  cursor: not-allowed;\n}\n\n.df-btnPrimary-edbe86 {\n  color: var(--dsw-alias-label-primary);\n  font-weight: 500;\n}\n\n.df-btnDanger-edbe86 {\n  color: var(--dsw-alias-state-error-primary);\n}\n\n@media (hover: hover) {\n  .df-btn-edbe86:not(:disabled):hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n\n/* \u8BE6\u60C5\u5934\u90E8\u7684\u64CD\u4F5C\u6309\u94AE\u7EC4 */\n.df-detailActions-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  flex: none;\n  /* \u4E0E\u5B50\u9762\u677F\u5934\u90E8\u7684\u6298\u53E0\u7BAD\u5934\u540C\u4E00\u58A8\u8FF9\u53F3\u7F18\uFF1A26px \u76D2\u91CC\u5B57\u5F62\u5185\u7F29 5px\uFF0C\n     \u7BAD\u5934\u53C8\u9760 -5px \u5916\u79FB\uFF0C\u8FD9\u91CC\u8865 -7px \u628A\u56FE\u6807\u58A8\u8FF9\u62C9\u56DE\u540C\u4E00\u6761\u7AD6\u7EBF\u3002 */\n  margin-right: -7px;\n}\n\n.df-check-edbe86 {\n  position: relative;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 4px;\n  color: var(--dsw-alias-bg-base);\n}\n\n.df-checkOn-edbe86 {\n  border-color: var(--dsw-alias-label-primary);\n  background: var(--dsw-alias-label-primary);\n  color: var(--dsw-alias-bg-base);\n}\n\n/* \u8BE6\u60C5\u91CC\u7684\u300C\u884C + \u53F3\u4FA7\u5224\u5B9A\u6309\u94AE\u300D */\n.df-detailRow-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.df-detailRow-edbe86 > :first-child {\n  flex: 1;\n  min-width: 0;\n}\n\n/* \u5206\u533A\u5185\u64CD\u4F5C\u680F\uFF1A\u5B50\u9762\u677F\u5185\u5BB9\u7684\u7B2C\u4E00\u884C\uFF0C\u653E\u6279\u91CF\u64CD\u4F5C */\n\n\n/* \u6587\u5B57\u6309\u94AE\uFF1A\u5DE5\u5177\u680F\u4E0E\u8BE6\u60C5\u64CD\u4F5C\u5171\u7528 */\n.df-btn-edbe86 {\n  appearance: none;\n  flex: none;\n  border: 0;\n  height: 26px;\n  padding: 0 10px;\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 20px;\n  cursor: pointer;\n  white-space: nowrap;\n}\n\n.df-btn-edbe86:disabled {\n  color: var(--dsw-alias-label-tertiary);\n  cursor: not-allowed;\n}\n\n.df-btnPrimary-edbe86 {\n  color: var(--dsw-alias-label-primary);\n  font-weight: 500;\n}\n\n.df-btnDanger-edbe86 {\n  color: var(--dsw-alias-state-error-primary);\n}\n\n@media (hover: hover) {\n  .df-btn-edbe86:not(:disabled):hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n\n/* \u8BE6\u60C5\u5934\u90E8\u7684\u64CD\u4F5C\u6309\u94AE\u7EC4 */\n\n.df-check-edbe86 {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 4px;\n  color: var(--dsw-alias-bg-base);\n}\n\n.df-checkOn-edbe86 {\n  border-color: var(--dsw-alias-label-primary);\n  background: var(--dsw-alias-label-primary);\n  color: var(--dsw-alias-bg-base);\n}\n\n/* \u8BE6\u60C5\u91CC\u7684\u300C\u884C + \u53F3\u4FA7\u5224\u5B9A\u6309\u94AE\u300D */\n.df-detailRow-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.df-detailRow-edbe86 > :first-child {\n  flex: 1;\n  min-width: 0;\n}\n\n/* \u9875\u9762\u7EA7\u5DE5\u5177\u680F\uFF1A\u4F4D\u4E8E\u9876\u90E8\u5BFC\u822A\u4E4B\u4E0B\u3001\u5B50\u9762\u677F\u4E4B\u4E0A */\n.df-page-edbe86 {\n  display: flex;\n  flex-direction: column;\n  flex: 1 1 auto;\n  min-height: 0;\n}\n\n.df-toolbar-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  flex: none;\n  height: 36px;\n  padding: 0 8px 0 16px;\n  border-bottom: 0.5px solid var(--dsw-alias-border-l3);\n}\n\n.df-toolbarText-edbe86 {\n  margin-right: auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n/* \u56FE\u6807\u952E\u7684\u72B6\u6001\u53D8\u4F53\uFF1A\u6267\u884C\u952E\u6309\u52A8\u4F5C\u67D3\u8272 */\n.df-iconPrimary-edbe86 {\n  color: var(--dsw-alias-label-primary);\n}\n\n.df-iconDanger-edbe86 {\n  color: var(--dsw-alias-state-error-primary);\n}\n\n/* \u60AC\u505C\u65F6\u4E0D\u8981\u628A\u5371\u9669\u8272\u51B2\u6210\u9ED8\u8BA4\u58A8\u8272\uFF08.df-iconButton-edbe86:hover \u7684\u4F18\u5148\u7EA7\u66F4\u4F4E\uFF0C\u8FD9\u91CC\u538B\u4F4F\uFF09 */\n@media (hover: hover) {\n  .df-iconButton-edbe86.df-iconDanger-edbe86:not(:disabled):hover {\n    color: var(--dsw-alias-state-error-primary);\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n\n  .df-iconButton-edbe86.df-iconPrimary-edbe86:not(:disabled):hover {\n    color: var(--dsw-alias-label-primary);\n  }\n}\n\n/* \u884C\u5C3E\uFF1A\u60AC\u505C\u65F6\u628A\u72B6\u6001\u6362\u6210\u64CD\u4F5C\u952E\uFF0C\u5BBD\u5EA6\u4E0D\u53D8\u907F\u514D\u8DF3\u52A8 */\n.df-trailSwap-edbe86 {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  min-width: 0;\n}\n\n.df-trailStatus-edbe86,\n.df-trailActions-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n}\n\n/* 26px \u76D2\u91CC 16px \u5B57\u5F62\u5185\u7F29 5px\uFF0CLucide \u56FE\u5F62\u5728 24 viewBox \u5185\u8FD8\u6709\u7EA6 2px \u53F3\u7559\u767D\n   \uFF08trash 3..21\u3001badge-check 3..21\uFF09\uFF0C\u5408\u8D77\u6765\u628A\u5B57\u5F62\u58A8\u8FF9\u53F3\u7F18\u62C9\u56DE\u6587\u5B57\u53F3\u7F18 */\n.df-trailActions-edbe86 {\n  margin-right: -7px;\n}\n\n.df-trailActions-edbe86 {\n  display: none;\n}\n\n@media (hover: hover) {\n  /* \u53EA\u6709\u300C\u786E\u5B9E\u6709\u64CD\u4F5C\u53EF\u7528\u300D\u65F6\u624D\u628A\u72B6\u6001\u6362\u6210\u64CD\u4F5C\u952E\uFF1B\u6279\u91CF\u9009\u62E9\u6A21\u5F0F\u4E0B actions \u4E3A\u7A7A\uFF0C\u72B6\u6001\u4FDD\u6301\u53EF\u89C1 */\n  .df-item-edbe86:hover .df-trailSwap-edbe86:has(.df-trailActions-edbe86:not(:empty)) .df-trailStatus-edbe86 {\n    display: none;\n  }\n\n  .df-item-edbe86:hover .df-trailActions-edbe86:not(:empty) {\n    display: flex;\n  }\n}\n\n/* \u53EA\u6709\u952E\u76D8\u805A\u7126\uFF08:focus-visible\uFF09\u624D\u6362\u51FA\u64CD\u4F5C\u952E\uFF1B\u9F20\u6807\u70B9\u9009\u540E\u79FB\u5F00\u4ECD\u7136\u53EA\u770B\u72B6\u6001 */\n.df-item-edbe86:focus-visible .df-trailSwap-edbe86:has(.df-trailActions-edbe86:not(:empty)) .df-trailStatus-edbe86 {\n  display: none;\n}\n\n.df-item-edbe86:focus-visible .df-trailActions-edbe86:not(:empty) {\n  display: flex;\n}\n\n/* \u60AC\u505C\u6C14\u6CE1\uFF1A\u6807\u9898 + \u5206\u652F / \u72B6\u6001 / \u69FD\u4F4D / \u7528\u91CF */\n.df-hoverCard-edbe86 {\n  position: fixed;\n  z-index: 60;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  width: 280px;\n  padding: 10px 12px;\n  border: 0.5px solid rgb(255 255 255 / 8%);\n  border-radius: 8px;\n  /* \u9ED1\u5E95\u6C14\u6CE1\uFF1A\u4E24\u79CD\u4E3B\u9898\u4E0B\u90FD\u662F\u6DF1\u8272\u58A8\u9762 */\n  background: #232326;\n  color: #fff;\n  box-shadow: 0 8px 24px rgb(0 0 0 / 28%);\n  pointer-events: auto;\n}\n\n.df-hoverCard-edbe86 .df-status-edbe86 {\n  color: rgb(255 255 255 / 88%);\n}\n\n/* \u9ED1\u5E95\u4E0A\u7070\u706F\u51E0\u4E4E\u770B\u4E0D\u89C1\uFF0C\u53EA\u63D0\u4EAE idle \u4E00\u6863\uFF0C\u5F69\u8272\u706F\u4FDD\u6301\u539F\u6837 */\n.df-hoverCard-edbe86 .df-lampIdle-edbe86 {\n  background: rgb(255 255 255 / 42%);\n}\n\n.df-hoverCard-edbe86 .df-cardValue-edbe86 {\n  color: rgb(255 255 255 / 88%);\n}\n\n.df-cardTitle-edbe86 {\n  font-size: 13px;\n  line-height: 20px;\n  font-weight: 500;\n  color: #fff;\n  white-space: normal;\n  word-break: break-word;\n}\n\n.df-cardRow-edbe86 {\n  display: flex;\n  align-items: baseline;\n  gap: 10px;\n  font-size: 12px;\n  line-height: 18px;\n}\n\n.df-cardLabel-edbe86 {\n  flex: none;\n  width: 56px;\n  color: rgb(255 255 255 / 58%);\n}\n\n.df-cardValue-edbe86 {\n  min-width: 0;\n  color: var(--dsw-alias-label-secondary);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n\n\n.df-diffFallback-edbe86 {\n  margin: 0;\n  font-family: var(--dsw-font-mono, ui-monospace, monospace);\n  font-size: 11px;\n  line-height: 16px;\n  white-space: pre-wrap;\n  word-break: break-all;\n}\n\n.df-cardNote-edbe86 {\n  font-size: 12px;\n  line-height: 18px;\n  color: rgb(255 255 255 / 58%);\n}\n\n/* \u53EF\u70B9\u51FB\u7684\u6539\u52A8\u6587\u4EF6\u884C */\n.df-fileRowAction-edbe86 {\n  cursor: pointer;\n}\n\n\n@media (hover: hover) {\n  .df-fileRowAction-edbe86:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n\n.df-fileRowAction-edbe86:focus-visible {\n  outline: 1px solid var(--dsw-alias-brand-primary);\n  outline-offset: -1px;\n}\n\n/* \u6C14\u6CE1\u91CC\u7684\u7D27\u51D1 diff */\n.df-diffLines-edbe86 {\n  margin: 0;\n  font-family: var(--dsw-font-mono, ui-monospace, monospace);\n  font-size: 11px;\n  line-height: 16px;\n  white-space: pre;\n  overflow-x: auto;\n}\n\n.df-diffAdd-edbe86 {\n  color: #5fd68b;\n  background: rgb(95 214 139 / 10%);\n}\n\n.df-diffDel-edbe86 {\n  color: #f25a5a;\n  background: rgb(242 90 90 / 10%);\n}\n\n.df-diffMeta-edbe86 {\n  color: rgb(255 255 255 / 48%);\n}\n\n/* \u6587\u4EF6\u6539\u52A8\u7684\u6D6E\u5C42\uFF1A\u5BBF\u4E3B\u7684\u6D45\u8272 diff \u5361\u7247\uFF0C\u4E0D\u590D\u7528\u9ED1\u5E95\u4EFB\u52A1\u6C14\u6CE1 */\n.df-diffPop-edbe86 {\n  position: fixed;\n  z-index: 60;\n  background-color: var(--dsw-specific-menu, var(--dsw-alias-bg-overlay));\n  background-image: linear-gradient(var(--dsw-alias-bg-layer-1), var(--dsw-alias-bg-layer-1));\n  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(24px) saturate(140%));\n  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(24px) saturate(140%));\n  border: 0.5px solid var(--dsw-alias-border-l2);\n  border-radius: 10px;\n  box-shadow: 0 12px 32px rgb(0 0 0 / 18%);\n  overflow: hidden;\n  pointer-events: auto;\n}\n\n.df-diffPreview-edbe86 {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  max-height: 460px;\n  overflow: hidden;\n  background-color: var(--dsw-specific-menu, var(--dsw-alias-bg-overlay));\n  background-image: linear-gradient(var(--dsw-alias-bg-layer-1), var(--dsw-alias-bg-layer-1));\n  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(24px) saturate(140%));\n  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(24px) saturate(140%));\n  border: 0.5px solid var(--dsw-alias-border-l2);\n  border-radius: 10px;\n  box-shadow: 0 12px 32px rgb(0 0 0 / 18%);\n}\n\n/* \u5934\u90E8\u7167\u5BBF\u4E3B ChangedFiles \u7684\u9884\u89C8\uFF1A38px\u3001\u5DE6\u4FA7 8px\u3001\u5E95\u90E8\u53D1\u4E1D\u7EBF */\n.df-diffPreviewHead-edbe86 {\n  display: flex;\n  flex: 0 0 auto;\n  align-items: center;\n  box-sizing: border-box;\n  height: 38px;\n  padding: 0 6px 0 8px;\n  border-bottom: 0.5px solid var(--dsw-alias-border-l3);\n}\n\n/* \u957F\u8DEF\u5F84\u6A2A\u5411\u6EDA\u52A8\uFF0C\u4E0D\u7701\u7565 */\n.df-diffPreviewPath-edbe86 {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: auto hidden;\n  color: var(--dsw-alias-label-tertiary);\n  font-family: var(--dsw-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);\n  font-size: 12px;\n  line-height: 20px;\n  white-space: nowrap;\n}\n\n.df-diffPreviewBody-edbe86 {\n  display: flex;\n  flex: 1 1 auto;\n  flex-direction: column;\n  min-height: 0;\n  overflow: hidden;\n}\n\n.df-diffPopBody-edbe86 {\n  max-height: 420px;\n  overflow: auto;\n}\n\n.df-diffNote-edbe86 {\n  padding: 10px 12px;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n/* \u62D6\u52A8\u6D6E\u5C42\u91CC\u7684\u300C\u6574\u4E2A\u6807\u9898\u300D\uFF1A\u6807\u9898 + \u8BA1\u6570 + \u7BAD\u5934\uFF0C\u4E0E\u771F\u5B9E\u8868\u5934\u540C\u5B57\u53F7\u540C\u95F4\u8DDD\u3002 */\n.df-dragGhostTitle-edbe86 {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 13px;\n  line-height: 20px;\n  color: var(--dsw-alias-label-primary);\n}\n\n.df-dragGhostCount-edbe86 {\n  flex: none;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n}\n\n/* \u6807\u9898\u5DE6\u4FA7\u7684\u5E03\u5C40\u8BFB\u6570\uFF1A\u5F53\u524D\u5B9E\u6D4B\u9AD8\u5EA6 / \u6301\u4E45\u5316\u8BB0\u5F55\u9AD8\u5EA6\uFF08\u53EA\u7528\u4E8E\u89C2\u5BDF\uFF09 */\n\n\n\n.df-groupInstant-edbe86 .df-panel-edbe86,\n.df-groupInstant-edbe86 .df-panelChev-edbe86 { transition: none !important; }\n\n.df-page-edbe86 { flex: 1; min-height: 0; display: flex; flex-direction: column; }\n.df-page-edbe86[hidden] { display: none; }\n\n\n/* \u9762\u677F\u53F3\u4E0A\u89D2\u7684\u77ED\u63D0\u793A\uFF1A\u4E0D\u5360\u5E03\u5C40\uFF0C\u8FDB\u51FA\u5404\u4E00\u6BB5\u4F4D\u79FB+\u6DE1\u5165\u3002 */\n.df-toasts-edbe86 {\n  position: fixed;\n  top: 16px;\n  right: 16px;\n  z-index: 1300;\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n  gap: 8px;\n  pointer-events: none;\n}\n.df-toast-edbe86 {\n  pointer-events: auto;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  max-width: min(360px, calc(100vw - 32px));\n  padding: 10px 14px;\n  border-radius: var(--dsw-radius-lg, 10px);\n  background: var(--dsw-alias-toast-bg);\n  color: var(--dsw-alias-toast-label);\n  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px #0003);\n  font-size: 13px;\n  line-height: 20px;\n  animation: toastIn 200ms cubic-bezier(0.2, 0.8, 0.2, 1);\n}\n.df-toast-edbe86[data-closing='true'] { animation: toastOut 180ms ease-in forwards; pointer-events: none; }\n.df-toastIcon-edbe86 { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex: none; }\n.df-toastIcon-edbe86 svg { width: 16px; height: 16px; }\n.df-toast-edbe86[data-tone='error'] .df-toastIcon-edbe86 { color: var(--dsw-alias-state-error-primary); }\n.df-toast-edbe86[data-tone='success'] .df-toastIcon-edbe86 { color: var(--dsw-alias-state-success-primary); }\n.df-toastText-edbe86 { min-width: 0; overflow-wrap: anywhere; }\n.df-toastDot-edbe86 { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }\n@keyframes toastIn { from { opacity: 0; transform: translateX(calc(100% + 20px)); } to { opacity: 1; transform: none; } }\n@keyframes toastOut { to { opacity: 0; transform: translateX(calc(100% + 20px)); } }\n@media (prefers-reduced-motion: reduce) {\n  .df-toast-edbe86, .df-toast-edbe86[data-closing='true'] { animation: none; }\n}\n\n/* \u9A8C\u6536\u6279\u6B21\u8BE6\u60C5\u91CC\u7684\u6574\u4F53\u8FDB\u5EA6\uFF1A\u4E00\u6761\u53EF\u62C9\u4F38\u7684\u7EC6\u6761 + \u901A\u8FC7\u6570\u3002 */\n.df-detailProgress-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 6px 0 2px;\n}\n.df-detailBar-edbe86 {\n  display: block;\n  flex: 1;\n  max-width: 200px;\n  height: 4px;\n  border-radius: 2px;\n  background: var(--dsw-alias-border-l1);\n  overflow: hidden;\n}\n.df-detailBar-edbe86[data-done='true'] .df-barFill-edbe86 {\n  background: var(--dsw-alias-state-success-primary);\n}\n.df-detailBar-edbe86 .df-barFill-edbe86 {\n  display: block;\n  height: 100%;\n  border-radius: 2px;\n  background: var(--dsw-alias-state-warn-primary);\n  transition: width 180ms ease-out;\n}\n@media (prefers-reduced-motion: reduce) {\n  .df-detailBar-edbe86 .df-barFill-edbe86 { transition: none; }\n}\n\n/* \u6279\u91CF\u6A21\u5F0F\u4E0B\u4E0D\u80FD\u9009\u7684\u884C\uFF1A\u52FE\u9009\u6846\u662F\u7981\u7528\u6001\uFF08\u7070\u6846 + \u659C\u6760\uFF09\uFF0C\u4E0D\u53C2\u4E0E\u9AD8\u4EAE\u3002 */\n.df-check-edbe86[data-disabled='true'] {\n  border-color: var(--dsw-alias-border-l2);\n  background: transparent;\n  cursor: not-allowed;\n}\n.df-check-edbe86[data-disabled='true']::after {\n  content: '';\n  position: absolute;\n  left: 50%;\n  top: 50%;\n  width: 9px;\n  height: 1px;\n  background: var(--dsw-alias-label-tertiary);\n  transform: translate(-50%, -50%) rotate(-45deg);\n}\n\n/* \u4F1A\u8BDD\u5361\u7247\u91CC\u7684\u4EFB\u52A1\u6C14\u6CE1\uFF1A\u6CBF\u7528\u9762\u677F\u9ED1\u5E95\u6C14\u6CE1\u7684\u914D\u8272\uFF0C\u5B9A\u4F4D\u4EA4\u7ED9 HoverCard\u3002 */\n.df-hoverCardBubble-edbe86 {\n  background: #232326;\n  border: 0.5px solid rgb(255 255 255 / 8%);\n  border-radius: 8px;\n  color: #fff;\n}\n\n.df-hoverCardBubble-edbe86 .df-cardTitle-edbe86 { color: #fff; }\n.df-hoverCardBubble-edbe86 .df-cardLabel-edbe86 { color: rgb(255 255 255 / 58%); }\n.df-hoverCardBubble-edbe86 .df-cardValue-edbe86 { color: rgb(255 255 255 / 88%); }\n.df-hoverCardBubble-edbe86 .df-status-edbe86 { color: rgb(255 255 255 / 88%); }\n.df-hoverCardBubble-edbe86 .df-lampIdle-edbe86 { background: rgb(255 255 255 / 42%); }\n\n/* \u5B50\u9762\u677F\u6807\u9898\u4E0A\u7684\u6392\u969C\u8BFB\u6570\uFF1A\u5B58\u6863\u9AD8\u5EA6 / \u5F53\u524D\u5206\u914D\u9AD8\u5EA6\u3002 */\n\n\n/* \u641C\u7D22\u6001\u4E0B\u6807\u9898\u884C\u4E0D\u518D\u7559\u5916\u8FB9\u8DDD/\u5185\u8FB9\u8DDD\uFF1A\u7531\u8F93\u5165\u6846\u81EA\u5DF1\u51B3\u5B9A\u8FB9\u754C */\n.df-panelHead-edbe86.df-panelSearch-edbe86 {\n  margin: 0;\n  padding: 0;\n  cursor: default;\n}\n\n/* \u5C31\u5730\u641C\u7D22\u884C\uFF1A\u6574\u6761\u6807\u9898\u884C\u6362\u6210\u8F93\u5165\u6846\u672C\u4F53\uFF08\u63CF\u8FB9\u5706\u89D2\uFF09\uFF0C\u653E\u5927\u955C\u4E0E\u5173\u95ED\u952E\u90FD\u5728\u6846\u5185\u3002\n   \u5185\u8FB9\u8DDD\u523B\u610F\u53D6 8 + \u5916\u8FB9\u8DDD 8\uFF0C\u8BA9\u653E\u5927\u955C\u4E0E\u5217\u8868\u884C\u56FE\u6807\u540C\u5728 16px\u3001\u5173\u95ED\u952E\u53F3\u7F18\u4E0E\u5217\u8868\u884C\u6587\u5B57\u540C\u5728 16px\u3002 */\n.df-searchRow-edbe86 {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  width: auto;\n  flex: 1 1 auto;\n  margin: 0 8px;\n  height: 26px;\n  padding: 0 6px 0 8px;\n  border: 0.5px solid var(--dsw-alias-border-l2);\n  border-radius: 8px;\n  background: var(--dsw-alias-bg-base);\n}\n\n.df-searchIcon-edbe86 {\n  display: inline-flex;\n  flex: 0 0 auto;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-searchIcon-edbe86 svg,\n.df-searchClose-edbe86 svg {\n  display: block;\n}\n\n.df-searchField-edbe86 {\n  flex: 1 1 auto;\n  min-width: 0;\n  height: 100%;\n  padding: 0;\n  border: none;\n  background: transparent;\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  font-size: 13px;\n  line-height: 24px;\n  outline: none;\n}\n\n.df-searchField-edbe86::placeholder {\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-searchClose-edbe86 {\n  display: inline-flex;\n  flex: 0 0 auto;\n  align-items: center;\n  justify-content: center;\n  width: 20px;\n  height: 20px;\n  padding: 0;\n  border: none;\n  border-radius: 5px;\n  background: transparent;\n  color: var(--dsw-alias-label-tertiary);\n  cursor: pointer;\n}\n\n@media (hover: hover) {\n  .df-searchClose-edbe86:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n    color: var(--dsw-alias-label-secondary);\n  }\n}\n\n.df-searchRow-edbe86:focus-within {\n  border-color: var(--dsw-alias-border-l3);\n}\n\n/* \u641C\u7D22\u6846\u8FDB\u51FA\u7684\u8FC7\u6E21\uFF1A\u5C55\u5F00\u65F6\u4ECE\u5DE6\u4FA7\u6ED1\u5165\u5E76\u6DE1\u5165\uFF0C\u6536\u8D77\u65F6\u53CD\u5411\uFF0C\u4E0E\u5DE5\u4F5C\u533A\u4E00\u81F4 */\n.df-searchRow-edbe86 {\n  animation: searchIn 160ms cubic-bezier(0.2, 0.7, 0.3, 1);\n}\n\n.df-searchRowClosing-edbe86 {\n  animation: searchOut 140ms cubic-bezier(0.4, 0, 1, 1) forwards;\n}\n\n@keyframes searchIn {\n  from {\n    opacity: 0;\n    transform: translateX(-6px);\n  }\n\n  to {\n    opacity: 1;\n    transform: translateX(0);\n  }\n}\n\n@keyframes searchOut {\n  from {\n    opacity: 1;\n    transform: translateX(0);\n  }\n\n  to {\n    opacity: 0;\n    transform: translateX(-6px);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .df-searchRow-edbe86,\n  .df-searchRowClosing-edbe86 {\n    animation: none;\n  }\n}\n");
var ui_default = { "pane": "df-pane-edbe86", "head": "df-head-edbe86", "tab": "df-tab-edbe86", "tabOn": "df-tabOn-edbe86", "stamp": "df-stamp-edbe86", "iconButton": "df-iconButton-edbe86", "group": "df-group-edbe86", "panel": "df-panel-edbe86", "groupResizing": "df-groupResizing-edbe86", "groupMoving": "df-groupMoving-edbe86", "grip": "df-grip-edbe86", "gripActive": "df-gripActive-edbe86", "panelMoving": "df-panelMoving-edbe86", "panelHead": "df-panelHead-edbe86", "dragGhost": "df-dragGhost-edbe86", "dropLine": "df-dropLine-edbe86", "headStatus": "df-headStatus-edbe86", "panelChev": "df-panelChev-edbe86", "panelTitle": "df-panelTitle-edbe86", "panelCount": "df-panelCount-edbe86", "panelTail": "df-panelTail-edbe86", "trailActions": "df-trailActions-edbe86", "panelCollapsed": "df-panelCollapsed-edbe86", "tailText": "df-tailText-edbe86", "panelOpen": "df-panelOpen-edbe86", "panelBody": "df-panelBody-edbe86", "virtualList": "df-virtualList-edbe86", "virtualRow": "df-virtualRow-edbe86", "sash": "df-sash-edbe86", "sashActive": "df-sashActive-edbe86", "item": "df-item-edbe86", "itemSub": "df-itemSub-edbe86", "itemOn": "df-itemOn-edbe86", "icon": "df-icon-edbe86", "name": "df-name-edbe86", "nameRun": "df-nameRun-edbe86", "nameText": "df-nameText-edbe86", "itemHint": "df-itemHint-edbe86", "suffix": "df-suffix-edbe86", "trail": "df-trail-edbe86", "pair": "df-pair-edbe86", "pairLabel": "df-pairLabel-edbe86", "pairValue": "df-pairValue-edbe86", "status": "df-status-edbe86", "lamp": "df-lamp-edbe86", "lampOk": "df-lampOk-edbe86", "lampWarn": "df-lampWarn-edbe86", "lampErr": "df-lampErr-edbe86", "lampIdle": "df-lampIdle-edbe86", "lampRun": "df-lampRun-edbe86", "lampPulse": "df-lampPulse-edbe86", "metrics": "df-metrics-edbe86", "metric": "df-metric-edbe86", "metricValue": "df-metricValue-edbe86", "metricLabel": "df-metricLabel-edbe86", "note": "df-note-edbe86", "empty": "df-empty-edbe86", "emptyIcon": "df-emptyIcon-edbe86", "noteIndent": "df-noteIndent-edbe86", "disclosure": "df-disclosure-edbe86", "disclosureOpen": "df-disclosureOpen-edbe86", "disclosureClosed": "df-disclosureClosed-edbe86", "progress": "df-progress-edbe86", "bar": "df-bar-edbe86", "barFill": "df-barFill-edbe86", "progressText": "df-progressText-edbe86", "detail": "df-detail-edbe86", "detailHead": "df-detailHead-edbe86", "detailHeadIcon": "df-detailHeadIcon-edbe86", "detailHeadTitle": "df-detailHeadTitle-edbe86", "kvGrid": "df-kvGrid-edbe86", "kvRow": "df-kvRow-edbe86", "kvLabel": "df-kvLabel-edbe86", "kvValue": "df-kvValue-edbe86", "fileList": "df-fileList-edbe86", "alert": "df-alert-edbe86", "alertIcon": "df-alertIcon-edbe86", "alertBody": "df-alertBody-edbe86", "alertLine": "df-alertLine-edbe86", "detailList": "df-detailList-edbe86", "fileRow": "df-fileRow-edbe86", "fileRowAction": "df-fileRowAction-edbe86", "filePath": "df-filePath-edbe86", "fileStats": "df-fileStats-edbe86", "fileAdd": "df-fileAdd-edbe86", "fileDel": "df-fileDel-edbe86", "emptyText": "df-emptyText-edbe86", "btn": "df-btn-edbe86", "btnPrimary": "df-btnPrimary-edbe86", "btnDanger": "df-btnDanger-edbe86", "detailActions": "df-detailActions-edbe86", "check": "df-check-edbe86", "checkOn": "df-checkOn-edbe86", "detailRow": "df-detailRow-edbe86", "page": "df-page-edbe86", "toolbar": "df-toolbar-edbe86", "toolbarText": "df-toolbarText-edbe86", "iconPrimary": "df-iconPrimary-edbe86", "iconDanger": "df-iconDanger-edbe86", "trailSwap": "df-trailSwap-edbe86", "trailStatus": "df-trailStatus-edbe86", "hoverCard": "df-hoverCard-edbe86", "cardValue": "df-cardValue-edbe86", "cardTitle": "df-cardTitle-edbe86", "cardRow": "df-cardRow-edbe86", "cardLabel": "df-cardLabel-edbe86", "diffFallback": "df-diffFallback-edbe86", "cardNote": "df-cardNote-edbe86", "diffLines": "df-diffLines-edbe86", "diffAdd": "df-diffAdd-edbe86", "diffDel": "df-diffDel-edbe86", "diffMeta": "df-diffMeta-edbe86", "diffPop": "df-diffPop-edbe86", "diffPreview": "df-diffPreview-edbe86", "diffPreviewHead": "df-diffPreviewHead-edbe86", "diffPreviewPath": "df-diffPreviewPath-edbe86", "diffPreviewBody": "df-diffPreviewBody-edbe86", "diffPopBody": "df-diffPopBody-edbe86", "diffNote": "df-diffNote-edbe86", "dragGhostTitle": "df-dragGhostTitle-edbe86", "dragGhostCount": "df-dragGhostCount-edbe86", "groupInstant": "df-groupInstant-edbe86", "toasts": "df-toasts-edbe86", "toast": "df-toast-edbe86", "toastIcon": "df-toastIcon-edbe86", "toastText": "df-toastText-edbe86", "toastDot": "df-toastDot-edbe86", "detailProgress": "df-detailProgress-edbe86", "detailBar": "df-detailBar-edbe86", "hoverCardBubble": "df-hoverCardBubble-edbe86", "panelSearch": "df-panelSearch-edbe86", "searchRow": "df-searchRow-edbe86", "searchIcon": "df-searchIcon-edbe86", "searchClose": "df-searchClose-edbe86", "searchField": "df-searchField-edbe86", "searchRowClosing": "df-searchRowClosing-edbe86" };

// src/client/panel/parts.tsx
var LAMP_CLASS = {
  ok: ui_default.lampOk,
  warn: ui_default.lampWarn,
  err: ui_default.lampErr,
  idle: ui_default.lampIdle,
  run: ui_default.lampRun,
  pulse: ui_default.lampPulse
};
function Status({ tone, label }) {
  return /* @__PURE__ */ React2.createElement("span", { className: ui_default.status }, /* @__PURE__ */ React2.createElement("i", { className: `${ui_default.lamp} ${LAMP_CLASS[tone]}`, "aria-hidden": "true" }), label);
}
var cardHiddenAt = 0;
var activeClose = null;
var CARD_DELAY = 600;
var CARD_WIDTH = 280;
var CARD_GRACE = 240;
function useHoverCard(card, ref, width = CARD_WIDTH, variant = "card") {
  const cardTimer = (0, import_react.useRef)(null);
  const [cardAt, setCardAt] = (0, import_react.useState)(null);
  const hideTimer = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    const onDragStart = () => {
      if (activeClose !== null) activeClose();
    };
    window.addEventListener("dev-flow:dragstart", onDragStart);
    return () => window.removeEventListener("dev-flow:dragstart", onDragStart);
  }, []);
  const hideCard = () => {
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    if (cardTimer.current !== null) {
      window.clearTimeout(cardTimer.current);
      cardTimer.current = null;
    }
    cardHiddenAt = Date.now();
    if (activeClose === hideCard) activeClose = null;
    setCardAt(null);
  };
  const showCard = () => {
    if (card === void 0) return;
    if (cardTimer.current !== null) window.clearTimeout(cardTimer.current);
    const warm = activeClose !== null || Date.now() - cardHiddenAt < CARD_GRACE;
    cardTimer.current = window.setTimeout(() => {
      const rect = ref.current?.getBoundingClientRect();
      if (rect === void 0) return;
      if (activeClose !== null && activeClose !== hideCard) activeClose();
      const gap = 10;
      const left = rect.left - width - gap;
      setCardAt({
        left: left >= 8 ? left : rect.right + gap,
        top: Math.max(8, Math.min(rect.top - 4, window.innerHeight - 260))
      });
      activeClose = hideCard;
    }, warm ? 0 : CARD_DELAY);
  };
  const cancelHide = () => {
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  };
  const scheduleHide = () => {
    cancelHide();
    hideTimer.current = window.setTimeout(hideCard, 200);
  };
  const cardNode = card !== void 0 && cardAt !== null ? /* @__PURE__ */ React2.createElement(
    "div",
    {
      className: variant === "diff" ? ui_default.diffPop : ui_default.hoverCard,
      style: { left: cardAt.left, top: cardAt.top, width },
      onClick: (event) => {
        event.stopPropagation();
      },
      onPointerEnter: cancelHide,
      onPointerLeave: scheduleHide
    },
    card
  ) : null;
  return { cardNode, showCard, scheduleHide, cancelHide, hideCard };
}
function Item({
  icon,
  title,
  suffix,
  trail,
  sub,
  onClick,
  selected,
  titleAttr,
  dataId,
  card
}) {
  const className = [ui_default.item, sub ? ui_default.itemSub : "", selected ? ui_default.itemOn : ""].filter(Boolean).join(" ");
  const scrollRef = (0, import_react.useRef)(null);
  const scrollTimer = (0, import_react.useRef)(null);
  const startScroll = () => {
    const element = scrollRef.current;
    if (element === null) return;
    const max = element.scrollWidth - element.clientWidth;
    if (max <= 2) return;
    const seconds = Math.min(8, Math.max(1.4, max / 48));
    element.style.setProperty("--scroll-duration", `${seconds}s`);
    element.style.setProperty("--scroll-shift", `-${max}px`);
    element.dataset.scroll = "on";
    if (scrollTimer.current !== null) window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
      if (scrollRef.current !== null) scrollRef.current.dataset.scroll = "done";
    }, seconds * 1e3 + 40);
  };
  const resetScroll = () => {
    const element = scrollRef.current;
    if (scrollTimer.current !== null) {
      window.clearTimeout(scrollTimer.current);
      scrollTimer.current = null;
    }
    if (element === null) return;
    element.dataset.scroll = "off";
    element.style.setProperty("--scroll-shift", "0px");
  };
  const body = /* @__PURE__ */ React2.createElement(React2.Fragment, null, icon === void 0 ? null : /* @__PURE__ */ React2.createElement("span", { className: ui_default.icon }, icon), /* @__PURE__ */ React2.createElement("span", { className: ui_default.name, ref: scrollRef, title: titleAttr }, /* @__PURE__ */ React2.createElement("span", { className: ui_default.nameRun }, title, suffix === void 0 ? null : /* @__PURE__ */ React2.createElement("span", { className: ui_default.suffix }, suffix))), trail === void 0 ? null : /* @__PURE__ */ React2.createElement("span", { className: ui_default.trail }, trail));
  const dataAttr = dataId === void 0 ? {} : { "data-task-id": dataId };
  const rowRef = (0, import_react.useRef)(null);
  const { cardNode, showCard, scheduleHide, cancelHide } = useHoverCard(card, rowRef);
  const scrollProps = {
    onPointerEnter: () => {
      startScroll();
      showCard();
    },
    onPointerLeave: () => {
      resetScroll();
      scheduleHide();
    },
    onFocus: startScroll,
    onBlur: resetScroll
  };
  if (!onClick) return /* @__PURE__ */ React2.createElement("div", { className, ref: rowRef, ...dataAttr, ...scrollProps }, body, cardNode);
  return /* @__PURE__ */ React2.createElement(
    "div",
    {
      className,
      ref: rowRef,
      ...dataAttr,
      ...scrollProps,
      role: "button",
      tabIndex: 0,
      onClick,
      onKeyDown: (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }
    },
    body,
    cardNode
  );
}
function IconAction({
  ui,
  label,
  icon,
  onClick,
  disabled,
  tone,
  size = 26
}) {
  const className = [
    ui_default.iconButton,
    tone === "primary" ? ui_default.iconPrimary : "",
    tone === "danger" ? ui_default.iconDanger : ""
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ React2.createElement(Tip, { ui, label }, /* @__PURE__ */ React2.createElement(
    "button",
    {
      type: "button",
      className,
      style: { width: size, height: size },
      disabled,
      "aria-label": label,
      onClick
    },
    icon
  ));
}
function Pairs({ items }) {
  const shown = items.filter((item) => item.value > 0);
  if (shown.length === 0) return null;
  return /* @__PURE__ */ React2.createElement(React2.Fragment, null, shown.map((item) => /* @__PURE__ */ React2.createElement("span", { key: item.label, className: ui_default.pair }, /* @__PURE__ */ React2.createElement("span", { className: ui_default.pairLabel }, item.label), /* @__PURE__ */ React2.createElement(
    "span",
    {
      className: ui_default.pairValue,
      style: item.tone === "err" ? { color: "var(--dsw-alias-state-error-primary)" } : void 0
    },
    item.value
  ))));
}
var VIRTUAL_OVERSCAN = 4;
function virtualScroller(node) {
  let current = node.parentElement;
  while (current !== null) {
    const overflowY = window.getComputedStyle(current).overflowY;
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") return current;
    current = current.parentElement;
  }
  return null;
}
function VirtualList({ items, rowHeight, getKey, render }) {
  const wrapRef = (0, import_react.useRef)(null);
  const itemsRef = (0, import_react.useRef)(items);
  itemsRef.current = items;
  const [range, setRange] = (0, import_react.useState)({ start: 0, end: 0 });
  const update = (0, import_react.useCallback)(() => {
    const wrap = wrapRef.current;
    if (wrap === null) return;
    const scroller = virtualScroller(wrap);
    const wrapRect = wrap.getBoundingClientRect();
    const top = scroller === null ? wrapRect.top : wrapRect.top - scroller.getBoundingClientRect().top;
    const viewport = scroller === null ? window.innerHeight : scroller.clientHeight;
    const overscan = VIRTUAL_OVERSCAN * rowHeight;
    const count = itemsRef.current.length;
    const first = Math.max(0, Math.floor((-top - overscan) / rowHeight));
    const last = Math.min(count, Math.ceil((-top + viewport + overscan) / rowHeight));
    const next = { start: first, end: Math.max(first, last) };
    setRange((prev) => prev.start === next.start && prev.end === next.end ? prev : next);
  }, [rowHeight]);
  (0, import_react.useLayoutEffect)(update);
  (0, import_react.useLayoutEffect)(() => {
    const wrap = wrapRef.current;
    if (wrap === null) return void 0;
    const scroller = virtualScroller(wrap);
    let frame = 0;
    const schedule = () => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(wrap);
    if (scroller !== null) {
      observer.observe(scroller);
      scroller.addEventListener("scroll", schedule, { passive: true });
    }
    const intersection = new IntersectionObserver(schedule, scroller === null ? void 0 : { root: scroller });
    intersection.observe(wrap);
    update();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
      if (scroller !== null) scroller.removeEventListener("scroll", schedule);
    };
  }, [items.length, rowHeight, update]);
  const start = Math.min(range.start, items.length);
  const end = Math.min(range.end, items.length);
  return /* @__PURE__ */ React2.createElement("div", { ref: wrapRef, className: ui_default.virtualList, style: { height: items.length * rowHeight } }, items.slice(start, end).map((item, index) => /* @__PURE__ */ React2.createElement(
    "div",
    {
      key: getKey(item),
      className: ui_default.virtualRow,
      style: { top: (start + index) * rowHeight, height: rowHeight }
    },
    render(item, start + index)
  )));
}
var HEAD = 30;
var MIN_BODY = 88;
function SplitGroup(props) {
  const key = props.panes.map((pane) => pane.key).join("|");
  return /* @__PURE__ */ React2.createElement(SplitGroupInner, { key, ...props });
}
function SplitGroupInner({ panes, footer, expandKey, expandSignal }) {
  const keys = panes.map((pane) => pane.key).join("|");
  const groupKey = `group:${keys}`;
  const booted = (0, import_react.useRef)(null);
  if (booted.current === null || booted.current.key !== groupKey) {
    booted.current = { key: groupKey, layout: readPaneLayout(groupKey) };
  }
  const boot = booted.current.layout;
  const bootOrder = () => {
    if (boot === null || boot === void 0) return panes.map((_, index) => index);
    const byKey = new Map(panes.map((pane, index) => [pane.key, index]));
    const next = [];
    for (const key of boot.order) {
      const index = byKey.get(key);
      if (index !== void 0 && !next.includes(index)) next.push(index);
    }
    for (let index = 0; index < panes.length; index += 1) if (!next.includes(index)) next.push(index);
    return next;
  };
  const [sizes, setSizes] = (0, import_react.useState)(() => {
    if (boot === null || boot === void 0) return panes.map(() => 0);
    return panes.map((pane) => {
      const shut = boot.collapsed[pane.key] ?? pane.collapsed === true;
      if (shut) return HEAD;
      const saved = boot.sizes[pane.key];
      return typeof saved === "number" && saved > 0 ? Math.max(HEAD + MIN_BODY, Math.round(saved)) : 0;
    });
  });
  const [layoutTick, setLayoutTick] = (0, import_react.useState)(0);
  const [collapsed, setCollapsed] = (0, import_react.useState)(() => panes.map((pane, index) => {
    if (boot === null || boot === void 0) return pane.collapsed === true;
    return boot.collapsed[pane.key] ?? pane.collapsed === true;
  }));
  const [order, setOrder] = (0, import_react.useState)(bootOrder);
  const bodies = (0, import_react.useRef)([]);
  const panels = (0, import_react.useRef)([]);
  const expanded = (0, import_react.useRef)({});
  const avail = (0, import_react.useRef)(0);
  const [resizing, setResizing] = (0, import_react.useState)(-1);
  const [instant, setInstant] = (0, import_react.useState)(true);
  const [savedSizes, setSavedSizes] = (0, import_react.useState)(() => boot?.sizes ?? {});
  const [gutter, setGutter] = (0, import_react.useState)(0);
  const [moving, setMoving] = (0, import_react.useState)(null);
  const instantRef = (0, import_react.useRef)(true);
  const orderRef = (0, import_react.useRef)(order);
  const sizesRef = (0, import_react.useRef)(sizes);
  const collapsedRef = (0, import_react.useRef)(collapsed);
  orderRef.current = order;
  sizesRef.current = sizes;
  collapsedRef.current = collapsed;
  (0, import_react.useEffect)(() => {
    if (collapsed.length === panes.length && sizes.length === panes.length) return;
    setCollapsed((prev) => prev.length === panes.length ? prev : panes.map((pane, index) => prev[index] ?? pane.collapsed === true));
    setSizes((prev) => prev.length === panes.length ? prev : []);
    setLayoutTick((value) => value + 1);
  }, [panes.length]);
  const restored = (0, import_react.useRef)(boot === null || boot === void 0 ? null : groupKey);
  const seeded = (0, import_react.useRef)(boot !== null && boot !== void 0);
  const restoring = (0, import_react.useRef)(false);
  const remembered = (0, import_react.useRef)(
    boot === null || boot === void 0 ? {} : Object.fromEntries(panes.map((pane) => [pane.key, boot.expanded?.[pane.key] ?? boot.sizes[pane.key]]).filter((entry) => typeof entry[1] === "number" && entry[1] > 0))
  );
  const persist = () => {
    const layout = {
      order: orderRef.current.map((index) => panes[index].key),
      sizes: {},
      collapsed: {},
      expanded: { ...remembered.current }
    };
    const heights = panes.map((pane, index) => {
      const node = panels.current[index];
      const measured = node === void 0 || node === null ? 0 : node.getBoundingClientRect().height;
      if (collapsedRef.current[index] !== true && measured > 0) remembered.current[pane.key] = measured;
      return measured;
    });
    let total = 0;
    panes.forEach((pane, index) => {
      const shut = collapsedRef.current[index] === true;
      layout.collapsed[pane.key] = shut;
      const node = panels.current[index];
      const measured = node === void 0 || node === null ? 0 : node.getBoundingClientRect().height;
      const live = measured > 0 ? measured : heights[index] ?? 0;
      const height = Math.round(live > 0 ? live : 0);
      if (height > 0) {
        layout.sizes[pane.key] = height;
        total += height;
      }
    });
    layout.total = total;
    writePaneLayout(groupKey, layout);
    setSavedSizes(layout.sizes);
  };
  const logged = (0, import_react.useRef)("");
  (0, import_react.useEffect)(() => {
    if (sizes.length !== panes.length) return;
    const signature = JSON.stringify({
      saved: savedSizes,
      sizes,
      collapsed,
      available: avail.current
    });
    if (signature === logged.current) return;
    logged.current = signature;
  }, [savedSizes, sizes, collapsed]);
  (0, import_react.useLayoutEffect)(() => {
    const host = panels.current[order[0]]?.parentElement;
    if (!host) return;
    if (host.clientHeight === 0) return;
    const frame = requestAnimationFrame(() => {
      avail.current = host.clientHeight;
      const firstBody = bodies.current[0];
      if (firstBody !== void 0 && firstBody !== null) {
        const gap = firstBody.offsetWidth - firstBody.clientWidth;
        if (gap > 0 && gap !== gutter) setGutter(gap);
      }
      if (instantRef.current) {
        instantRef.current = false;
        requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
      }
      const next = panes.map((_, index) => {
        if (collapsedRef.current[index] === true) return HEAD;
        const value = sizesRef.current[index];
        return typeof value === "number" && value > HEAD ? Math.round(value) : 0;
      });
      const openOrderNow = order.filter((index) => collapsedRef.current[index] !== true);
      const missing = openOrderNow.filter((index) => next[index] === 0);
      if (missing.length > 0) {
        const known = next.reduce((sum, value) => sum + value, 0);
        const room = Math.max(HEAD + MIN_BODY, Math.round((avail.current - known) / missing.length));
        for (const index of missing) next[index] = room;
      }
      let excess = next.reduce((sum, value) => sum + value, 0) - avail.current;
      while (excess > 0.5) {
        let widest = -1;
        let room = 0;
        for (let index = 0; index < next.length; index += 1) {
          if (collapsedRef.current[index] === true) continue;
          const spare = next[index] - (HEAD + 20);
          if (spare > room) {
            room = spare;
            widest = index;
          }
        }
        if (widest < 0 || room <= 0) break;
        const cut = Math.min(room, excess);
        next[widest] -= cut;
        excess -= cut;
      }
      const used = next.reduce((sum, value) => sum + value, 0);
      const tailIndex = openOrderNow[openOrderNow.length - 1];
      if (tailIndex !== void 0 && avail.current - used > 0.5) next[tailIndex] += avail.current - used;
      panes.forEach((pane, index) => {
        if (collapsedRef.current[index] !== true && next[index] > HEAD) remembered.current[pane.key] = next[index];
      });
      setSizes(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [keys, layoutTick]);
  const floorOf = (index) => HEAD + (collapsed[index] ? 0 : MIN_BODY);
  const toggle = (index) => {
    restoring.current = false;
    if (collapsed[index] !== true && sizes[index] > HEAD) {
      remembered.current[panes[index].key] = sizes[index];
    }
    const closing = collapsed[index] !== true;
    setSizes((prev) => {
      if (prev.length !== panes.length) return prev;
      const next = [...prev];
      if (closing) {
        expanded.current[index] = prev[index];
        const freed = Math.max(0, prev[index] - HEAD);
        next[index] = HEAD;
        const open = order.filter((at) => at !== index && collapsed[at] !== true);
        const target = open[open.length - 1];
        if (target !== void 0) next[target] += freed;
        return next;
      }
      const othersOpen = order.filter((at) => at !== index && collapsed[at] !== true);
      if (othersOpen.length === 0 && avail.current > 0) {
        const used = order.reduce((sum, at) => sum + (at === index ? 0 : HEAD), 0);
        next[index] = Math.max(HEAD + MIN_BODY, avail.current - used);
        expanded.current[index] = next[index];
        return next;
      }
      let need = (expanded.current[index] ?? HEAD + 140) - HEAD;
      next[index] = HEAD;
      const spare = Math.max(0, avail.current - prev.reduce((sum, value) => sum + value, 0));
      const fromSpare = Math.min(need, spare);
      next[index] += fromSpare;
      need -= fromSpare;
      const position = order.indexOf(index);
      const below = order.slice(position + 1).reverse();
      const above = order.slice(0, position).reverse();
      for (const neighbour of [...below, ...above]) {
        if (need <= 0) break;
        if (neighbour === void 0 || collapsed[neighbour] === true) continue;
        const take = Math.min(need, Math.max(0, next[neighbour] - floorOf(neighbour)));
        next[neighbour] -= take;
        next[index] += take;
        need -= take;
      }
      return next;
    });
    setCollapsed((prev) => prev.map((value, at) => at === index ? !value : value));
    window.setTimeout(persist, 240);
  };
  (0, import_react.useEffect)(() => {
    const host = panels.current[order[0]]?.parentElement;
    if (host === void 0 || host === null) return;
    const observer = new ResizeObserver(() => {
      const height = host.clientHeight;
      if (height > 0 && Math.abs(height - avail.current) > 1) {
        if (avail.current === 0) {
          instantRef.current = true;
          setInstant(true);
        }
        avail.current = height;
        setLayoutTick((value) => value + 1);
      } else if (height === 0) {
        avail.current = 0;
      }
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [panes.length]);
  (0, import_react.useEffect)(() => {
    if (restoring.current) return void 0;
    if (sizes.length === panes.length) {
      const layout = {
        order: orderRef.current.map((index) => panes[index].key),
        sizes: {},
        collapsed: {}
      };
      let total = 0;
      panes.forEach((pane, index) => {
        const shut = collapsed[index] === true;
        layout.collapsed[pane.key] = shut;
        const height = Math.round(shut ? HEAD : sizes[index] ?? 0);
        if (height > 0) {
          layout.sizes[pane.key] = height;
          total += height;
        }
      });
      layout.total = total;
      writePaneLayout(groupKey, layout);
    }
    const timer = window.setTimeout(persist, 260);
    return () => window.clearTimeout(timer);
  }, [sizes]);
  (0, import_react.useEffect)(() => {
    if (restoring.current) return void 0;
    const timer = window.setTimeout(persist, 260);
    return () => window.clearTimeout(timer);
  }, [collapsed]);
  (0, import_react.useEffect)(() => {
    if (expandSignal === void 0 || expandSignal === 0 || expandKey === void 0) return;
    const index = panes.findIndex((pane) => pane.key === expandKey);
    if (index < 0 || collapsed[index] !== true) return;
    toggle(index);
  }, [expandSignal, expandKey]);
  const floorOfRef = (index) => HEAD + (collapsedRef.current[index] ? 0 : MIN_BODY);
  const hasExpandedAbove = (position) => {
    for (let i = position - 1; i >= 0; i -= 1) {
      if (collapsed[view[i]] !== true) return true;
    }
    return false;
  };
  const beginResize = (top, bottom, event) => {
    restoring.current = false;
    if (event.button !== 0) return;
    event.preventDefault();
    const snapshot = [...sizesRef.current];
    if (snapshot.length !== panes.length) return;
    const host = panels.current[orderRef.current[0]]?.parentElement;
    if (host) avail.current = host.clientHeight;
    const order2 = orderRef.current;
    const at = order2.indexOf(top);
    let anchor = -1;
    for (let i = at; i >= 0; i -= 1) {
      if (collapsed[order2[i]] !== true) {
        anchor = order2[i];
        break;
      }
    }
    if (anchor < 0 || anchor === bottom) return;
    const startY = event.clientY;
    setResizing(bottom);
    top = anchor;
    document.body.classList.add("df-resizing");
    const chains = (() => {
      const rects = panes.map((_, index) => panels.current[index]?.getBoundingClientRect() ?? null);
      const ordered = panes.map((_, index) => index).filter((index) => rects[index] !== null).sort((a, b) => (rects[a]?.top ?? 0) - (rects[b]?.top ?? 0));
      const above = ordered.filter((index) => index !== bottom && (rects[index]?.bottom ?? 0) <= startY + 8);
      const below = ordered.filter((index) => (rects[index]?.top ?? 0) >= startY - 8);
      const up = above.filter((index) => collapsedRef.current[index] !== true).reverse();
      const down = below.filter((index) => collapsedRef.current[index] !== true);
      return { up, down };
    })();
    if (chains.up.length === 0 || chains.down.length === 0) {
      setResizing(-1);
      return;
    }
    const onMove = (moveEvent) => {
      const next = [...snapshot];
      const delta = moveEvent.clientY - startY;
      const total = snapshot.reduce((sum, value) => sum + value, 0);
      const spare = Math.max(0, avail.current - total);
      const { up, down } = chains;
      if (delta > 0) {
        let want = delta;
        for (const index of down) {
          if (want <= 0) break;
          const take = Math.min(want, next[index] - floorOfRef(index));
          if (take <= 0) continue;
          next[index] -= take;
          want -= take;
        }
        const granted = delta - want + Math.min(want, spare);
        if (granted > 0) next[up[0]] += granted;
      } else if (delta < 0) {
        let want = -delta;
        for (const index of up) {
          if (want <= 0) break;
          const take = Math.min(want, next[index] - floorOfRef(index));
          if (take <= 0) continue;
          next[index] -= take;
          want -= take;
        }
        const grow = -delta - want + Math.min(want, spare);
        if (grow > 0) next[down[0]] += grow;
      } else {
        return;
      }
      setSizes((prev) => prev.length === next.length ? next : prev);
    };
    const onUp = () => {
      setResizing(-1);
      document.body.classList.remove("df-resizing");
      requestAnimationFrame(persist);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };
  const beginMove = (index, event) => {
    restoring.current = false;
    if (event.button !== 0) return;
    if (event.target?.closest("[data-pane-actions]") !== null) return;
    const button = event.currentTarget;
    const startY = event.clientY;
    let moved = false;
    const locate = (y) => {
      const keys2 = orderRef.current;
      const host = panels.current[keys2[0]]?.parentElement;
      if (!host) return { at: keys2.indexOf(index), top: 0 };
      const hostRect = host.getBoundingClientRect();
      let at = keys2.length;
      for (let position = 0; position < keys2.length; position += 1) {
        const rect = panels.current[keys2[position]]?.getBoundingClientRect();
        if (rect === void 0) continue;
        if (y < rect.top + rect.height / 2) {
          at = position;
          break;
        }
      }
      const anchorRect = at < keys2.length ? panels.current[keys2[at]]?.getBoundingClientRect() : panels.current[keys2[keys2.length - 1]]?.getBoundingClientRect();
      const raw = at < keys2.length ? anchorRect?.top ?? hostRect.top : anchorRect?.bottom ?? hostRect.bottom;
      const top = Math.max(hostRect.top, Math.min(raw, hostRect.bottom - 2));
      return { at, top };
    };
    const slotAt = (y) => locate(y).at;
    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("df-dragging");
      setMoving(null);
    };
    const onMove = (moveEvent) => {
      if (!moved && Math.abs(moveEvent.clientY - startY) < 4) return;
      if (!moved) {
        moved = true;
        document.body.classList.add("df-dragging");
        window.dispatchEvent(new CustomEvent("dev-flow:dragstart"));
      }
      const host = panels.current[orderRef.current[0]]?.parentElement;
      const rect = host?.getBoundingClientRect();
      const spot = locate(moveEvent.clientY);
      setMoving({
        index,
        at: spot.at,
        x: moveEvent.clientX,
        y: moveEvent.clientY,
        lineTop: spot.top,
        box: rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : { left: 0, top: 0, width: 0, height: 0 }
      });
    };
    const onUp = (upEvent) => {
      stop();
      if (!moved) {
        toggle(index);
        button.blur();
        return;
      }
      const at = slotAt(upEvent.clientY);
      setOrder((prev) => {
        const position = prev.indexOf(index);
        if (position < 0) return prev;
        let to = at;
        if (to > position) to -= 1;
        to = Math.max(0, Math.min(prev.length - 1, to));
        if (to === position) return prev;
        const next = [...prev];
        next.splice(position, 1);
        next.splice(to, 0, index);
        return next;
      });
      requestAnimationFrame(persist);
    };
    const onCancel = () => stop();
    const onKey = (keyEvent) => {
      if (keyEvent.key === "Escape") stop();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
  };
  const view = order;
  const lastOpenPosition = (() => {
    for (let position = view.length - 1; position >= 0; position -= 1) {
      if (collapsed[view[position]] !== true) return position;
    }
    return -1;
  })();
  const sinkPosition = lastOpenPosition >= 0 && lastOpenPosition < view.length - 1 ? lastOpenPosition + 1 : -1;
  return /* @__PURE__ */ React2.createElement(
    "div",
    {
      className: `${ui_default.group} ${instant ? ui_default.groupInstant : ""} ${resizing >= 0 ? ui_default.groupResizing : ""} ${moving === null ? "" : ui_default.groupMoving}`,
      style: { "--df-gutter": `${gutter}px` }
    },
    moving === null ? null : (
      // fixed 覆盖层：不受分区 overflow / 层叠影响，永远压在面板和拖动浮层之上。
      /* @__PURE__ */ React2.createElement(
        "span",
        {
          className: ui_default.dropLine,
          style: {
            top: moving.lineTop,
            left: moving.box.left + 4,
            width: Math.max(0, moving.box.width - 8)
          },
          "aria-hidden": "true"
        }
      )
    ),
    moving === null ? null : /* @__PURE__ */ React2.createElement(
      "span",
      {
        className: ui_default.dragGhost,
        style: (() => {
          const flipX = moving.x > window.innerWidth - 264;
          const nearTop = moving.y < 32;
          const height = 26;
          return {
            top: nearTop ? moving.y + 6 : moving.y - height,
            left: moving.x,
            transform: flipX ? "translateX(-100%)" : void 0
          };
        })(),
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React2.createElement("span", { className: ui_default.dragGhostTitle }, panes[moving.index]?.title ?? ""),
      panes[moving.index]?.count === void 0 ? null : /* @__PURE__ */ React2.createElement("span", { className: ui_default.dragGhostCount }, panes[moving.index]?.count),
      /* @__PURE__ */ React2.createElement("span", { className: `${ui_default.panelChev} ${collapsed[moving.index] !== true ? ui_default.panelChevOpen : ""}` }, Chevron())
    ),
    view.map((index, position) => {
      const pane = panes[index];
      const isCollapsed = collapsed[index] === true;
      const size = sizes[index];
      const style = size === void 0 ? { flex: "1 1 0" } : {
        // 高度全部由 sizes 显式决定：不再用 flex-grow 抢空间，
        // 否则控件实际高度会和 sizes 记的值对不上，下一次拖拽就跳。
        flexBasis: isCollapsed ? HEAD : size,
        flexGrow: 0,
        flexShrink: 0,
        // 尾部折叠块沉底：多余高度留在它上方。
        marginTop: position === sinkPosition ? "auto" : void 0
      };
      return /* @__PURE__ */ React2.createElement(
        "section",
        {
          key: pane.key,
          className: `${ui_default.panel} ${isCollapsed ? ui_default.panelCollapsed : ui_default.panelOpen} ${moving?.index === index ? ui_default.panelMoving : ""}`,
          style,
          ref: (node) => {
            panels.current[index] = node;
          }
        },
        position > 0 && !isCollapsed && hasExpandedAbove(position) && /* @__PURE__ */ React2.createElement(
          "div",
          {
            className: `${ui_default.grip} ${resizing === index ? ui_default.gripActive : ""}`,
            role: "separator",
            "aria-orientation": "horizontal",
            "aria-label": "\u62D6\u52A8\u8C03\u6574\u9AD8\u5EA6\uFF0C\u53CC\u51FB\u6298\u53E0",
            title: "\u62D6\u52A8\u8C03\u6574\u9AD8\u5EA6\uFF0C\u53CC\u51FB\u6298\u53E0",
            onPointerDown: (event) => beginResize(view[position - 1], index, event),
            onDoubleClick: () => toggle(index)
          }
        ),
        pane.header === void 0 ? /* @__PURE__ */ React2.createElement(
          "button",
          {
            type: "button",
            className: ui_default.panelHead,
            "aria-expanded": !isCollapsed,
            onPointerDown: (event) => beginMove(index, event)
          },
          /* @__PURE__ */ React2.createElement("span", { className: ui_default.panelChev }, Chevron()),
          /* @__PURE__ */ React2.createElement("span", { className: ui_default.panelTitle }, pane.title),
          pane.count === void 0 ? null : /* @__PURE__ */ React2.createElement("span", { className: ui_default.panelCount }, pane.count),
          /* @__PURE__ */ React2.createElement("span", { className: ui_default.panelTail, "data-pane-actions": true }, pane.actions)
        ) : /* @__PURE__ */ React2.createElement("div", { className: `${ui_default.panelHead} ${ui_default.panelSearch}` }, pane.header),
        /* @__PURE__ */ React2.createElement(
          "div",
          {
            className: ui_default.panelBody,
            ref: (node) => {
              bodies.current[index] = node;
            },
            style: moving === null ? void 0 : { pointerEvents: "none" }
          },
          pane.content
        )
      );
    }),
    footer
  );
}
var Boundary = class extends React2.Component {
  state = { message: null };
  static getDerivedStateFromError(error) {
    return { message: error instanceof Error ? error.message : String(error) };
  }
  render() {
    if (this.state.message !== null) {
      return /* @__PURE__ */ React2.createElement("div", { className: ui_default.empty }, /* @__PURE__ */ React2.createElement("p", { className: ui_default.emptyText }, this.state.message));
    }
    return this.props.children;
  }
};
function Alert({ items, tone = "warn" }) {
  if (items.length === 0) return null;
  const color = tone === "err" ? "var(--dsw-alias-state-error-primary)" : "var(--dsw-alias-state-warn-primary)";
  return /* @__PURE__ */ React2.createElement("div", { className: ui_default.alert, role: "status", style: { color } }, /* @__PURE__ */ React2.createElement("span", { className: ui_default.alertIcon }, IconWarning()), /* @__PURE__ */ React2.createElement("span", { className: ui_default.alertBody }, items.map((item, index) => /* @__PURE__ */ React2.createElement("span", { key: `${index}:${item}`, className: ui_default.alertLine }, item))));
}
var toastSeq = 0;
var toastSubscribers = /* @__PURE__ */ new Set();
function notify(text, tone = "error") {
  if (text === "") return;
  const message = { id: ++toastSeq, text, tone };
  for (const push of toastSubscribers) push(message);
}
var TOAST_LIFETIME = 2600;
var TOAST_EXIT = 180;
var TOAST_STACK = 3;
function Toaster() {
  const [items, setItems] = (0, import_react.useState)([]);
  const itemsRef = (0, import_react.useRef)([]);
  const timers = (0, import_react.useRef)(/* @__PURE__ */ new Map());
  (0, import_react.useEffect)(() => {
    const sync = (next) => {
      itemsRef.current = next;
      setItems(next);
    };
    const clear = (id) => {
      const handles = timers.current.get(id) ?? [];
      for (const handle of handles) window.clearTimeout(handle);
      timers.current.delete(id);
    };
    const schedule = (id) => {
      clear(id);
      const hide = window.setTimeout(() => {
        sync(itemsRef.current.map((item) => item.id === id ? { ...item, closing: true } : item));
        const drop = window.setTimeout(() => {
          sync(itemsRef.current.filter((item) => item.id !== id));
          timers.current.delete(id);
        }, TOAST_EXIT);
        timers.current.set(id, [drop]);
      }, TOAST_LIFETIME);
      timers.current.set(id, [hide]);
    };
    const push = (message) => {
      const same = itemsRef.current.find((item) => item.text === message.text && item.tone === message.tone);
      if (same) {
        schedule(same.id);
        sync(itemsRef.current.map((item) => item.id === same.id ? { ...item, closing: false } : item));
        return;
      }
      const next = [...itemsRef.current, { ...message, closing: false }];
      while (next.length > TOAST_STACK) {
        const oldest = next.shift();
        if (oldest) clear(oldest.id);
      }
      sync(next);
      schedule(message.id);
    };
    toastSubscribers.add(push);
    return () => {
      toastSubscribers.delete(push);
      for (const id of [...timers.current.keys()]) clear(id);
    };
  }, []);
  if (items.length === 0) return null;
  return /* @__PURE__ */ React2.createElement("div", { className: ui_default.toasts }, items.map((item) => /* @__PURE__ */ React2.createElement("div", { key: item.id, className: ui_default.toast, "data-tone": item.tone, "data-closing": item.closing ? "true" : void 0, role: "status" }, /* @__PURE__ */ React2.createElement("span", { className: ui_default.toastIcon }, item.tone === "error" ? /* @__PURE__ */ React2.createElement(IconCircleX, null) : item.tone === "success" ? /* @__PURE__ */ React2.createElement(IconCircleCheck, null) : /* @__PURE__ */ React2.createElement("span", { className: ui_default.toastDot })), /* @__PURE__ */ React2.createElement("span", { className: ui_default.toastText }, item.text))));
}
function Empty({ icon, text }) {
  return /* @__PURE__ */ React2.createElement("div", { className: ui_default.empty }, /* @__PURE__ */ React2.createElement("span", { className: ui_default.emptyIcon }, icon ?? IconTray()), /* @__PURE__ */ React2.createElement("span", null, text));
}
function Svg({ children, size = 16, viewBox = "0 0 16 16", strokeWidth = 1 }) {
  return /* @__PURE__ */ React2.createElement(
    "svg",
    {
      width: size,
      height: size,
      viewBox,
      fill: "none",
      stroke: "currentColor",
      strokeWidth,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
    children
  );
}
function Chevron() {
  return /* @__PURE__ */ React2.createElement(Svg, { size: 14, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "m9 18 6-6-6-6" }));
}
function IconDevTask() {
  return /* @__PURE__ */ React2.createElement(Svg, { size: 18, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" }), /* @__PURE__ */ React2.createElement("path", { d: "M14 2v5a1 1 0 0 0 1 1h5" }), /* @__PURE__ */ React2.createElement("path", { d: "M10 12.5 8 15l2 2.5" }), /* @__PURE__ */ React2.createElement("path", { d: "m14 12.5 2 2.5-2 2.5" }));
}
function IconAcceptTask() {
  return /* @__PURE__ */ React2.createElement(Svg, { size: 18, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "m13 13.5 2-2.5-2-2.5" }), /* @__PURE__ */ React2.createElement("path", { d: "m21 21-4.3-4.3" }), /* @__PURE__ */ React2.createElement("path", { d: "M9 8.5 7 11l2 2.5" }), /* @__PURE__ */ React2.createElement("circle", { cx: "11", cy: "11", r: "8" }));
}
function IconRepo() {
  return /* @__PURE__ */ React2.createElement(Svg, { size: 18, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M10 10.5 8 13l2 2.5" }), /* @__PURE__ */ React2.createElement("path", { d: "m14 10.5 2 2.5-2 2.5" }), /* @__PURE__ */ React2.createElement("path", { d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z" }));
}
function IconTray() {
  return /* @__PURE__ */ React2.createElement(Svg, { size: 28 }, /* @__PURE__ */ React2.createElement("path", { d: "M3.2 9.2h2.6l1.2 2h4l1.2-2h2.6" }), /* @__PURE__ */ React2.createElement("path", { d: "M3.2 9.2 5 4.9A1.4 1.4 0 0 1 6.3 4h5.4a1.4 1.4 0 0 1 1.3.9l1.8 4.3v4.2a1.4 1.4 0 0 1-1.4 1.4H4.6a1.4 1.4 0 0 1-1.4-1.4Z" }));
}
function IconCheck({ size = 16 }) {
  return /* @__PURE__ */ React2.createElement(Svg, { size, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M20 6 9 17l-5-5" }));
}
function IconBadgeCheck() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" }), /* @__PURE__ */ React2.createElement("path", { d: "m16 9-5.5 5.5L8 12" }));
}
function IconTrash() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M10 11v6" }), /* @__PURE__ */ React2.createElement("path", { d: "M14 11v6" }), /* @__PURE__ */ React2.createElement("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }), /* @__PURE__ */ React2.createElement("path", { d: "M3 6h18" }), /* @__PURE__ */ React2.createElement("path", { d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }));
}
function Tip({ ui, label, children }) {
  if (ui?.Tooltip === void 0) return (0, import_react.cloneElement)(children, { title: label });
  const Component2 = ui.Tooltip;
  return /* @__PURE__ */ React2.createElement(Component2, { label, side: "bottom", delayMs: 400 }, children);
}
function IconPause() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "10" }), /* @__PURE__ */ React2.createElement("path", { d: "M10 15V9" }), /* @__PURE__ */ React2.createElement("path", { d: "M14 15V9" }));
}
function IconPlay() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "10" }), /* @__PURE__ */ React2.createElement("path", { d: "m10 8 6 4-6 4Z" }));
}
function IconStop() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("rect", { x: "4", y: "4", width: "16", height: "16", rx: "2" }));
}
function IconTrashOff() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M10 11v6" }), /* @__PURE__ */ React2.createElement("path", { d: "M14 17v-3" }), /* @__PURE__ */ React2.createElement("path", { d: "M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-1.576.768" }), /* @__PURE__ */ React2.createElement("path", { d: "M19 6v7.344" }), /* @__PURE__ */ React2.createElement("path", { d: "m2 2 20 20" }), /* @__PURE__ */ React2.createElement("path", { d: "M21 6h-9.344" }), /* @__PURE__ */ React2.createElement("path", { d: "M3 6h3" }), /* @__PURE__ */ React2.createElement("path", { d: "M5 6v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1" }));
}
function IconCircleCheck() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "10" }), /* @__PURE__ */ React2.createElement("path", { d: "m16 9-5.5 5.5L8 12" }));
}
function IconCircleX() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "10" }), /* @__PURE__ */ React2.createElement("path", { d: "m15 9-6 6" }), /* @__PURE__ */ React2.createElement("path", { d: "m9 9 6 6" }));
}
function IconSearch({ size = 16 } = {}) {
  return /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React2.createElement("circle", { cx: "7.2", cy: "7.2", r: "4.2" }), /* @__PURE__ */ React2.createElement("path", { d: "M10.4 10.4 13.6 13.6" }));
}
function IconClose({ size = 16 } = {}) {
  return /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React2.createElement("path", { d: "M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8" }));
}
function IconCancel() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M18 6 6 18" }), /* @__PURE__ */ React2.createElement("path", { d: "m6 6 12 12" }));
}
function IconSelectAll() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "m3 17 2 2 4-4" }), /* @__PURE__ */ React2.createElement("path", { d: "m3 7 2 2 4-4" }), /* @__PURE__ */ React2.createElement("path", { d: "M13 6h8" }), /* @__PURE__ */ React2.createElement("path", { d: "M13 12h8" }), /* @__PURE__ */ React2.createElement("path", { d: "M13 18h8" }));
}
function IconWarning() {
  return /* @__PURE__ */ React2.createElement(Svg, { size: 16, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 9v4" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 17h.01" }));
}
function IconMerge({ size = 16 } = {}) {
  return /* @__PURE__ */ React2.createElement(Svg, { size, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("circle", { cx: "18", cy: "18", r: "3" }), /* @__PURE__ */ React2.createElement("circle", { cx: "6", cy: "6", r: "3" }), /* @__PURE__ */ React2.createElement("path", { d: "M6 21V9a9 9 0 0 0 9 9" }));
}
function IconSchedule() {
  return /* @__PURE__ */ React2.createElement(Svg, { size: 18, viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M13 13.74a2 2 0 0 1-2 0L2.5 8.87a1 1 0 0 1 0-1.74L11 2.26a2 2 0 0 1 2 0l8.5 4.87a1 1 0 0 1 0 1.74z" }), /* @__PURE__ */ React2.createElement("path", { d: "m20 14.285 1.5.845a1 1 0 0 1 0 1.74L13 21.74a2 2 0 0 1-2 0l-8.5-4.87a1 1 0 0 1 0-1.74l1.5-.845" }));
}
function IconRefresh() {
  return /* @__PURE__ */ React2.createElement(Svg, { viewBox: "0 0 24 24", strokeWidth: 1.5 }, /* @__PURE__ */ React2.createElement("path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" }), /* @__PURE__ */ React2.createElement("path", { d: "M21 3v5h-5" }), /* @__PURE__ */ React2.createElement("path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" }), /* @__PURE__ */ React2.createElement("path", { d: "M8 16H3v5" }));
}

// src/client/ui.tsx
function loadUi() {
  try {
    return require("@deepseek-ai/dsh-client-ui-primitives") ?? {};
  } catch {
    return {};
  }
}
function ActionButton({
  ui,
  children,
  onClick,
  disabled,
  title,
  variant = "outline",
  size = "sm",
  type = "button",
  className,
  ariaLabel
}) {
  if (ui.Button) {
    return /* @__PURE__ */ React.createElement(ui.Button, { type, className, variant, size, disabled, title, "aria-label": ariaLabel, onClick }, children);
  }
  return /* @__PURE__ */ React.createElement("button", { type, className, disabled, title, "aria-label": ariaLabel, onClick }, children);
}

// src/client/vendor/FileDiff.tsx
var import_react2 = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/vendor/FileDiff.module.css
register("/** Shared comparison layout, header, states, and numbered diff lines for previews and review tabs. */\n.df-root-683bfa { --diff-empty-fill: color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 50%, transparent); display: flex; flex-direction: column; box-sizing: border-box; width: 100%; min-height: 0; color: var(--dsw-alias-label-primary); }\n.df-header-683bfa { display: flex; flex: 0 0 auto; gap: 6px; align-items: center; box-sizing: border-box; height: 38px; padding: 0 6px 0 8px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }\n.df-status-683bfa { display: flex; gap: 12px; align-items: center; margin: 0; padding: 16px; font-size: 13px; color: var(--dsw-alias-label-secondary); }\n.df-body-683bfa { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; overflow: auto; padding: 8px 0 16px; font: var(--dsw-font-markdown-code-block); }\n.df-columns-683bfa { display: grid; flex: 1 1 auto; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 0; }\n/* One intrinsic-width track keeps every hunk and row painted across the scrollable content. */\n.df-column-683bfa, .df-body-683bfa[data-review-view='unified']:not([data-review-wrap]) { display: grid; grid-template-columns: minmax(max-content, 100%); align-content: start; }\n.df-column-683bfa { min-width: 0; overflow-x: scroll; overscroll-behavior: none; }\n.df-column-683bfa + .df-column-683bfa { border-left: 0.5px solid var(--dsw-alias-border-l3); }\n.df-sideLine-683bfa { display: grid; grid-template-columns: 3.5em max-content; box-sizing: border-box; min-width: 100%; width: max-content; min-height: 22px; line-height: 22px; white-space: pre; }\n.df-note-683bfa { margin: 0; padding: 4px 16px 8px; font: var(--dsw-font-xs-13); color: var(--dsw-alias-label-tertiary); }\n.df-hunk-683bfa { margin-bottom: 8px; }\n.df-hunkHeader-683bfa { padding: 4px 16px; color: var(--dsw-alias-label-tertiary); white-space: pre; }\n.df-line-683bfa { display: grid; grid-template-columns: 3.5em 3.5em 1.2em minmax(0, 1fr); box-sizing: border-box; min-height: 22px; line-height: 22px; white-space: pre; }\n.df-splitLine-683bfa { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 22px; line-height: 22px; white-space: pre; }\n.df-cell-683bfa { display: grid; grid-template-columns: 3.5em minmax(0, 1fr); box-sizing: border-box; min-width: 0; }\n.df-cell-683bfa + .df-cell-683bfa { border-left: 0.5px solid var(--dsw-alias-border-l3); }\n.df-number-683bfa { padding-right: 8px; color: var(--dsw-alias-label-tertiary); text-align: right; user-select: none; }\n.df-sign-683bfa { text-align: center; user-select: none; }\n.df-text-683bfa { padding-right: 16px; }\n.df-body-683bfa[data-review-wrap] .df-line-683bfa, .df-body-683bfa[data-review-wrap] .df-splitLine-683bfa { white-space: pre-wrap; }\n.df-body-683bfa[data-review-wrap] .df-text-683bfa { overflow-wrap: anywhere; }\n.df-add-683bfa { --diff-gutter-fill: var(--dsw-alias-file-diff-added-gutter); --diff-marker: var(--dsw-alias-file-diff-added-marker); background: var(--dsw-alias-file-diff-added-bg); }\n.df-del-683bfa { --diff-gutter-fill: var(--dsw-alias-file-diff-deleted-gutter); --diff-marker: var(--dsw-alias-file-diff-deleted-marker); background: var(--dsw-alias-file-diff-deleted-bg); }\n.df-add-683bfa .df-number-683bfa, .df-del-683bfa .df-number-683bfa { background: var(--diff-gutter-fill); color: var(--diff-marker); }\n.df-add-683bfa .df-number-683bfa:first-child, .df-del-683bfa .df-number-683bfa:first-child { box-shadow: inset 3px 0 0 var(--diff-marker); }\n.df-add-683bfa .df-sign-683bfa, .df-del-683bfa .df-sign-683bfa { color: var(--diff-marker); }\n.df-context-683bfa .df-text-683bfa { color: var(--dsw-alias-label-secondary); }\n.df-empty-683bfa { background: var(--diff-empty-fill); }\n");
var FileDiff_default = { "root": "df-root-683bfa", "header": "df-header-683bfa", "status": "df-status-683bfa", "body": "df-body-683bfa", "columns": "df-columns-683bfa", "column": "df-column-683bfa", "sideLine": "df-sideLine-683bfa", "note": "df-note-683bfa", "hunk": "df-hunk-683bfa", "hunkHeader": "df-hunkHeader-683bfa", "line": "df-line-683bfa", "splitLine": "df-splitLine-683bfa", "cell": "df-cell-683bfa", "number": "df-number-683bfa", "sign": "df-sign-683bfa", "text": "df-text-683bfa", "add": "df-add-683bfa", "del": "df-del-683bfa", "context": "df-context-683bfa", "empty": "df-empty-683bfa" };

// src/client/vendor/FileDiff.tsx
var MAX_RENDERED_LINES = 5e3;
function highlightedSide(rows, side, highlighter) {
  const source = rows.flatMap((row) => {
    const no = row[side];
    return no === void 0 ? [] : [{ no, text: row.text }];
  });
  if (source.length === 0) return /* @__PURE__ */ new Map();
  const highlighted = highlighter(source.map((line) => line.text).join("\n"));
  if (highlighted === void 0) return void 0;
  return new Map(source.map((line, index) => {
    return [line.no, highlighted[index] ?? []];
  }));
}
function hunkHighlights(hunk, highlighter) {
  const rows = hunkRows(hunk);
  return { old: highlightedSide(rows, "old", highlighter), new: highlightedSide(rows, "new", highlighter) };
}
function DiffText({ text, spans }) {
  return /* @__PURE__ */ React.createElement("span", { className: FileDiff_default.text, "data-diff-code": spans === void 0 ? void 0 : "" }, spans === void 0 ? text : spans.map((span, index) => /* @__PURE__ */ React.createElement("span", { key: index, style: span.style }, span.text)));
}
function hunkRows(hunk) {
  let oldNo = hunk.oldStart;
  let newNo = hunk.newStart;
  return hunk.lines.map((line) => {
    const text = line.slice(1);
    switch (line[0]) {
      case "+":
        return { kind: "add", old: void 0, new: newNo++, text };
      case "-":
        return { kind: "del", old: oldNo++, new: void 0, text };
      default:
        return { kind: "context", old: oldNo++, new: newNo++, text };
    }
  });
}
function splitRows(hunk) {
  const rows = [];
  let dels = [];
  let adds = [];
  const flush = () => {
    for (let at = 0; at < Math.max(dels.length, adds.length); at += 1) {
      const left = dels[at];
      const right = adds[at];
      rows.push({ ...left === void 0 ? {} : { left }, ...right === void 0 ? {} : { right } });
    }
    dels = [];
    adds = [];
  };
  for (const row of hunkRows(hunk)) {
    if (row.kind === "del") dels.push({ no: row.old, text: row.text, kind: "del" });
    else if (row.kind === "add") adds.push({ no: row.new, text: row.text, kind: "add" });
    else {
      flush();
      rows.push({ left: { no: row.old, text: row.text, kind: "context" }, right: { no: row.new, text: row.text, kind: "context" } });
    }
  }
  flush();
  return rows;
}
function renderedHunks(hunks) {
  let budget = MAX_RENDERED_LINES;
  const kept = [];
  for (const hunk of hunks) {
    if (budget === 0) return { hunks: kept, truncated: true };
    kept.push(hunk.lines.length <= budget ? hunk : { ...hunk, lines: hunk.lines.slice(0, budget) });
    budget -= Math.min(budget, hunk.lines.length);
  }
  return { hunks: kept, truncated: hunks.some((hunk, at) => kept[at] !== hunk) };
}
function noteOf(diff) {
  if (!diff.before) return "diff.created";
  if (!diff.after) return "diff.deleted";
  if (diff.hunks.length === 0) return "diff.unchanged";
  return void 0;
}
function FileDiff({ state, split, wrap, retry, t }) {
  if (state === void 0 || state === "loading") return /* @__PURE__ */ React.createElement("p", { className: FileDiff_default.status, role: "status" }, t("diff.loading"));
  if (state === "missing") return /* @__PURE__ */ React.createElement("p", { className: FileDiff_default.status }, t("diff.missing"));
  if (state === "error") {
    return /* @__PURE__ */ React.createElement("div", { className: FileDiff_default.status }, /* @__PURE__ */ React.createElement("span", null, t("diff.error")), /* @__PURE__ */ React.createElement(import_dsh_client_ui_primitives.Button, { size: "sm", onClick: retry }, t("presented.retry")));
  }
  if (state.kind === "binary") return /* @__PURE__ */ React.createElement("p", { className: FileDiff_default.status }, t("diff.binary"));
  if (state.kind === "oversized") return /* @__PURE__ */ React.createElement("p", { className: FileDiff_default.status }, t("diff.oversized"));
  const hasAdditions = state.hunks.some((hunk) => hunk.lines.some((line) => line.startsWith("+")));
  const hasDeletions = state.hunks.some((hunk) => hunk.lines.some((line) => line.startsWith("-")));
  const oneSided = hasAdditions !== hasDeletions;
  return /* @__PURE__ */ React.createElement(TextDiff, { diff: state, split: split && !oneSided, wrap, t });
}
function splitRowKind(row) {
  return row.left?.kind === "del" ? "del" : row.right?.kind === "add" ? "add" : "context";
}
function hunkHeader(hunk) {
  return `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`;
}
function SplitColumns({ hunks, highlights }) {
  const paired = (0, import_react2.useMemo)(() => hunks.map((hunk) => ({ header: hunkHeader(hunk), rows: splitRows(hunk) })), [hunks]);
  const columns = (0, import_react2.useRef)({ left: null, right: null });
  const offsets = (0, import_react2.useRef)({ left: { scrollLeft: 0, scrollTop: 0 }, right: { scrollLeft: 0, scrollTop: 0 } });
  const follow = (side) => (event) => {
    const peer = side === "left" ? "right" : "left";
    const other = columns.current[peer];
    if (other === null) return;
    for (const axis of ["scrollLeft", "scrollTop"]) {
      const value = event.currentTarget[axis];
      if (offsets.current[side][axis] === value) continue;
      offsets.current[side][axis] = value;
      other[axis] = value;
      offsets.current[peer][axis] = other[axis];
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: FileDiff_default.columns }, ["left", "right"].map((side) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: side,
      className: FileDiff_default.column,
      "data-diff-side": side,
      ref: (element) => {
        columns.current[side] = element;
      },
      onScroll: follow(side)
    },
    paired.map((hunk, position) => /* @__PURE__ */ React.createElement("section", { key: position, className: FileDiff_default.hunk }, /* @__PURE__ */ React.createElement("div", { className: FileDiff_default.hunkHeader, "data-diff-hunk-header": true }, hunk.header), hunk.rows.map((row, at) => {
      const cell = row[side];
      const spans = cell === void 0 ? void 0 : highlights[position]?.[side === "left" ? "old" : "new"]?.get(cell.no);
      return /* @__PURE__ */ React.createElement("div", { key: at, className: `${FileDiff_default.sideLine} ${cell === void 0 ? FileDiff_default.empty : FileDiff_default[cell.kind]}`, "data-diff-line": splitRowKind(row) }, /* @__PURE__ */ React.createElement("span", { className: FileDiff_default.number }, cell?.no ?? ""), /* @__PURE__ */ React.createElement(DiffText, { text: cell?.text ?? "", spans }));
    })))
  )));
}
function TextDiff({ diff, split, wrap, t }) {
  const note = noteOf(diff);
  const { hunks, truncated } = (0, import_react2.useMemo)(() => renderedHunks(diff.hunks), [diff.hunks]);
  const highlighter = (0, import_dsh_client_ui_primitives.useCodeHighlighter)((0, import_dsh_client_ui_primitives.languageForPath)(diff.path));
  const highlights = (0, import_react2.useMemo)(() => hunks.map((hunk) => hunkHighlights(hunk, highlighter)), [hunks, highlighter]);
  return /* @__PURE__ */ React.createElement("div", { className: FileDiff_default.body, "data-review-view": split ? "split" : "unified", "data-review-wrap": wrap || void 0 }, note !== void 0 && /* @__PURE__ */ React.createElement("p", { className: FileDiff_default.note, "data-diff-note": hunks.length === 0 ? "empty" : "metadata" }, t(note)), diff.coarse && /* @__PURE__ */ React.createElement("p", { className: FileDiff_default.note, "data-diff-coarse": true }, t("diff.coarse")), truncated && /* @__PURE__ */ React.createElement("p", { className: FileDiff_default.note, "data-diff-truncated": true }, t("diff.truncated", { count: String(MAX_RENDERED_LINES) })), split && !wrap ? /* @__PURE__ */ React.createElement(SplitColumns, { hunks, highlights }) : hunks.map((hunk, position) => {
    const highlighted = highlights[position];
    return /* @__PURE__ */ React.createElement("section", { key: position, className: FileDiff_default.hunk }, /* @__PURE__ */ React.createElement("div", { className: FileDiff_default.hunkHeader, "data-diff-hunk-header": true }, hunkHeader(hunk)), split ? splitRows(hunk).map((row, at) => /* @__PURE__ */ React.createElement("div", { key: at, className: FileDiff_default.splitLine, "data-diff-line": splitRowKind(row) }, /* @__PURE__ */ React.createElement("span", { className: `${FileDiff_default.cell} ${row.left === void 0 ? FileDiff_default.empty : FileDiff_default[row.left.kind]}` }, /* @__PURE__ */ React.createElement("span", { className: FileDiff_default.number }, row.left?.no ?? ""), /* @__PURE__ */ React.createElement(DiffText, { text: row.left?.text ?? "", spans: row.left === void 0 ? void 0 : highlighted?.old?.get(row.left.no) })), /* @__PURE__ */ React.createElement("span", { className: `${FileDiff_default.cell} ${row.right === void 0 ? FileDiff_default.empty : FileDiff_default[row.right.kind]}` }, /* @__PURE__ */ React.createElement("span", { className: FileDiff_default.number }, row.right?.no ?? ""), /* @__PURE__ */ React.createElement(DiffText, { text: row.right?.text ?? "", spans: row.right === void 0 ? void 0 : highlighted?.new?.get(row.right.no) })))) : hunkRows(hunk).map((row, at) => /* @__PURE__ */ React.createElement("div", { key: at, className: `${FileDiff_default.line} ${FileDiff_default[row.kind]}`, "data-diff-line": row.kind }, /* @__PURE__ */ React.createElement("span", { className: FileDiff_default.number }, row.old ?? ""), /* @__PURE__ */ React.createElement("span", { className: FileDiff_default.number }, row.new ?? ""), /* @__PURE__ */ React.createElement("span", { className: FileDiff_default.sign }, row.kind === "add" ? "+" : row.kind === "del" ? "-" : " "), /* @__PURE__ */ React.createElement(DiffText, { text: row.text, spans: row.kind === "add" ? highlighted?.new?.get(row.new) : highlighted?.old?.get(row.old) }))));
  }));
}

// src/client/diff-tab.tsx
var { useEffect: useEffect2, useState: useState2 } = React;
var APP_CHOICE_KEY = "dev-flow.open-in-app.choice";
function OpenInApp({ path, t, openApps, openPath }) {
  const [apps, setApps] = useState2(null);
  const [problem, setProblem] = useState2("");
  const [chosen, setChosen] = useState2(() => {
    try {
      return window.localStorage.getItem(APP_CHOICE_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [open, setOpen] = useState2(false);
  const box = React.useRef(null);
  const ready = path !== "" && openPath !== void 0;
  useEffect2(() => {
    let alive = true;
    if (path === "" || openApps === void 0) {
      setApps([]);
      return () => {
        alive = false;
      };
    }
    void (async () => {
      try {
        const result = await openApps(path);
        if (!alive) return;
        setApps(result.apps.filter((app) => typeof app.id === "string" && typeof app.name === "string"));
        setProblem(result.problem ?? "");
      } catch {
        if (alive) setApps([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [openApps, path]);
  useEffect2(() => {
    if (!open) return;
    const close = (event) => {
      if (box.current !== null && event.target instanceof Node && box.current.contains(event.target)) return;
      setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", close, true);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", close, true);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);
  const list = apps ?? [];
  const current = list.find((app) => app.id === chosen) ?? list.find((app) => app.default === true) ?? list[0];
  const remember = (id) => {
    setChosen(id);
    try {
      window.localStorage.setItem(APP_CHOICE_KEY, id);
    } catch {
    }
  };
  const launch = (app) => {
    setOpen(false);
    remember(app.id);
    if (openPath !== void 0) void openPath(path, "open", app.id);
  };
  const reveal = () => {
    setOpen(false);
    if (openPath !== void 0) void openPath(path, "reveal");
  };
  return /* @__PURE__ */ React.createElement("span", { className: "df-openin", ref: box }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "df-openin-main",
      "aria-label": t("review.openInApp"),
      title: current === void 0 ? t("review.openInApp") : t("review.openInApp") + " \xB7 " + current.name,
      disabled: !ready || current === void 0,
      onClick: () => {
        if (current !== void 0) launch(current);
      }
    },
    current?.icon === void 0 ? /* @__PURE__ */ React.createElement(IconExternal, null) : /* @__PURE__ */ React.createElement("img", { className: "df-openin-icon", src: current.icon, alt: "", draggable: false })
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "df-openin-more",
      "aria-label": t("review.openInApp"),
      "aria-expanded": open,
      disabled: !ready,
      onClick: () => setOpen((prev) => !prev)
    },
    /* @__PURE__ */ React.createElement("svg", { width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "m6 9 6 6 6-6" }))
  ), open ? /* @__PURE__ */ React.createElement("span", { className: "df-openin-menu", role: "menu" }, list.map((app) => /* @__PURE__ */ React.createElement("button", { key: app.id, type: "button", role: "menuitem", className: "df-openin-item", onClick: () => launch(app) }, app.icon === void 0 ? /* @__PURE__ */ React.createElement("span", { className: "df-openin-appicon", "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement("img", { className: "df-openin-appicon", src: app.icon, alt: "", draggable: false }), /* @__PURE__ */ React.createElement("span", { className: "df-openin-name" }, app.name), app.id === current?.id ? /* @__PURE__ */ React.createElement("span", { className: "df-openin-check", "aria-hidden": "true" }, "\u2713") : null)), list.length === 0 ? /* @__PURE__ */ React.createElement("span", { className: "df-openin-empty" }, t("review.openInAppEmpty"), problem === "" ? null : /* @__PURE__ */ React.createElement("span", { className: "df-openin-problem" }, problem)) : null, /* @__PURE__ */ React.createElement("span", { className: "df-openin-sep" }), /* @__PURE__ */ React.createElement("button", { type: "button", role: "menuitem", className: "df-openin-item", onClick: reveal }, t("review.reveal"))) : null);
}
function IconExternal() {
  return /* @__PURE__ */ React.createElement("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M15 3h6v6" }), /* @__PURE__ */ React.createElement("path", { d: "M10 14 21 3" }), /* @__PURE__ */ React.createElement("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }));
}
var views = /* @__PURE__ */ new Map();
var appliedRevisions = /* @__PURE__ */ new Map();
var DEFAULT_VIEW = { index: 0, split: true, wrap: false };
function DiffTab({
  sessionId,
  call,
  t,
  ui,
  useTabInfo,
  openFile: openFileAt,
  openApps,
  openPath
}) {
  const info = typeof useTabInfo === "function" ? useTabInfo() : void 0;
  const tab = info?.tab;
  const address = tab === void 0 ? void 0 : tab.navigation?.address ?? tab.contentId;
  const target = parseDiffAddress(address);
  const tabId = tab?.id ?? "";
  const [view, setView] = useState2(() => views.get(tabId) ?? DEFAULT_VIEW);
  const [files, setFiles] = useState2(null);
  const [failed, setFailed] = useState2("");
  const [attempt, setAttempt] = useState2(0);
  const [menuOpen, setMenuOpen] = useState2(false);
  useEffect2(() => {
    if (tabId !== "") views.set(tabId, view);
  }, [tabId, view]);
  useEffect2(() => {
    const signal = tab?.signal;
    if (signal === void 0 || tabId === "") return void 0;
    const forget = () => {
      views.delete(tabId);
      appliedRevisions.delete(tabId);
    };
    signal.addEventListener("abort", forget, { once: true });
    return () => signal.removeEventListener("abort", forget);
  }, [tab?.signal, tabId]);
  const taskId = target?.taskId;
  useEffect2(() => {
    if (sessionId === void 0 || taskId === void 0) {
      setFiles([]);
      return void 0;
    }
    const controller = new AbortController();
    setFiles(null);
    setFailed("");
    call("task-diff", { sessionId, taskId }, controller.signal).then((value) => {
      if (!controller.signal.aborted) setFiles(value?.files ?? []);
    }).catch((reason) => {
      if (!controller.signal.aborted) setFailed(reason instanceof Error ? reason.message : String(reason));
    });
    return () => controller.abort();
  }, [sessionId, call, taskId, attempt]);
  const revision = tab?.navigation?.revision ?? 0;
  const requested = navigatedIndex(tab?.navigation?.params);
  useEffect2(() => {
    if (files === null || files.length === 0 || tabId === "") return;
    if ((appliedRevisions.get(tabId) ?? -1) === revision) return;
    appliedRevisions.set(tabId, revision);
    setView((prev) => ({ ...prev, index: Math.min(requested ?? prev.index, files.length - 1) }));
  }, [files, revision, requested, tabId]);
  const labels = diffLabelsOf(t);
  const index = files === null || files.length === 0 ? 0 : Math.min(view.index, files.length - 1);
  const file = files?.[index];
  const retry = () => setAttempt((value) => value + 1);
  const [slotDir, setSlotDir] = useState2("");
  const [workspace, setWorkspace] = useState2("");
  useEffect2(() => {
    if (sessionId === void 0 || taskId === void 0 || file === void 0) {
      setSlotDir("");
      return void 0;
    }
    let alive = true;
    call("snapshot", { sessionId }).then((value) => {
      if (!alive) return;
      const task = value?.tasks?.find((row) => row.id === taskId);
      const dir = task?.slots?.[file.repo]?.path;
      setSlotDir(typeof dir === "string" ? dir : "");
      const root = value?.workspace;
      setWorkspace(typeof root === "string" ? root : "");
    }).catch(() => {
      if (alive) setSlotDir("");
    });
    return () => {
      alive = false;
    };
  }, [sessionId, taskId, file?.repo, call]);
  const openFile = () => {
    if (file === void 0 || sessionId === void 0 || openFileAt === void 0) return;
    call("snapshot", { sessionId }).then((value) => {
      const snapshot = value;
      const task = taskId === void 0 ? void 0 : snapshot?.tasks?.find((row) => row.id === taskId);
      const slot = task?.slots?.[file.repo]?.path;
      const base = typeof slot === "string" && slot !== "" ? slot : typeof snapshot?.workspace === "string" ? snapshot.workspace : "";
      if (base === "") {
        console.info("[dev-flow] \u6253\u4E0D\u5F00\u6587\u4EF6\uFF1A\u7F3A\u5C11\u5DE5\u4F5C\u533A\u8DEF\u5F84", file.repo, file.path);
        return;
      }
      const absolute = `${base.replace(/\/+$/u, "")}/${file.path}`;
      const root = typeof snapshot?.workspace === "string" ? snapshot.workspace.replace(/\/+$/u, "") : "";
      const relative = root !== "" && absolute.startsWith(`${root}/`) ? absolute.slice(root.length + 1) : void 0;
      const result = openFileAt(absolute, relative);
      if (result.ok) return;
      console.info("[dev-flow] \u4FA7\u8FB9\u680F\u6253\u4E0D\u5F00\uFF0C\u6539\u7528\u9ED8\u8BA4\u5E94\u7528", absolute, result.reason);
      const fail = (extra) => notify(`${t("review.openFileFailed")}
${result.reason || extra}`);
      if (openPath === void 0) {
        fail("\u6CA1\u6709\u53EF\u7528\u7684\u9ED8\u8BA4\u5E94\u7528");
        return;
      }
      void openPath(absolute, "open").then((ok) => {
        if (ok) return;
        fail("\u9ED8\u8BA4\u5E94\u7528\u4E5F\u6CA1\u80FD\u6253\u5F00");
      }).catch((error) => {
        console.info("[dev-flow] \u9ED8\u8BA4\u5E94\u7528\u6253\u5F00\u5931\u8D25", absolute, error);
        fail(error instanceof Error ? error.message : String(error));
      });
    }).catch((error) => console.info("[dev-flow] \u6253\u4E0D\u5F00\u6587\u4EF6\uFF1A\u8BFB\u53D6\u5FEB\u7167\u5931\u8D25", error));
  };
  const pathOf = (entry) => `${entry.repo}/${entry.path}`;
  const counts = (entry) => entry.binary ? /* @__PURE__ */ React.createElement("span", { className: "df-review-label" }, t("diff.binary")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: "df-diff-add" }, `+${entry.added}`), /* @__PURE__ */ React.createElement("span", { className: "df-diff-del" }, `-${entry.deleted}`));
  const Menu = ui.Menu;
  const PathLabel = ui.PathLabel;
  const Chevron2 = ui.IconChevronDownOutlineRegular;
  const selector = Menu === void 0 ? /* @__PURE__ */ React.createElement(
    "select",
    {
      className: "df-review-file df-review-native-select",
      "aria-label": t("review.selectFile"),
      value: String(index),
      onChange: (event) => setView((prev) => ({ ...prev, index: Number(event.target.value) }))
    },
    (files ?? []).map((entry, at) => /* @__PURE__ */ React.createElement("option", { key: `${at}-${entry.repo}:${entry.path}`, value: String(at) }, pathOf(entry)))
  ) : /* @__PURE__ */ React.createElement(
    Menu,
    {
      className: "df-review-selector",
      open: menuOpen,
      autoFocus: true,
      portal: true,
      align: "start",
      dense: true,
      onClose: () => setMenuOpen(false),
      anchor: /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          className: "df-review-select",
          "aria-haspopup": "menu",
          "aria-expanded": menuOpen,
          "aria-label": t("review.selectFile"),
          title: file === void 0 ? "" : pathOf(file),
          onClick: () => setMenuOpen((value) => !value)
        },
        PathLabel === void 0 ? /* @__PURE__ */ React.createElement("span", { className: "df-review-file" }, file === void 0 ? "" : pathOf(file)) : /* @__PURE__ */ React.createElement(PathLabel, { path: file === void 0 ? "" : pathOf(file) }),
        Chevron2 === void 0 ? null : /* @__PURE__ */ React.createElement(Chevron2, { size: 12 })
      ),
      items: (files ?? []).map((entry, at) => ({
        id: String(at),
        label: /* @__PURE__ */ React.createElement("span", { className: "df-menu-item" }, /* @__PURE__ */ React.createElement("span", { className: "df-menu-path" }, pathOf(entry)), /* @__PURE__ */ React.createElement("span", { className: "df-menu-counts" }, counts(entry)))
      })),
      selectedId: String(index),
      onSelect: (id) => {
        setView((prev) => ({ ...prev, index: Number(id) }));
        setMenuOpen(false);
      }
    }
  );
  return /* @__PURE__ */ React.createElement("div", { className: "df-review" }, /* @__PURE__ */ React.createElement(Toaster, null), /* @__PURE__ */ React.createElement("div", { className: "df-review-head" }, files === null || files.length === 0 ? /* @__PURE__ */ React.createElement("span", { className: "df-review-file" }, target?.title ?? "") : selector, file === void 0 ? null : /* @__PURE__ */ React.createElement("span", { className: "df-review-counts" }, counts(file)), /* @__PURE__ */ React.createElement("span", { className: "df-review-tools" }, /* @__PURE__ */ React.createElement(Tooltip, { ui, label: t(view.split ? "review.unified" : "review.split") }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "df-review-tool",
      "aria-pressed": view.split,
      "aria-label": t("review.splitAria"),
      onClick: () => setView((prev) => ({ ...prev, split: !prev.split }))
    },
    ui.IconCompareSplitOutlineRegular === void 0 ? /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "\u25A5") : /* @__PURE__ */ React.createElement(ui.IconCompareSplitOutlineRegular, { className: "df-review-compare-icon" })
  )), /* @__PURE__ */ React.createElement(Tooltip, { ui, label: t(view.wrap ? "review.nowrap" : "review.wrap") }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "df-review-tool",
      "aria-pressed": view.wrap,
      "aria-label": t("review.wrapAria"),
      onClick: () => setView((prev) => ({ ...prev, wrap: !prev.wrap }))
    },
    view.wrap ? ui.IconNowrapFillRegular === void 0 ? /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "\u21B5") : /* @__PURE__ */ React.createElement(ui.IconNowrapFillRegular, null) : ui.IconWrapFillRegular === void 0 ? /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "\u21A9") : /* @__PURE__ */ React.createElement(ui.IconWrapFillRegular, null)
  )), /* @__PURE__ */ React.createElement(Tooltip, { ui, label: t("review.openFile") }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "df-review-tool", "aria-label": t("review.openFile"), onClick: openFile }, ui.IconInspectOutlineRegular === void 0 ? /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "\u2315") : /* @__PURE__ */ React.createElement(ui.IconInspectOutlineRegular, null))), /* @__PURE__ */ React.createElement(
    OpenInApp,
    {
      path: file === void 0 || slotDir === "" ? "" : slotDir + "/" + file.path,
      t,
      openApps,
      openPath
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "df-review-body" }, failed !== "" ? /* @__PURE__ */ React.createElement("div", { className: "df-empty" }, /* @__PURE__ */ React.createElement("p", null, failed), /* @__PURE__ */ React.createElement(ActionButton, { ui, onClick: retry }, t("presented.retry"))) : files === null ? /* @__PURE__ */ React.createElement(FileDiff, { state: "loading", split: view.split, wrap: view.wrap, retry, t: labels }) : files.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "df-empty" }, /* @__PURE__ */ React.createElement("p", null, t("review.empty"))) : file === void 0 ? /* @__PURE__ */ React.createElement(FileDiff, { state: "missing", split: view.split, wrap: view.wrap, retry, t: labels }) : /* @__PURE__ */ React.createElement(FileDiff, { state: diffStateOf(file), split: view.split, wrap: view.wrap, retry, t: labels })));
}
function Tooltip({ ui, label, children }) {
  if (ui.Tooltip === void 0) return /* @__PURE__ */ React.createElement(React.Fragment, null, children);
  const Tip2 = ui.Tooltip;
  return /* @__PURE__ */ React.createElement(Tip2, { label, side: "bottom", delayMs: 500 }, children);
}

// src/client/locale.ts
var NAMESPACE = "devFlow";
var zh = {
  "tab.title": "dev-flow",
  "tab.diff": "diff",
  "tab.description": "\u67E5\u770B\u591A\u4ED3\u5E93\u5F00\u53D1\u4EFB\u52A1\u3001\u69FD\u4F4D\u548C\u4EE3\u7406",
  "switch.label": "\u5DE5\u4F5C\u6D41",
  "page.overview": "\u6982\u89C8",
  "page.tasks": "\u4EFB\u52A1",
  "page.slots": "\u69FD\u4F4D",
  "page.agents": "\u4EE3\u7406",
  "page.bases": "\u57FA\u7EBF",
  "filter.all": "\u5168\u90E8",
  "filter.pending": "\u5F85\u9A8C\u6536",
  "filter.dev": "\u5F00\u53D1\u4E2D",
  "filter.earlier": "\u66F4\u65E9",
  "action.accept": "\u53D1\u8D77\u9A8C\u6536",
  "accept.passed": "\u5DF2\u901A\u8FC7",
  "action.working": "\u6B63\u5728\u53D1\u8D77",
  "toast.started": "\u5DF2\u53D1\u8D77\u9A8C\u6536",
  "action.pass": "\u901A\u8FC7",
  "action.passAll": "\u5168\u90E8\u901A\u8FC7",
  "action.failAll": "\u5168\u90E8\u4E0D\u901A\u8FC7",
  "action.deleteBatch": "\u5220\u9664\u9A8C\u6536\u4EFB\u52A1",
  "action.merge": "\u5408\u5165",
  "action.delete": "\u5220\u9664",
  "action.batchDelete": "\u6279\u91CF\u5220\u9664",
  "action.selectAll": "\u5168\u9009",
  "action.search": "\u641C\u7D22",
  "action.clear": "\u6E05\u9664",
  "search.placeholder": "\u641C\u7D22\u6807\u9898\u6216\u5206\u652F",
  "search.empty": "\u6CA1\u6709\u5339\u914D\u7684\u4EFB\u52A1",
  "note.selected": "\u5DF2\u9009",
  "note.notDeletable": "\u4EFB\u52A1\u8FD8\u5728\u88AB\u4F9D\u8D56\u6216\u88AB\u5360\u7528\uFF0C\u4E0D\u80FD\u5220\u9664",
  "note.notSelectable": "\u53EA\u6709\u5F85\u9A8C\u6536\u4E14\u672A\u8FDB\u6279\u6B21\u7684\u4EFB\u52A1\u80FD\u53D1\u8D77\u9A8C\u6536",
  "action.deleting": "\u6B63\u5728\u5220\u9664",
  "action.pause": "\u6682\u505C",
  "action.resume": "\u7EE7\u7EED",
  "action.stop": "\u505C\u6B62",
  "hint.pause": "\u6682\u505C\u4F1A\u4E2D\u65AD\u5F00\u53D1\u5B50\u4EE3\u7406\uFF0C\u4F46\u4FDD\u7559\u5DE5\u4F5C\u6811\u548C\u69FD\u4F4D",
  "hint.resume": "\u7EE7\u7EED\u540E\u7531\u4E3B\u4F1A\u8BDD\u91CD\u65B0\u6D3E\u53D1\u5B50\u4EE3\u7406",
  "hint.stop": "\u505C\u6B62\u4F1A\u4E2D\u65AD\u5B50\u4EE3\u7406\u3001\u91CA\u653E\u69FD\u4F4D\u5E76\u7ED3\u675F\u4EFB\u52A1\uFF1B\u4EFB\u52A1\u5206\u652F\u4FDD\u7559",
  "toast.pause": "\u5DF2\u6682\u505C\u5F00\u53D1\u4EFB\u52A1",
  "toast.resume": "\u5DF2\u7EE7\u7EED\u5F00\u53D1\u4EFB\u52A1",
  "toast.stop": "\u5DF2\u505C\u6B62\u5F00\u53D1\u4EFB\u52A1",
  "hint.deleteSingle": "\u5220\u9664\u4EFB\u52A1\u5E76\u5220\u9664\u4EFB\u52A1\u5206\u652F\uFF0C\u65E0\u6CD5\u6062\u590D",
  "hint.deleteTasks": "\u5220\u9664 {count} \u4E2A\u4EFB\u52A1\uFF0C\u540C\u65F6\u5220\u9664\u5BF9\u5E94\u4EFB\u52A1\u5206\u652F\uFF0C\u65E0\u6CD5\u6062\u590D",
  "hint.deleteBlocked": "\u52FE\u9009\u91CC\u6709\u4E0D\u53EF\u5220\u9664\u7684\u4EFB\u52A1\uFF1A\u53EA\u6709\u5DF2\u7ED3\u675F\u4E14\u6CA1\u6709\u88AB\u5176\u5B83\u4EFB\u52A1\u4F9D\u8D56\u7684\u4EFB\u52A1\u53EF\u4EE5\u5220\u9664",
  "hint.notSelectable": "\u8BE5\u4EFB\u52A1\u5F53\u524D\u4E0D\u80FD\u9009",
  "toast.deletedTasks": "\u5DF2\u5220\u9664 {count} \u4E2A\u4EFB\u52A1",
  "toast.deleteWarnings": "\u5DF2\u5220\u9664 {count} \u4E2A\u4EFB\u52A1\uFF0C\u4F46\u8FD9\u4E9B\u5206\u652F\u6CA1\u5220\u6389\uFF1A{warnings}",
  "action.detail": "\u8BE6\u60C5",
  "diff.copy": "\u590D\u5236",
  "diff.copied": "\u5DF2\u590D\u5236",
  "diff.collapse": "\u6536\u8D77",
  "diff.loading": "\u52A0\u8F7D\u4E2D",
  "diff.missing": "\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728",
  "diff.error": "\u8BFB\u53D6\u5931\u8D25",
  "diff.binary": "\u4E8C\u8FDB\u5236\u6587\u4EF6",
  "diff.oversized": "\u6587\u4EF6\u8FC7\u5927",
  "diff.created": "\u65B0\u6587\u4EF6",
  "diff.deleted": "\u5DF2\u5220\u9664",
  "diff.unchanged": "\u5185\u5BB9\u6CA1\u6709\u53D8\u5316",
  "diff.coarse": "\u5927\u7EB2\u6A21\u5F0F",
  "diff.truncated": "\u53EA\u663E\u793A\u524D {count} \u884C",
  "review.selectFile": "\u9009\u62E9\u8981\u67E5\u770B\u7684\u6587\u4EF6",
  "review.split": "\u5207\u6362\u4E3A\u5DE6\u53F3\u5BF9\u6BD4",
  "review.unified": "\u5207\u6362\u4E3A\u5355\u680F\u5BF9\u6BD4",
  "review.splitAria": "\u5DE6\u53F3\u5BF9\u6BD4",
  "review.wrap": "\u5F00\u542F\u81EA\u52A8\u6362\u884C",
  "review.nowrap": "\u5173\u95ED\u81EA\u52A8\u6362\u884C",
  "review.wrapAria": "\u81EA\u52A8\u6362\u884C",
  "review.openFile": "\u5728\u4FA7\u8FB9\u680F\u6253\u5F00\u6574\u4E2A\u6587\u4EF6",
  "review.openFileFailed": "\u8FD9\u4E2A\u6587\u4EF6\u6253\u4E0D\u5F00\uFF1A\u4FA7\u8FB9\u680F\u4E0D\u63A5\u53D7\u8BE5\u8DEF\u5F84\uFF0C\u9ED8\u8BA4\u5E94\u7528\u4E5F\u6CA1\u80FD\u6253\u5F00",
  "review.openInAppEmpty": "\u6CA1\u6709\u53EF\u7528\u7684\u5E94\u7528",
  "review.reveal": "\u663E\u793A\u6587\u4EF6\u4F4D\u7F6E",
  "review.openInApp": "\u5728\u9ED8\u8BA4\u5E94\u7528\u6253\u5F00",
  "review.empty": "\u8FD9\u6B21\u6539\u52A8\u6CA1\u6709\u6587\u4EF6",
  "action.fail": "\u4E0D\u901A\u8FC7",
  "status.review": "\u5F85\u786E\u8BA4",
  "action.refresh": "\u5237\u65B0",
  "action.save": "\u4FDD\u5B58",
  "action.saving": "\u4FDD\u5B58\u4E2D",
  "action.cancel": "\u53D6\u6D88",
  "action.edit": "\u7F16\u8F91",
  "action.newBase": "\u65B0\u5EFA\u57FA\u7EBF\u7EC4",
  "action.init": "\u521D\u59CB\u5316",
  "empty.init": "\u5C1A\u672A\u521D\u59CB\u5316\u3002\u521D\u59CB\u5316\u540E\u624D\u4F1A\u626B\u63CF\u4ED3\u5E93\u3002",
  "empty.root": "\u8BF7\u5728\u5DE5\u4F5C\u533A\u6839\u6253\u5F00\u4F1A\u8BDD",
  "settings.summary": "\u5F00\u53D1\u4E0E\u9A8C\u6536\u7684\u6A21\u578B\u3001\u63A8\u7406\u7B49\u7EA7\u3001\u76EE\u5F55\u548C\u5206\u652F",
  "metric.agents": "\u5B50\u4EE3\u7406",
  "metric.baseSlots": "\u57FA\u7EBF\u69FD\u4F4D",
  "metric.baseGroups": "\u57FA\u7EBF\u7EC4",
  "metric.devTasks": "\u5F00\u53D1\u4EFB\u52A1",
  "metric.active": "\u6D3B\u8DC3",
  "metric.limit": "\u4E0A\u9650",
  "metric.total": "\u603B\u6570",
  "overview.metrics": "\u6307\u6807\u603B\u89C8",
  "overview.clearProject": "\u91CD\u7F6E\u9879\u76EE\u7B5B\u9009",
  "overview.noTasks": "\u6CA1\u6709\u672A\u5B8C\u6210\u7684\u4EFB\u52A1",
  "overview.allShown": "\u5DF2\u663E\u793A\u5168\u90E8\u672A\u5B8C\u6210\u4EFB\u52A1",
  "filter.allProjects": "\u5168\u90E8\u9879\u76EE",
  "project.idle": "\u6B63\u5E38",
  "project.dirty": "\u57FA\u7EBF\u4E0D\u5E72\u51C0",
  "project.active": "\u5F00\u53D1\u6D3B\u8DC3\u4E2D",
  "project.pending": "\u4EFB\u52A1\u5F85\u9A8C\u6536",
  "section.emptyProjects": "\u6CA1\u6709\u9879\u76EE",
  "section.open": "\u6D3B\u8DC3\u4EFB\u52A1",
  "nav.projects": "\u9879\u76EE",
  "metric.dirtyBases": "\u57FA\u7EBF\u6539\u52A8",
  "section.scheduleTasks": "\u8C03\u5EA6\u4EFB\u52A1",
  "section.emptySchedule": "\u6CA1\u6709\u8C03\u5EA6\u4EFB\u52A1",
  "fact.concurrency": "\u5E76\u53D1",
  "action.wrap": "\u6362\u884C\u663E\u793A",
  "action.unwrap": "\u4E0D\u6362\u884C",
  "action.copy": "\u590D\u5236",
  "action.copied": "\u5DF2\u590D\u5236",
  "action.collapse": "\u6536\u8D77",
  "action.collapseDiff": "\u6536\u8D77\u5DEE\u5F02",
  "action.expandDiff": "\u5C55\u5F00\u5176\u4F59 {count} \u884C\u5DEE\u5F02",
  "action.expandRest": "\u2026 \u5176\u4F59 {count} \u884C",
  "fact.binaryFile": "\u4E8C\u8FDB\u5236\u6587\u4EF6\uFF0C\u65E0\u6CD5\u9884\u89C8",
  "fact.changeFiles": "\u6539\u52A8\u6587\u4EF6",
  "action.expand": "\u5C55\u5F00",
  "section.devTasks": "\u5F00\u53D1\u4EFB\u52A1",
  "section.acceptTasks": "\u9A8C\u6536\u4EFB\u52A1",
  "section.emptyDev": "\u6CA1\u6709\u5F00\u53D1\u4EFB\u52A1",
  "section.emptyAccept": "\u6CA1\u6709\u9A8C\u6536\u4EFB\u52A1",
  "section.emptyDetail": "\u70B9\u51FB\u4EFB\u4E00\u8C03\u5EA6 / \u5F00\u53D1 / \u9A8C\u6536\u4EFB\u52A1\u67E5\u770B\u8BE6\u60C5",
  "section.emptyBatchTasks": "\u672C\u6279\u6B21\u6CA1\u6709\u5173\u8054\u7684\u5F00\u53D1\u4EFB\u52A1",
  "fact.slot": "\u69FD\u4F4D",
  "fact.branch": "\u5206\u652F",
  "fact.base": "\u57FA\u7EBF",
  "fact.batch": "\u9A8C\u6536\u6279\u6B21",
  "fact.taskCount": "\u4EFB\u52A1\u6570",
  "fact.depends": "\u4F9D\u8D56",
  "fact.merged": "\u5DF2\u5E76\u5165",
  "fact.state": "\u72B6\u6001",
  "fact.notMerged": "\u672A\u5E76\u5165",
  "fact.warning": "\u8B66\u544A",
  "fact.usage": "\u7528\u91CF",
  "fact.model": "\u6A21\u578B",
  "fact.duration": "\u8017\u65F6",
  "effort.low": "\u4F4E",
  "effort.medium": "\u4E2D",
  "effort.high": "\u9AD8",
  "fact.createdAt": "\u521B\u5EFA\u4E8E",
  "time.now": "\u521A\u521A",
  "time.minutes": "{count}\u5206\u949F",
  "time.hours": "{count}\u5C0F\u65F6",
  "time.days": "{count}\u5929",
  "time.months": "{count}\u4E2A\u6708\u524D",
  "time.years": "{count}\u5E74\u524D",
  "fact.paused": "\u6682\u505C\u4E8E",
  "fact.stopped": "\u505C\u6B62\u4E8E",
  "usage.total": "\u5171",
  "usage.input": "\u8F93\u5165",
  "usage.output": "\u8F93\u51FA",
  "usage.cache": "\u7F13\u5B58",
  "section.projects": "\u9879\u76EE\u6982\u89C8",
  "overview.tasks": "\u4EFB\u52A1\u6982\u89C8",
  "section.bases": "\u57FA\u7EBF",
  "empty.bases": "\u8FD8\u6CA1\u6709\u57FA\u7EBF",
  "empty.basesHint": "\u7528\u4EFB\u52A1\u6216\u8C03\u5EA6\u6307\u5B9A\u57FA\u7EBF\u5206\u652F\u540E\uFF0C\u4F1A\u81EA\u52A8\u5EFA\u7ACB\u57FA\u7EBF\u69FD\u4F4D",
  "base.current": "\u5F53\u524D",
  "base.default": "\u9ED8\u8BA4",
  "base.root": "\u6839\u76EE\u5F55\u68C0\u51FA",
  "base.slot": "\u57FA\u7EBF\u69FD\u4F4D",
  "base.busy": "\u5176\u5B83\u68C0\u51FA\u5360\u7528",
  "base.missing": "\u69FD\u4F4D\u7F3A\u5931",
  "base.none": "\u672A\u5EFA\u7ACB\u69FD\u4F4D",
  "base.tasks": "{count} \u4E2A\u4EFB\u52A1",
  "base.label": "\u540D\u79F0",
  "base.labelPlaceholder": "\u7559\u7A7A\u65F6\u7528\u7B2C\u4E00\u6761\u5206\u652F\u540D",
  "base.branch": "\u5206\u652F",
  "base.noBranches": "\u6CA1\u6709\u53EF\u9009\u5206\u652F",
  "base.branchesStale": "\u5BBF\u4E3B\u6CA1\u6709\u8FD4\u56DE\u5206\u652F\u5217\u8868\uFF0C\u73B0\u5728\u53EA\u80FD\u9009\u5F53\u524D\u5206\u652F\uFF1B\u8BF7\u91CD\u542F DSH \u540E\u518D\u8BD5\u3002",
  "base.needMember": "\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u9879\u76EE",
  "base.needBranch": "\u8BF7\u4E3A\u9009\u4E2D\u7684\u9879\u76EE\u9009\u62E9\u5206\u652F",
  "base.saved": "\u5DF2\u4FDD\u5B58\u57FA\u7EBF\u7EC4",
  "base.editor.create": "\u65B0\u5EFA\u57FA\u7EBF\u7EC4",
  "base.editor.edit": "\u7F16\u8F91\u57FA\u7EBF\u7EC4 #{number}",
  "base.count": "{count} \u6761\u57FA\u7EBF",
  "base.projects": "{count} \u4E2A\u9879\u76EE",
  "base.noRepo": "\u8FD8\u6CA1\u6709\u5206\u914D\u4ED3\u5E93",
  "base.clean": "\u5E72\u51C0",
  "base.dirty": "\u4E0D\u5E72\u51C0",
  "section.active": "\u6D3B\u8DC3\u4E2D",
  "section.none": "\u6CA1\u6709\u8FDB\u884C\u4E2D\u7684\u4EE3\u7406",
  "agent.lead": "\u4E3B\u4F1A\u8BDD",
  "agent.leadDetail": "\u4E0D\u5F00\u53D1",
  "agent.dispatch": "\u8C03\u5EA6",
  "agent.running": "\u5904\u7406\u4E2D",
  "agent.idle": "\u7A7A\u95F2",
  "agent.last": "\u4E0A\u4E00\u4EFB\u52A1",
  "slot.dev": "\u5F00\u53D1",
  "slot.accept": "\u9A8C\u6536",
  "slot.free": "\u7A7A\u95F2",
  "slot.busy": "\u5360\u7528",
  "slot.missing": "\u672A\u5EFA\u7ACB",
  "slot.reusable": "\u53EF\u590D\u7528",
  "slot.noDev": "\u8FD8\u6CA1\u6709\u5F00\u53D1\u69FD\u4F4D",
  "slot.noAccept": "\u4E0D\u8BA1\u5165\u9A8C\u6536\u5206\u6BCD",
  "status.developing": "\u5F00\u53D1\u4E2D",
  "status.awaiting-agent": "\u5F85\u6D3E\u53D1",
  "status.scheduling": "\u8C03\u5EA6\u4E2D",
  "status.dispatched": "\u5DF2\u8C03\u5EA6",
  "status.failed": "\u5931\u8D25",
  "status.paused": "\u5DF2\u6682\u505C",
  "status.stopped": "\u5DF2\u505C\u6B62",
  "status.waiting": "\u7B49\u5F85",
  "status.pending-acceptance": "\u5F85\u9A8C\u6536",
  "status.accepted": "\u5DF2\u5B8C\u6210",
  "status.merged": "\u5DF2\u5B8C\u6210",
  "status.pending-merge": "\u5F85\u5408\u5165",
  "status.abandoned": "\u653E\u5F03",
  "status.accepting": "\u9A8C\u6536\u4E2D",
  "status.idle": "\u7A7A\u95F2",
  "status.rejected": "\u4E0D\u901A\u8FC7",
  "hint.order": "\u6309\u52FE\u9009\u987A\u5E8F\u5E76\u5165",
  "hint.pick": "\u5148\u52FE\u9009\u5F85\u9A8C\u6536\u4EFB\u52A1",
  "hint.baseMismatch": "\u6240\u9009\u4EFB\u52A1\u7684\u57FA\u7EBF\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u5206\u5F00\u9A8C\u6536",
  "slots.empty": "\u8FD8\u6CA1\u6709\u4ED3\u5E93",
  "slots.emptyRepo": "\u8FD9\u4E2A\u4ED3\u5E93\u8FD8\u6CA1\u6709\u69FD\u4F4D",
  "slots.accept": "\u9A8C\u6536",
  "slots.acceptFree": "\u9A8C\u6536\u7A7A\u95F2",
  "bases.empty": "\u8FD8\u6CA1\u6709\u57FA\u7EBF",
  "bases.emptyGroup": "\u8FD9\u4E00\u7EC4\u8FD8\u6CA1\u6709\u6210\u5458",
  "bases.repos": "\u4E2A\u9879\u76EE",
  "bases.root": "\u6839\u76EE\u5F55\u68C0\u51FA",
  "bases.slot": "\u57FA\u7EBF\u69FD\u4F4D",
  "bases.busy": "\u88AB\u5360\u7528",
  "bases.missing": "\u69FD\u4F4D\u7F3A\u5931",
  "bases.none": "\u672A\u5EFA\u7ACB",
  "agents.main": "\u4E3B\u4F1A\u8BDD",
  "agents.sub": "\u5B50\u4EE3\u7406",
  "agents.mainHint": "\u53EA\u505A\u8C03\u5EA6",
  "agents.notCounted": "\u4E0D\u8BA1\u5165",
  "agents.running": "\u8FD0\u884C\u4E2D",
  "agents.empty": "\u6CA1\u6709\u5B50\u4EE3\u7406",
  "status.running": "\u8FD0\u884C\u4E2D",
  "status.none": "\u672A\u5EFA\u7ACB"
};
var en = {
  "tab.title": "dev-flow",
  "tab.diff": "diff",
  "tab.description": "Tasks, slots, and agents for a multi-repo workspace",
  "switch.label": "Workflow",
  "page.overview": "Overview",
  "slots.empty": "No repositories yet",
  "slots.emptyRepo": "No slots in this repository",
  "slots.accept": "Accept",
  "slots.acceptFree": "Accept free",
  "bases.empty": "No baselines yet",
  "bases.emptyGroup": "No members in this group",
  "bases.repos": "repos",
  "bases.root": "Root checkout",
  "bases.slot": "Base slot",
  "bases.busy": "In use",
  "bases.missing": "Slot missing",
  "bases.none": "Not created",
  "agents.main": "Main session",
  "agents.sub": "Subagents",
  "agents.mainHint": "Schedules only",
  "agents.notCounted": "Not counted",
  "agents.running": "Running",
  "agents.empty": "No subagents",
  "status.running": "Running",
  "status.none": "Not created",
  "page.tasks": "Tasks",
  "page.slots": "Slots",
  "page.agents": "Agents",
  "page.bases": "Baselines",
  "filter.all": "All",
  "filter.pending": "Pending",
  "filter.dev": "Developing",
  "filter.earlier": "Earlier",
  "action.accept": "Start acceptance",
  "accept.passed": "passed",
  "action.working": "Starting",
  "toast.started": "Acceptance started",
  "action.pass": "Pass",
  "action.passAll": "Pass all",
  "action.failAll": "Fail all",
  "action.deleteBatch": "Delete review",
  "action.merge": "Merge",
  "action.delete": "Delete",
  "action.batchDelete": "Delete selected",
  "action.selectAll": "Select all",
  "action.search": "Search",
  "action.clear": "Clear",
  "search.placeholder": "Search title or branch",
  "search.empty": "No matching tasks",
  "note.selected": "Selected",
  "note.notDeletable": "Task is still depended on or occupied, cannot delete",
  "note.notSelectable": "Only pending-acceptance tasks not yet in a batch can start acceptance",
  "action.deleting": "Deleting",
  "action.pause": "Pause",
  "action.resume": "Resume",
  "action.stop": "Stop",
  "hint.pause": "Pausing interrupts the dev subagent but keeps the worktree and slot",
  "hint.resume": "Resuming lets the lead dispatch a subagent again",
  "hint.stop": "Stopping interrupts the subagent, releases the slot, and ends the task; the task branch is kept",
  "toast.pause": "Dev task paused",
  "toast.resume": "Dev task resumed",
  "toast.stop": "Dev task stopped",
  "hint.deleteSingle": "Delete the task and its task branch; this cannot be undone",
  "hint.deleteTasks": "Delete {count} tasks and their task branches; this cannot be undone",
  "hint.deleteBlocked": "Selection contains tasks that cannot be deleted; only finished tasks without other dependents can be deleted",
  "hint.notSelectable": "This task cannot be selected now",
  "toast.deletedTasks": "Deleted {count} tasks",
  "toast.deleteWarnings": "Deleted {count} tasks, but these branches were not removed: {warnings}",
  "action.detail": "Details",
  "diff.copy": "Copy",
  "diff.copied": "Copied",
  "diff.collapse": "Collapse",
  "diff.loading": "Loading",
  "diff.missing": "File no longer exists",
  "diff.error": "Failed to load",
  "diff.binary": "Binary file",
  "diff.oversized": "File too large",
  "diff.created": "New file",
  "diff.deleted": "Deleted",
  "diff.unchanged": "No content changes",
  "diff.coarse": "Outline mode",
  "diff.truncated": "Showing the first {count} lines",
  "review.selectFile": "Choose the file to review",
  "review.split": "Switch to split view",
  "review.unified": "Switch to unified view",
  "review.splitAria": "Split view",
  "review.wrap": "Enable line wrap",
  "review.nowrap": "Disable line wrap",
  "review.wrapAria": "Line wrap",
  "review.openFile": "Open the whole file in the sidebar",
  "review.openFileFailed": "Cannot open this file: the sidebar rejects the path and the default app failed too",
  "review.openInAppEmpty": "No app available",
  "review.reveal": "Show in folder",
  "review.openInApp": "Open in default app",
  "review.empty": "Nothing changed in this task",
  "action.fail": "Fail",
  "status.review": "Waiting for review",
  "action.refresh": "Refresh",
  "action.save": "Save",
  "action.saving": "Saving",
  "action.cancel": "Cancel",
  "action.edit": "Edit",
  "action.newBase": "New baseline group",
  "action.init": "Initialize",
  "empty.init": "Not initialized. Repositories are scanned after initialization.",
  "empty.root": "Open the session at the workspace root",
  "settings.summary": "Models, reasoning effort, directories, and branch names",
  "metric.agents": "Agents",
  "metric.baseSlots": "Base slots",
  "metric.baseGroups": "Base groups",
  "metric.devTasks": "Dev tasks",
  "metric.active": "Active",
  "metric.limit": "Limit",
  "metric.total": "Total",
  "overview.metrics": "Metrics overview",
  "overview.noTasks": "No unfinished tasks",
  "overview.allShown": "All unfinished tasks shown",
  "filter.allProjects": "All projects",
  "project.idle": "All clear",
  "project.dirty": "Dirty baselines",
  "project.active": "Development active",
  "project.pending": "Awaiting acceptance",
  "section.emptyProjects": "No projects",
  "section.open": "Active",
  "nav.projects": "Projects",
  "metric.dirtyBases": "Changed bases",
  "section.scheduleTasks": "Scheduling",
  "section.emptySchedule": "No scheduling tasks",
  "section.emptyDetail": "Pick a scheduled, dev or acceptance row to see details",
  "section.emptyBatchTasks": "No dev tasks in this batch",
  "fact.concurrency": "concurrency",
  "action.wrap": "Wrap",
  "action.unwrap": "No wrap",
  "action.copy": "Copy",
  "action.copied": "Copied",
  "action.collapse": "Collapse",
  "action.collapseDiff": "Collapse diff",
  "action.expandDiff": "Show remaining {count} lines",
  "action.expandRest": "\u2026 {count} more lines",
  "fact.binaryFile": "Binary file, no preview",
  "fact.changeFiles": "Changed files",
  "section.devTasks": "Development",
  "section.acceptTasks": "Acceptance",
  "section.emptyDev": "No development tasks",
  "section.emptyAccept": "No acceptance tasks",
  "fact.slot": "Slot",
  "fact.branch": "Branch",
  "fact.base": "Baseline",
  "fact.batch": "Acceptance batch",
  "fact.taskCount": "Tasks",
  "fact.depends": "Depends on",
  "fact.merged": "Merged",
  "fact.state": "State",
  "fact.notMerged": "Not merged",
  "fact.warning": "Warning",
  "fact.usage": "Usage",
  "fact.model": "Model",
  "fact.duration": "Time spent",
  "effort.low": "Low",
  "effort.medium": "Medium",
  "effort.high": "High",
  "fact.createdAt": "Created",
  "time.now": "just now",
  "time.minutes": "{count} min",
  "time.hours": "{count} h",
  "time.days": "{count} d",
  "time.months": "{count} mo",
  "time.years": "{count} y",
  "fact.paused": "Paused at",
  "fact.stopped": "Stopped at",
  "usage.total": "total",
  "usage.input": "in",
  "usage.output": "out",
  "usage.cache": "cache",
  "section.projects": "Project overview",
  "overview.tasks": "Task overview",
  "section.bases": "Baselines",
  "empty.bases": "No baselines yet",
  "empty.basesHint": "Name a baseline branch when creating a task or schedule; its base slot is created automatically",
  "base.current": "Current",
  "base.default": "Default",
  "base.root": "Root checkout",
  "base.slot": "Base slot",
  "base.busy": "Checked out elsewhere",
  "base.missing": "Slot missing",
  "base.none": "No slot yet",
  "base.tasks": "{count} tasks",
  "base.label": "Label",
  "base.labelPlaceholder": "Defaults to the first branch name",
  "base.branch": "Branch",
  "base.noBranches": "No branch available",
  "base.branchesStale": "The host returned no branch list, so only the current branch is available. Restart DSH and try again.",
  "base.needMember": "Select at least one project",
  "base.needBranch": "Choose a branch for every selected project",
  "base.saved": "Baseline group saved",
  "base.editor.create": "New baseline group",
  "base.editor.edit": "Edit baseline group #{number}",
  "base.count": "{count} baselines",
  "base.projects": "{count} projects",
  "base.noRepo": "No repository yet",
  "base.clean": "Clean",
  "base.dirty": "Dirty",
  "section.active": "Active",
  "section.none": "No agent is running",
  "agent.lead": "Lead",
  "agent.leadDetail": "Does not implement",
  "agent.dispatch": "Scheduling",
  "agent.running": "Running",
  "agent.idle": "Idle",
  "agent.last": "Previous",
  "slot.dev": "Dev",
  "slot.accept": "Accept",
  "slot.free": "Free",
  "slot.busy": "Busy",
  "slot.missing": "None",
  "slot.reusable": "Reusable",
  "slot.noDev": "No dev slot yet",
  "slot.noAccept": "Not in the acceptance total",
  "status.developing": "Developing",
  "status.awaiting-agent": "Not started",
  "status.scheduling": "Scheduling",
  "status.dispatched": "Dispatched",
  "status.failed": "Failed",
  "status.paused": "Paused",
  "status.stopped": "Stopped",
  "status.waiting": "Waiting",
  "status.pending-acceptance": "Pending",
  "status.accepted": "Done",
  "status.merged": "Done",
  "status.pending-merge": "Awaiting merge",
  "status.abandoned": "Abandoned",
  "status.accepting": "Accepting",
  "status.idle": "Idle",
  "status.rejected": "Rejected",
  "hint.order": "Merge order follows the selection",
  "hint.pick": "Select pending tasks first",
  "hint.baseMismatch": "Selected tasks use different baselines; review them in separate batches"
};

// src/client/sheet.ts
var PANEL_STYLE_ID = "dev-flow-panel";
var panelSheet = `
/* \u57FA\u7840\uFF1A\u6240\u6709\u989C\u8272\u8D70\u4E3B\u9898\u53D8\u91CF\uFF0C\u6DF1\u6D45\u8272\u90FD\u8DDF DSH \u8D70 */
.df {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  padding: 10px 16px 16px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}
[data-sidebar-right-tab]:has(> .df) { position: relative; }

/* \u9876\u90E8\u5DE5\u5177\u6761\u4E0E\u7B5B\u9009 */
.df-toolbar { display: flex; align-items: center; gap: 8px; flex: none; }
.df-toolbar > :first-child { flex: 1; min-width: 0; }
.df-filters, .df-rowline { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.df-view > .df-filters { flex: none; padding: 8px 16px 6px; }
.df-pane-tools { display: flex; align-items: flex-start; gap: 8px; padding: 8px 16px 6px; flex: none; width: 100%; box-sizing: border-box; }
.df-pane-tools .df-filters { flex: 1 1 0; min-width: 0; padding: 0; }
.df-pane-actions { display: flex; align-items: center; gap: 4px; flex: none; }
.df-icon-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; }
.df-icon-btn-active { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-interactive-bg-hover); }
.df-icon-badge { position: absolute; top: -4px; right: -4px; min-width: 14px; height: 14px; padding: 0 3px; border-radius: 7px; background: var(--dsw-alias-state-business-primary); color: #fff; font-size: 9px; line-height: 14px; text-align: center; }
.df-view > .df-foot { flex: none; position: static; padding: 10px 16px 8px; }

/* \u5206\u533A\u6807\u9898 */
.df-section { margin: 4px 0 0; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; color: var(--dsw-alias-label-tertiary); }
/* \u6982\u89C8\u6298\u53E0\u9762\u677F\uFF1A\u590D\u7528\u4EFB\u52A1\u9875 .df-view \u7684\u6298\u53E0\u5934\uFF0C\u4EC5\u8986\u5199\u6982\u89C8\u9700\u8981\u7684\u5E03\u5C40 */
.df-fold { display: flex; flex-direction: column; flex: none; min-width: 0; }
.df-fold + .df-fold { border-top: 0.5px solid var(--dsw-alias-border-l2); }
.df-fold.df-view { overflow: visible; }
.df-fold.df-view[data-open='true'] { flex: none; }
.df-fold.df-view[data-open='false'] { border-bottom: 0; }
.df-fold.df-fold-fill.df-view[data-open='true'] { flex: 1 0 auto; }
.df-fold.df-fold-fill.df-view[data-open='false'] { flex: none; }
.df-fold.df-view > .df-view-head { position: relative; padding: 0; cursor: pointer; }
.df-fold.df-view > .df-view-head:active { cursor: pointer; }
.df-fold.df-view > .df-view-head .df-view-chev { position: absolute; left: -15px; top: 50%; margin-top: -7px; }
.df-fold.df-view > .df-view-body { flex: none; max-height: none; overflow: visible; padding: 2px 0 10px; }
.df-fold.df-view > .df-fold-body { display: flex; flex-direction: column; gap: 8px; }
.df-fold.df-view > .df-fold-body > * + * { margin-top: 0; }
.df-fold.df-view > .df-fold-body-fill { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; min-height: 0; max-height: none; overflow: visible; padding: 0; }
.df-fold-body-fill .df-task-panel { flex: 1 1 auto; min-height: 180px; margin: 0 -16px 0; border-top: 0; overflow-y: auto; }
.df-subsection { margin: 2px 0 0; display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.df-subsection-count { font-weight: 500; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }

/* \u6982\u89C8\uFF1A\u6574\u9875\u6EDA\u52A8\uFF0C\u9879\u76EE\u7B5B\u9009\uFF0C\u4E09\u683C\u6307\u6807 */
.df-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 0; margin: 0 -16px; padding: 0 16px; }
.df-scope { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; }
.df-scope .df-filters { flex: 1 1 220px; min-width: 0; margin-left: -8px; }
.df-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 12px; row-gap: 8px; padding: 2px 0; }
.df-metric, .df-empty { border: 0; background: transparent; }
.df-metric { padding: 1px 0; }
.df-kicker { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.df-metric-value { display: flex; align-items: baseline; gap: 2px; margin-top: 1px; }
.df-metric-part { display: inline-flex; align-items: baseline; gap: 2px; }
.df-metric-sep { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 24px; }
.df-metric strong {
  display: inline;
  margin-top: 0;
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 17px;
  line-height: 24px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.df-metric strong[data-tone='info'] { color: var(--dsw-alias-state-business-primary); }
.df-metric strong[data-tone='warn'] { color: var(--dsw-alias-state-warn-primary); }
.df-metric-legend { display: block; margin-top: 1px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 15px; }

/* \u9879\u76EE\u6982\u89C8 */
.df-project { display: flex; flex-direction: column; gap: 2px; padding: 6px 0; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.df-project:last-child { border-bottom: 0; }
.df-project[data-scoped='true'] { margin-left: -8px; padding-left: 8px; background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary); }
.df-project-head { display: flex; align-items: center; gap: 6px; min-width: 0; }
.df-project-head .df-name { flex: 0 1 auto; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.df-project-desc { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 16px; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
.df-project-status { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 4px; flex: 0 1 auto; max-width: 62%; margin-left: auto; }
.df-project-tag { gap: 4px; }
.df-status-count { margin-left: 4px; font-weight: 600; font-variant-numeric: tabular-nums; opacity: 0.85; }
.df-filter-count { margin-left: 4px; font-weight: 500; font-variant-numeric: tabular-nums; opacity: 0.7; }

/* \u6982\u89C8\u4EFB\u52A1\u884C */
.df-task-line { display: flex; align-items: flex-start; gap: 10px; padding: 7px 0; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.df-task-line:last-child { border-bottom: 0; }
.df-task-main { display: flex; flex-direction: column; gap: 4px; flex: 1 1 auto; min-width: 0; }
.df-task-main .df-name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.df-task-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.df-task-side { display: flex; align-items: center; gap: 6px; flex: none; }
.df-task-panel { display: flex; flex-direction: column; flex: 1 0 auto; min-height: 180px; margin: 4px -16px 0; padding: 10px 16px 12px; background: var(--dsw-alias-bg-layer-2); border-top: 0.5px solid var(--dsw-alias-border-l2); }
.df-task-panel .df-section { margin-top: 0; }
.df-task-panel .df-subsection { margin-top: 6px; }
.df-task-rest { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; min-height: 56px; padding: 12px 0 4px; color: var(--dsw-alias-label-tertiary); font-size: 11px; text-align: center; }
.df-task-side .df-meta { white-space: nowrap; }

/* \u5217\u8868\uFF1A\u901A\u680F\u3001\u53D1\u4E1D\u5206\u9694\uFF0C\u4E0D\u7528\u5361\u7247\u6846 */
.df-card { border: 0; border-radius: 0; background: transparent; }
.df-line, .df-agent { display: grid; align-items: center; gap: 8px 10px; padding: 8px 16px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.df-line { grid-template-columns: minmax(0, 1fr) auto; }
.df-agent { grid-template-columns: auto minmax(0, 1fr) auto; }
.df-line:hover, .df-agent:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }

/* \u4EFB\u52A1\u884C */
.df-tree { display: flex; flex-direction: column; width: 100%; box-sizing: border-box; border-bottom: 0.5px solid var(--dsw-alias-border-l2); transition: background-color 120ms ease; position: relative; }
.df-tree[data-tone='success'] > .df-tree-head { box-shadow: inset 2px 0 0 var(--dsw-alias-state-success-primary); }
.df-tree[data-tone='warn'] > .df-tree-head { box-shadow: inset 2px 0 0 var(--dsw-alias-state-warn-primary); }
.df-tree[data-tone='error'] > .df-tree-head { box-shadow: inset 2px 0 0 var(--dsw-alias-state-error-primary); }
.df-tree[data-tone='info'] > .df-tree-head { box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary); }
.df-tree[data-clickable='true'] .df-tree-head { cursor: pointer; }
.df-tree[data-clickable='true'] > .df-tree-head:active { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.df-tree[data-clickable='true']:focus-visible { outline: 1px solid var(--dsw-alias-state-business-primary); outline-offset: -1px; }
.df-tree[data-open='true'] { background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent); }
.df-tree[data-open='true'] > .df-tree-head { background: transparent; }
.df-tree-head { transition: background-color 120ms ease; }

.df-tree-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 9px 16px;
  box-sizing: border-box;
  text-align: left;
}
.df-tree-content { display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0; }
.df-tree-title { flex: 0 0 auto; min-width: 0; max-width: 55%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 560; }
.df-chev {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  transform: rotate(-90deg);
  transition: transform 120ms ease, color 120ms ease;
}
.df-chev[data-expanded='true'] { transform: none; }
.df-chev:hover { color: var(--dsw-alias-label-primary); }
.df-chev svg { display: block; }
.df-chev-space { width: 12px; flex: none; }
.df-tree .df-actions { display: flex; align-items: center; gap: 7px; flex: none; }
.df-tree-time { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 17px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.df-tree .df-chips { flex: 0 1 auto; min-width: 0; flex-wrap: nowrap; overflow: hidden; display: flex; gap: 5px; mask-image: linear-gradient(to right, #000 calc(100% - 10px), transparent); }
.df-tree .df-chips .df-chip { flex: none; max-width: 150px; }
.df-tree-children { display: flex; flex-direction: column; padding-left: 20px; }
.df-tree-children > .df-tree { background: transparent; }
.df-tree-children > .df-tree { border-bottom: 0; }
.df-tree-children > .df-tree > .df-tree-head { padding-left: 14px; }
.df-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); align-items: baseline; gap: 2px 24px; padding: 1px 16px 8px 36px; }
.df-tree-children > .df-tree > .df-facts { padding-left: 34px; }
.df-line { grid-template-columns: minmax(0, 1fr) auto; }
.df-agent { grid-template-columns: auto minmax(0, 1fr) auto; }
.df-line:hover, .df-agent:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }

/* \u4EFB\u52A1\u884C */
.df-tree { display: flex; flex-direction: column; gap: 2px; width: 100%; box-sizing: border-box; border-bottom: 0.5px solid var(--dsw-alias-border-l2); transition: background-color 120ms ease; }
.df-fact { display: grid; grid-template-columns: max-content minmax(0, 1fr); align-items: baseline; gap: 8px; min-width: 0; }
.df-fact-wide { grid-column: 1 / -1; }
.df-fact-slot { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 17px; white-space: nowrap; min-width: 48px; }
.df-fact-detail { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 17px; overflow-wrap: anywhere; }

/* \u6587\u4EF6\u6539\u52A8 */
.df-files { margin: 2px 16px 8px 16px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; overflow: visible; background: var(--dsw-alias-bg-base); }
.df-tree-children > .df-tree > .df-tree-children > .df-files { margin-left: 14px; }
.df-file-item { position: relative; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.df-file-item:first-child { border-top: 0; }
.df-file-row { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 6px 10px; cursor: pointer; }
.df-file-row:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-file-path { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, Menlo, monospace); font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.df-diff-counts { flex: none; display: inline-flex; gap: 8px; font-family: var(--ds-font-family-code, ui-monospace, monospace); font-size: 11px; font-variant-numeric: tabular-nums; }
.df-diff-add { color: var(--dsw-alias-state-success-primary); }
.df-diff-del { color: var(--dsw-alias-state-error-primary); }

/* \u60AC\u505C\u6C14\u6CE1 */
.df-hover-card { display: none; position: absolute; left: 12px; top: calc(100% + 4px); z-index: 20; width: min(520px, calc(100% - 24px)); max-height: 240px; overflow: hidden; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 10px; background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base)); box-shadow: var(--dsw-elevation-panel, 0 12px 32px #0003); }
.df-file-item:hover .df-hover-card { display: flex; flex-direction: column; }
.df-hover-head { display: flex; align-items: baseline; gap: 8px; min-width: 0; padding: 8px 10px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-2); }
.df-hover-path { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, monospace); font-size: 11px; color: var(--dsw-alias-label-secondary); }
.df-hover-body { flex: 1; min-height: 0; max-height: 200px; overflow: auto; }

/* diff \u9875\uFF1A\u6587\u4EF6\u9009\u62E9\u5668 + \u5BF9\u6BD4\u5DE5\u5177\u680F */
.df-review { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.df-review-head { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; height: 38px; padding: 0 6px 0 8px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
.df-review-selector { flex: 0 1 auto; min-width: 0; }
.df-review-select { display: inline-flex; align-items: center; gap: 4px; box-sizing: border-box; max-width: 100%; height: 28px; padding: 0 6px 0 8px; border: 0; border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer; font: inherit; font-size: 12px; line-height: 20px; }
.df-review-select[aria-expanded='true'] { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-review-select:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-review-select svg { display: block; flex: none; }
.df-review-file { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, monospace); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.df-review-native-select { max-width: 100%; height: 28px; }
.df-review-counts { display: inline-flex; flex: none; gap: 6px; align-items: center; margin-right: auto; font-family: var(--ds-font-family-code, ui-monospace, monospace); font-size: 12px; line-height: 20px; }
.df-review-label { color: var(--dsw-alias-label-tertiary); }
.df-review-tools { display: inline-flex; flex: none; gap: 2px; align-items: center; margin-left: auto; }
.df-review-tool { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 6px; border: 0; border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-secondary); font-size: 13px; cursor: pointer; }
.df-review-tool svg { width: 15px; height: 15px; }
.df-review-tool:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-review-tool[aria-pressed='true'] .df-review-compare-icon { transform: rotate(90deg); }
.df-review-body { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden; }
.df-review-body > * { flex: 1 1 auto; min-height: 0; }
.df-menu-item { display: flex; gap: 12px; align-items: center; justify-content: space-between; min-width: 0; }
.df-menu-path { min-width: 0; overflow: hidden; line-height: 20px; text-overflow: ellipsis; white-space: nowrap; }
.df-menu-counts { display: inline-flex; flex: none; gap: 6px; align-items: center; font-family: var(--ds-font-family-code, ui-monospace, monospace); font-size: 12px; line-height: 20px; }

/* \u540D\u79F0\u3001\u6807\u7B7E\u3001\u836F\u4E38 */
.df-name { font-weight: 560; display: flex; align-items: center; gap: 6px; min-width: 0; }
.df-meta { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 17px; }
.df-branch {
  color: var(--dsw-alias-label-tertiary);
  font-weight: 400;
  font-size: 10.5px;
  line-height: 16px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.df-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.df-chip {
  padding: 1px 7px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  line-height: 1.6;
  font-variant-numeric: tabular-nums;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.df-task-chips { gap: 4px; flex: 1 1 auto; min-width: 0; flex-wrap: nowrap; overflow: hidden; }
.df-tree .df-actions { display: flex; align-items: center; gap: 6px; flex: none; justify-self: end; margin-left: auto; }
.df-tree .df-chips { flex: 0 1 auto; min-width: 0; flex-wrap: nowrap; overflow: hidden; }
.df-tree-head > .df-check, .df-tree-head > span[data-state], .df-tree-head > span:not(.df-tree-content) { flex: none; }
.df-tree .df-tree-content { flex: 1 1 auto; min-width: 0; }
.df-tree .df-chips .df-chip { flex: none; max-width: 150px; }
.df-ok { color: var(--dsw-alias-state-success-primary); }
.df-warn { color: var(--dsw-alias-state-warn-primary); }
.df-bad { color: var(--dsw-alias-state-error-primary); }
.df-muted { color: var(--dsw-alias-label-tertiary); }
.df-empty-line { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
.df-empty { padding: 26px 18px; text-align: center; }
.df-empty p { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.65; }

/* \u6D3B\u8DC3\u4EE3\u7406 */
.df-active { display: flex; flex-direction: column; gap: 0; }
.df-active-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 16px 9px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  box-shadow: inset 2px 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 60%, transparent);
  background: transparent;
  border-radius: 0;
}
.df-active-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.df-active-title { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.df-live {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--dsw-alias-state-business-primary);
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent);
  display: inline-block;
  animation: df-pulse 2.4s ease-out infinite;
}
@keyframes df-pulse {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent); }
  70%, 100% { box-shadow: 0 0 0 6px transparent; }
}

/* \u69FD\u4F4D\u3001\u4ED3\u5E93 */
.df-repo { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; padding: 8px 16px 6px; font-size: 12px; color: var(--dsw-alias-label-primary); }
.df-line-states { display: inline-flex; align-items: center; gap: 8px; }
.df-base { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; justify-content: space-between; padding: 6px 16px; border-top: 0.5px solid var(--dsw-alias-border-l2); font-size: 11px; line-height: 17px; }
.df-base:first-of-type { border-top: 0; }
.df-base-name { display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; }
.df-base-branch { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, monospace); color: var(--dsw-alias-label-secondary); }
.df-base-branch.is-current { color: var(--dsw-alias-label-primary); font-weight: 560; }
.df-base-flag { flex: none; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); color: var(--dsw-alias-label-tertiary); font-size: 10px; line-height: 15px; }
.df-base-meta { display: flex; flex: 1 1 100%; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px 10px; min-width: 0; }
.df-base-loc { padding: 0 6px; border-radius: 999px; font-size: 10px; line-height: 15px; }
.df-base-loc[data-location='root'] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); }
.df-base-loc[data-location='slot'] { color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.df-base-loc[data-location='busy'], .df-base-loc[data-location='missing'] { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent); }
.df-base-loc[data-location='none'] { color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-base-head { font-family: var(--ds-font-family-code, ui-monospace, monospace); color: var(--dsw-alias-label-tertiary); }
.df-base-toolbar { display: flex; flex: none; justify-content: flex-end; }
.df-base-actions { margin-left: auto; }
.df-base-editor { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base)); }
.df-base-label-row { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.df-base-label-row input { flex: 1; min-width: 0; height: 28px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; }
.df-base-edit-row { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(0, 1.2fr); align-items: center; gap: 8px; font-size: 12px; }
.df-base-edit-row select { height: 28px; min-width: 0; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; }
.df-base-edit-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.df-base-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 17px; }
.df-base-warn { margin: 0; color: var(--dsw-alias-state-warn-primary); font-size: 12px; line-height: 17px; }
.df-base-edit-actions { display: flex; justify-content: flex-end; gap: 8px; }
.df-slot { display: grid; grid-template-columns: minmax(0, 1.2fr) 52px minmax(0, 1fr); gap: 8px; padding: 6px 16px; font-size: 11px; line-height: 17px; }

/* \u5B50\u9762\u677F */
.df-views { position: relative; flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; margin: 0 -16px; overflow: hidden; }
.df-view { position: relative; min-height: 0; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.df-view[data-open='true'] { flex: 1 1 0; min-height: 0; }
.df-view[data-open='false'] { flex: none; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.df-view-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 28px;
  padding: 0 16px 0 12px;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: grab;
  text-align: left;
  touch-action: none;
  transition: background-color 120ms ease;
}
.df-view-head:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-view-head:active { cursor: grabbing; }
.df-view-chev { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; color: var(--dsw-alias-label-tertiary); transform: rotate(-90deg); transition: transform 120ms ease; }
.df-view[data-open='true'] > .df-view-head .df-view-chev { transform: none; }
.df-view-count { margin-left: auto; color: var(--dsw-alias-label-tertiary); font-weight: 500; font-variant-numeric: tabular-nums; }
.df-view-body { display: block; flex: 1 1 0; min-height: 0; max-height: 100%; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; padding: 0 0 10px; }
.df-view-body > * + * { margin-top: 8px; }
.df-drop { position: absolute; left: 10px; right: 10px; height: 2px; margin-top: -1px; background: var(--dsw-alias-state-business-primary); pointer-events: none; z-index: 4; }
.df-sash { position: absolute; left: 0; right: 0; bottom: -3px; height: 6px; cursor: row-resize; z-index: 2; touch-action: none; }
.df-sash::before { content: ''; position: absolute; left: 0; right: 0; top: 2px; height: 1px; background: var(--dsw-alias-border-l2); }
.df-sash:hover::before { top: 1px; height: 2px; background: var(--dsw-alias-state-business-primary); }

/* \u9A8C\u6536\u6279\u6B21\u5185\u90E8 */

/* \u8C03\u5EA6\u4EFB\u52A1 */

/* \u5E95\u90E8\u6279\u91CF\u64CD\u4F5C */
.df-foot { display: flex; flex-direction: column; gap: 6px; padding: 10px 0 4px; }
.df-foot .df-cancel { width: auto; align-self: center; }
.df-go { width: 100%; }
.df-hint { margin: 0; text-align: center; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 17px; }

/* \u8BBE\u7F6E\u8868\u5355\u91CC\u7684\u8BF4\u660E\u6587\u5B57\uFF08\u4E0D\u662F\u8F93\u5165\u6846\u4E0A\u7684\u5F00\u5173\uFF09 */
.df-form-note {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

/* \u8F93\u5165\u6846\u4E0A\u7684\u5F00\u5173 */
.df-note {
  position: absolute;
  left: 16px;
  bottom: 100%;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 6px 0 8px;
  border-radius: 6px 6px 0 0;
  border: 0.5px solid var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-state-business-primary);
  opacity: 0.45;
  transition: opacity 160ms ease;
}
.df-note[data-on='true'] { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 66%, #000); color: var(--dsw-alias-label-primary-foreground, #fff); }
.df-note:hover, .df-note:focus-within { opacity: 1; }
.df-note-title { flex: none; font-size: 12px; line-height: 18px; font-weight: 560; }
.df-toggle { display: flex; align-items: center; width: 26px; height: 14px; padding: 1px; border: 0; border-radius: 999px; background: color-mix(in srgb, currentColor 18%, transparent); cursor: pointer; }
.df-note[data-on='true'] .df-toggle { justify-content: flex-end; background: color-mix(in srgb, #000 30%, transparent); }
.df-toggle i { width: 12px; height: 12px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.df-note[data-on='true'] .df-toggle i { background: var(--dsw-alias-label-primary-foreground, #fff); }

/* \u8BBE\u7F6E\u8868\u5355 */
.df-form { display: flex; flex-direction: column; gap: 10px; }
.df-field { display: flex; flex-direction: column; gap: 4px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.df-field input {
  box-sizing: border-box;
  width: 100%;
  height: 30px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.df-field input:focus-visible, .df-task-chev:focus-visible, .df-chev:focus-visible, .df-view-head:focus-visible, .df-schedule-toggle:focus-visible, .df-toggle:focus-visible, .df-note:focus-visible {
  outline: 1px solid var(--dsw-alias-state-business-primary);
  outline-offset: 1px;
}
/* \u6A21\u578B\u9009\u62E9\uFF1A\u6A21\u578B + \u63A8\u7406\u7B49\u7EA7\u4E24\u884C\uFF0C\u548C Composer \u7684 ModelSelect \u540C\u6784 */
.df-model-field { position: relative; }
.df-model-trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 30px;
  padding: 0 10px;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.df-model-trigger:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-model-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.df-model-hint { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.df-model-pop {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 260px;
  overflow: auto;
  padding: 4px;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
}
.df-model-group { display: flex; flex-direction: column; gap: 2px; }
.df-model-provider { padding: 6px 8px 2px; color: var(--dsw-alias-label-tertiary); font-size: 10px; letter-spacing: 0.04em; text-transform: uppercase; }
.df-model-option {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.df-model-option:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
.df-model-option[aria-selected='true'] { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); }
.df-model-option-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.df-model-check { flex: none; color: var(--dsw-alias-state-business-primary); }
.df-model-error { margin: 0; padding: 8px; color: var(--dsw-alias-state-error-primary); font-size: 11px; line-height: 16px; }
.df-check { width: 14px; height: 14px; margin: 0; accent-color: var(--dsw-alias-state-business-primary); }
.df-check:disabled { opacity: 0.4; cursor: not-allowed; }

/* \u53F3\u4E0A\u89D2\u63D0\u793A */
.df-toasts { position: fixed; top: 16px; right: 16px; z-index: 1300; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; pointer-events: none; }
.df-toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(360px, calc(100vw - 32px));
  padding: 9px 13px;
  border-radius: var(--dsw-radius-lg, 10px);
  background: var(--dsw-alias-toast-bg, rgb(53, 54, 56));
  color: var(--dsw-alias-toast-label, #fff);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px #0003);
  font-size: 12px;
  line-height: 18px;
  animation: df-toast-in 200ms cubic-bezier(.2,.8,.2,1);
}
.df-toast[data-closing='true'] { animation: df-toast-out 180ms ease-in forwards; pointer-events: none; }
.df-toast[data-tone='error'] .df-toast-mark { color: var(--dsw-alias-state-error-primary); }
.df-toast-text { min-width: 0; overflow-wrap: anywhere; }
.df-toast-mark { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex: none; }
@keyframes df-toast-in { from { opacity: 0; transform: translateX(calc(100% + 20px)); } to { opacity: 1; transform: none; } }
@keyframes df-toast-out { to { opacity: 0; transform: translateX(calc(100% + 20px)); } }
@media (prefers-reduced-motion: reduce) { .df-toast, .df-toast[data-closing='true'], .df-live, .df-view-chev { animation: none; transition: none; } }

/* \u300C\u5728\u9ED8\u8BA4\u5E94\u7528\u6253\u5F00\u300D\u5206\u4F53\u6309\u94AE\uFF1A\u5DE6\u4FA7\u4E3B\u952E + \u53F3\u4FA7\u5E94\u7528\u83DC\u5355\u3002 */
body.df-resizing, body.df-resizing * { cursor: row-resize !important; user-select: none !important; }
body.df-dragging, body.df-dragging * { cursor: grabbing !important; user-select: none !important; }
.df-openin { position: relative; display: inline-flex; flex: none; align-items: stretch; height: 28px; margin-left: 2px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 6px); overflow: visible; }
.df-openin-main, .df-openin-more { display: inline-flex; align-items: center; justify-content: center; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.df-openin-main { width: 30px; padding: 4px; border-radius: 6px 0 0 6px; }
.df-openin-more { width: 20px; border-left: 0.5px solid var(--dsw-alias-border-l2); border-radius: 0 6px 6px 0; }
.df-openin-main:hover, .df-openin-more:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); color: var(--dsw-alias-label-primary); }
.df-openin-icon { width: 16px; height: 16px; display: block; object-fit: contain; }
.df-openin-menu { position: absolute; top: calc(100% + 4px); right: 0; z-index: 5; display: flex; flex-direction: column; min-width: 168px; max-height: 320px; overflow: auto; padding: 4px; border-radius: 8px; border: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1, #fff); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16); }
.df-openin-item { display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 8px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; text-align: left; white-space: nowrap; cursor: pointer; }
.df-openin-appicon { width: 16px; height: 16px; flex: none; display: block; object-fit: contain; }
.df-openin-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.df-openin-check { flex: none; color: var(--dsw-alias-label-primary); }
.df-openin-empty { display: block; padding: 4px 8px 6px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.df-openin-problem { display: block; color: var(--dsw-alias-state-error-primary, #d1242f); }
.df-openin-sep { height: 0.5px; margin: 4px 2px; background: var(--dsw-alias-border-l2); }
.df-openin-item:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06)); }
`;
function ensureSheet() {
  if (typeof document === "undefined") return;
  let style = document.getElementById(PANEL_STYLE_ID);
  if (style === null) {
    style = document.createElement("style");
    style.id = PANEL_STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = `${panelSheet}
${all()}`;
}

// src/client/snapshot.ts
var DEV_ACTIVE = /* @__PURE__ */ new Set(["waiting", "developing", "paused", "failed"]);
function baseCounts(bases) {
  return {
    active: bases.filter((base) => base.tasks > 0).length,
    dirty: bases.filter((base) => base.dirty).length,
    total: bases.length
  };
}
function devCounts(tasks) {
  const dev = tasks.filter((task) => task.kind !== "accept");
  return {
    developing: dev.filter((task) => DEV_ACTIVE.has(task.status)).length,
    pending: dev.filter((task) => task.status === "pending-acceptance").length,
    total: dev.length
  };
}
function normalizeSnapshot(value) {
  if (value === null || typeof value !== "object") return null;
  const snapshot = value;
  const projects = Array.isArray(snapshot.projects) ? snapshot.projects.map((project) => typeof project === "string" ? { name: project, dirty: false } : project) : [];
  snapshot.projects = projects;
  if (!Array.isArray(snapshot.bases)) snapshot.bases = [];
  if (!Array.isArray(snapshot.tasks)) snapshot.tasks = [];
  if (!Array.isArray(snapshot.agents)) snapshot.agents = [];
  if (snapshot.counts !== void 0) {
    if (snapshot.counts.dirtyBases === void 0) {
      snapshot.counts.dirtyBases = snapshot.counts.dirtyTrunks ?? 0;
    }
    if (snapshot.counts.baseSlots === void 0) {
      snapshot.counts.baseSlots = baseCounts(snapshot.bases);
    }
    if (snapshot.counts.devTasks === void 0) {
      snapshot.counts.devTasks = devCounts(snapshot.tasks);
    }
  }
  for (const project of projects) {
    if (project.stats !== void 0) continue;
    const bases = snapshot.bases.filter((base) => base.repo === project.name);
    const tasks = snapshot.tasks.filter((task) => task.kind !== "accept" && (task.repos ?? []).includes(project.name));
    const activeAgents = snapshot.agents.filter(
      (agent) => agent.status === "running" && snapshot.tasks.some((task) => task.id === agent.taskId && (task.repos ?? []).includes(project.name))
    ).length;
    project.stats = { activeAgents, baseSlots: baseCounts(bases), devTasks: devCounts(tasks) };
  }
  return snapshot;
}

// src/client/panel/status.ts
var TONES = {
  developing: "run",
  running: "run",
  accepting: "pulse",
  scheduling: "run",
  dispatched: "ok",
  /* 待验收是「等你处理」，还没通过：用警告色提示需要人介入 */
  "pending-acceptance": "warn",
  accepted: "ok",
  merged: "ok",
  "pending-merge": "warn",
  busy: "warn",
  failed: "err",
  rejected: "err",
  waiting: "idle",
  paused: "idle",
  stopped: "idle",
  idle: "idle",
  "awaiting-agent": "idle",
  abandoned: "idle",
  review: "idle"
};
function toneOf(status) {
  return TONES[status] ?? "idle";
}
function statusText(t, status) {
  const key = `status.${status}`;
  const text = t(key);
  return text === key ? status : text;
}
var ORDER = {
  failed: 0,
  "pending-acceptance": 1,
  "pending-merge": 2,
  developing: 3,
  waiting: 4,
  paused: 5
};
var CLOSED = /* @__PURE__ */ new Set(["accepted", "merged", "abandoned", "stopped"]);
function isOpenTask(status) {
  return !CLOSED.has(status);
}
function openTaskOrder(status) {
  return ORDER[status] ?? 9;
}

// src/client/panel/cards.tsx
function timeText(value, t) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const minutes = Math.floor((Date.now() - date.getTime()) / 6e4);
  if (minutes < 1) return t ? t("time.now") : "\u521A\u521A";
  if (minutes < 60) return t ? t("time.minutes", { count: minutes }) : `${minutes}\u5206\u949F`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t ? t("time.hours", { count: hours }) : `${hours}\u5C0F\u65F6`;
  const days = Math.floor(hours / 24);
  if (days < 30) return t ? t("time.days", { count: days }) : `${days}\u5929`;
  const months = Math.floor(days / 30);
  if (months < 12) return t ? t("time.months", { count: months }) : `${months}\u4E2A\u6708\u524D`;
  return t ? t("time.years", { count: Math.floor(months / 12) }) : `${Math.floor(months / 12)}\u5E74\u524D`;
}
function formatTokens(total) {
  if (total >= 1e6) return `${(total / 1e6).toFixed(1)}M`;
  if (total >= 1e3) {
    const k = total / 1e3;
    return k >= 999.95 ? `${(total / 1e6).toFixed(1)}M` : `${k.toFixed(1)}k`;
  }
  return String(total);
}
function usageText(usage) {
  if (!usage || usage.totalTokens <= 0) return "";
  return formatTokens(usage.totalTokens);
}
function branchText(task) {
  const branches = Object.values(task.slots ?? {}).map((slot) => slot.branch ?? "").filter((branch) => branch !== "");
  return branches.length > 0 ? branches.join("\u3000") : "";
}
function slotText(task) {
  const entries = Object.entries(task.slots ?? {});
  if (entries.length > 0) return entries.map(([repo, slot]) => `${repo}/${slot.number ?? ""}`).join("\u3000");
  return (task.repos ?? []).join("\u3000");
}
function Row({ label, children }) {
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.cardRow }, /* @__PURE__ */ React.createElement("span", { className: ui_default.cardLabel }, label), /* @__PURE__ */ React.createElement("span", { className: ui_default.cardValue }, children));
}
function modelText(task, t) {
  const model = task.agentModel?.model ?? "";
  const effort = task.agentModel?.reasoningEffort ?? "";
  const label = effort === "" ? "" : t(`effort.${effort}`) || effort;
  return [model, label].filter((part) => part !== "").join(" \xB7 ");
}
function durationText(ms, t) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "";
  const seconds = Math.round(ms / 1e3);
  if (seconds < 60) return `${seconds} \u79D2`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t("time.minutes", { count: minutes });
  const hours = Math.floor(minutes / 60);
  return `${t("time.hours", { count: hours })} ${t("time.minutes", { count: minutes % 60 })}`;
}
function TaskCard({ task, t }) {
  const base = Object.entries(task.bases ?? {}).map(([repo, branch]) => `${repo} ${branch}`).join("\u3000");
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: ui_default.cardTitle }, task.title), /* @__PURE__ */ React.createElement(Row, { label: t("fact.branch") }, branchText(task) || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.state") }, /* @__PURE__ */ React.createElement(Status, { tone: toneOf(task.status), label: statusText(t, task.status) })), /* @__PURE__ */ React.createElement(Row, { label: t("fact.slot") }, slotText(task) || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.base") }, base || task.base || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.usage") }, usageText(task.usage) || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.model") }, modelText(task, t) || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.duration") }, durationText(task.durationMs, t) || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.createdAt") }, timeText(task.createdAt, t) || "\u2014"));
}
function AcceptCard({ batch, contained, t }) {
  const passed = contained.filter((task) => task.status === "accepted" || task.acceptance === "accepted").length;
  const total = contained.length || (batch.taskIds ?? []).length;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: ui_default.cardTitle }, batch.title), /* @__PURE__ */ React.createElement(Row, { label: t("fact.state") }, /* @__PURE__ */ React.createElement(Status, { tone: toneOf(batch.status), label: statusText(t, batch.status) })), /* @__PURE__ */ React.createElement(Row, { label: t("section.devTasks") }, `${total}\u3000\xB7\u3000${t("accept.passed")} ${passed}`), /* @__PURE__ */ React.createElement(Row, { label: t("fact.base") }, batch.base ?? batch.baseGroup ?? "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.usage") }, usageText(batch.usage) || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.createdAt") }, timeText(batch.createdAt, t) || "\u2014"));
}
function ScheduleCard({ schedule, t }) {
  const targets = (schedule.slots ?? []).map((slot) => [slot.repo, slot.number].filter(Boolean).join("/")).filter((text) => text !== "");
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: ui_default.cardTitle }, schedule.title), /* @__PURE__ */ React.createElement(Row, { label: t("fact.state") }, /* @__PURE__ */ React.createElement(Status, { tone: toneOf(schedule.status), label: statusText(t, schedule.status) })), /* @__PURE__ */ React.createElement(Row, { label: t("fact.base") }, schedule.base ?? schedule.baseGroup ?? "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.slot") }, targets.join("\u3000") || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.taskCount") }, String((schedule.taskIds ?? []).length)), /* @__PURE__ */ React.createElement(Row, { label: t("fact.usage") }, usageText(schedule.usage) || "\u2014"), /* @__PURE__ */ React.createElement(Row, { label: t("fact.createdAt") }, timeText(schedule.createdAt, t) || "\u2014"));
}
function DiffPreview({ file, t }) {
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.diffPreview }, /* @__PURE__ */ React.createElement("div", { className: ui_default.diffPreviewHead }, /* @__PURE__ */ React.createElement("span", { className: ui_default.diffPreviewPath }, file.path)), /* @__PURE__ */ React.createElement("div", { className: ui_default.diffPreviewBody }, /* @__PURE__ */ React.createElement(FileDiff, { state: diffStateOf(file), split: false, wrap: false, t, retry: () => void 0 })));
}

// src/client/pages.tsx
var { useEffect: useEffect3, useRef: useRef3, useState: useState3 } = React;
function Title({ t }) {
  return /* @__PURE__ */ React.createElement("span", null, t("tab.title"));
}
function WorkflowSwitch({
  ui,
  sessionId,
  call,
  parentSessionId,
  t
}) {
  const [enabled, setEnabled] = useState3(false);
  const [error, setError] = useState3("");
  useEffect3(() => {
    if (parentSessionId || !sessionId) return void 0;
    const controller = new AbortController();
    call("snapshot", { sessionId }, controller.signal).then((value) => {
      const snapshot = value;
      setEnabled(snapshot?.enabled === true);
      setError(snapshot?.problem || "");
    }).catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)));
    return () => controller.abort();
  }, [sessionId, parentSessionId, call]);
  if (parentSessionId) return null;
  const label = t?.("switch.label") ?? "\u5DE5\u4F5C\u6D41";
  const toggle = (next) => {
    setEnabled(next);
    call("session-set", { sessionId, enabled: next }).catch((reason) => {
      setError(reason instanceof Error ? reason.message : String(reason));
    });
  };
  return /* @__PURE__ */ React.createElement("span", { className: "df-note", "data-on": enabled ? "true" : "false", title: error || (enabled ? "dev-flow \u5DF2\u5F00\u542F" : "dev-flow \u5DF2\u5173\u95ED") }, /* @__PURE__ */ React.createElement("span", { className: "df-note-title" }, "dev-flow"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "df-toggle", role: "switch", "aria-checked": enabled, "aria-label": label, onClick: () => toggle(!enabled) }, /* @__PURE__ */ React.createElement("i", null)));
}
var PanelBoundary = class extends React.Component {
  state = { error: "" };
  static getDerivedStateFromError(error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  render() {
    if (this.state.error !== "") return /* @__PURE__ */ React.createElement("p", { className: "df-note", role: "status" }, this.state.error);
    return this.props.children;
  }
};
function SettingsForm({ ui, view, call, t }) {
  const [draft, setDraft] = useState3(null);
  const [catalog, setCatalog] = useState3(null);
  const [catalogError, setCatalogError] = useState3("");
  const [routeSession, setRouteSession] = useState3(void 0);
  const [message, setMessage] = useState3("");
  useEffect3(() => {
    if (view === "summary") return void 0;
    const controller = new AbortController();
    call("settings-get", {}, controller.signal).then((value) => setDraft(value)).catch((reason) => setMessage(reason instanceof Error ? reason.message : String(reason)));
    call("subagent-routes", {}, controller.signal).then((value) => {
      const routes = value;
      if (routes.providers?.some((provider) => provider.models.length > 0)) {
        setCatalog(routes);
        setRouteSession(routes.sessionId ?? null);
        return void 0;
      }
      return call("models-list", {}, controller.signal).then((fallback) => setCatalog(fallback));
    }).catch(() => call("models-list", {}, controller.signal).then((fallback) => setCatalog(fallback)).catch((reason) => setCatalogError(reason instanceof Error ? reason.message : String(reason))));
    return () => controller.abort();
  }, [view, call]);
  if (view === "summary") return /* @__PURE__ */ React.createElement("span", { className: "df-meta" }, t("settings.summary"));
  if (!draft) return /* @__PURE__ */ React.createElement("p", { className: "df-meta" }, message || "\u2026");
  const textFields = [
    ["devDir", "\u5F00\u53D1\u69FD\u4F4D\u76EE\u5F55"],
    ["acceptDir", "\u9A8C\u6536\u69FD\u4F4D\u76EE\u5F55"],
    ["baseDir", "\u57FA\u7EBF\u69FD\u4F4D\u76EE\u5F55"],
    ["taskBranch", "\u4EFB\u52A1\u5206\u652F\u683C\u5F0F"],
    ["acceptBranch", "\u9A8C\u6536\u5206\u652F\u683C\u5F0F"]
  ];
  return /* @__PURE__ */ React.createElement("form", { className: "df-form", onSubmit: (event) => {
    event.preventDefault();
    call("settings-set", { settings: draft }).then((saved) => {
      setDraft(saved);
      setMessage("\u5DF2\u4FDD\u5B58");
    }).catch((reason) => setMessage(reason instanceof Error ? reason.message : String(reason)));
  } }, /* @__PURE__ */ React.createElement(
    ModelField,
    {
      ui,
      label: "\u5F00\u53D1\u4EFB\u52A1\u6A21\u578B",
      value: draft.devModel,
      catalog,
      error: catalogError,
      onChange: (next) => setDraft({ ...draft, devModel: next })
    }
  ), /* @__PURE__ */ React.createElement(
    ModelField,
    {
      ui,
      label: "\u9A8C\u6536\u4EFB\u52A1\u6A21\u578B",
      value: draft.acceptModel,
      catalog,
      error: catalogError,
      onChange: (next) => setDraft({ ...draft, acceptModel: next })
    }
  ), routeSession === void 0 ? null : /* @__PURE__ */ React.createElement("p", { className: "df-form-note" }, "\u6A21\u578B\u5217\u8868\u6765\u81EA\u6700\u8FD1\u4F1A\u8BDD", routeSession === null ? "" : ` ${routeSession}`, " \u7684\u53EF\u7528\u8DEF\u7531\uFF1B\u65B0\u4F1A\u8BDD\u53EF\u80FD\u4E0D\u540C\u3002"), textFields.map(([key, label]) => /* @__PURE__ */ React.createElement("label", { key, className: "df-field" }, label, /* @__PURE__ */ React.createElement("input", { value: draft[key] ?? "", onChange: (event) => setDraft({ ...draft, [key]: event.target.value }) }))), /* @__PURE__ */ React.createElement(ActionButton, { ui, type: "submit", variant: "primary" }, t("action.save")), message ? /* @__PURE__ */ React.createElement("p", { className: "df-form-note", role: "status" }, message) : null);
}
function modelChoiceOf(value) {
  if (value === null || value === void 0 || value === "") return null;
  if (typeof value === "string") return { provider: "", model: value, reasoningEffort: null };
  if (typeof value.model !== "string" || value.model === "") return null;
  return value;
}
function catalogEntry(catalog, choice) {
  if (choice === null || catalog === null) return void 0;
  for (const provider of catalog.providers) {
    if (choice.provider !== "" && provider.id !== choice.provider) continue;
    const model = provider.models.find((item) => item.id === choice.model);
    if (model !== void 0) return model;
  }
  return void 0;
}
function ModelChevron({ ui }) {
  const Icon = ui.IconChevronDownOutlineRegular;
  return Icon === void 0 ? /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "\u203A") : /* @__PURE__ */ React.createElement(Icon, { size: 12 });
}
function ModelField({ ui, label, value, catalog, error, onChange }) {
  const [open, setOpen] = useState3(null);
  const root = useRef3(null);
  useEffect3(() => {
    if (open === null) return void 0;
    const close = (event) => {
      if (root.current?.contains(event.target) === true) return;
      setOpen(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const choice = modelChoiceOf(value);
  const selected = catalogEntry(catalog, choice);
  const efforts = selected?.efforts ?? [];
  const effort = choice?.reasoningEffort === null || choice?.reasoningEffort === void 0 ? "\u6A21\u578B\u9ED8\u8BA4" : efforts.find((item) => item.id === choice.reasoningEffort)?.name ?? choice.reasoningEffort;
  const groups = catalog?.providers.filter((provider) => provider.models.length > 0) ?? [];
  return /* @__PURE__ */ React.createElement("div", { className: "df-field df-model-field", ref: root }, /* @__PURE__ */ React.createElement("span", null, label), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "df-model-trigger",
      "aria-haspopup": "listbox",
      "aria-expanded": open === "model",
      onClick: () => setOpen(open === "model" ? null : "model")
    },
    /* @__PURE__ */ React.createElement("span", { className: "df-model-value" }, selected?.name ?? choice?.model ?? "\u8DDF\u968F\u4E3B\u4F1A\u8BDD"),
    /* @__PURE__ */ React.createElement(ModelChevron, { ui })
  ), efforts.length > 0 ? /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "df-model-trigger",
      "aria-haspopup": "listbox",
      "aria-expanded": open === "effort",
      onClick: () => setOpen(open === "effort" ? null : "effort")
    },
    /* @__PURE__ */ React.createElement("span", { className: "df-model-hint" }, "\u63A8\u7406\u7B49\u7EA7"),
    /* @__PURE__ */ React.createElement("span", { className: "df-model-value" }, effort),
    /* @__PURE__ */ React.createElement(ModelChevron, { ui })
  ) : null, open === null ? null : /* @__PURE__ */ React.createElement("div", { className: "df-model-pop", role: "listbox", "aria-label": label }, open === "model" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      role: "option",
      "aria-selected": choice === null,
      className: "df-model-option",
      onClick: () => {
        onChange(null);
        setOpen(null);
      }
    },
    /* @__PURE__ */ React.createElement("span", null, "\u8DDF\u968F\u4E3B\u4F1A\u8BDD"),
    choice === null ? /* @__PURE__ */ React.createElement("span", { className: "df-model-check" }, "\u2713") : null
  ), groups.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "df-model-error" }, error || "\u5BBF\u4E3B\u6CA1\u6709\u8FD4\u56DE\u6A21\u578B\u5217\u8868\uFF0C\u8BF7\u5B8C\u5168\u91CD\u542F DSH \u540E\u518D\u8BD5") : groups.map((provider) => /* @__PURE__ */ React.createElement("div", { key: provider.id, className: "df-model-group" }, /* @__PURE__ */ React.createElement("span", { className: "df-model-provider" }, provider.name), provider.models.map((model) => {
    const active = choice?.provider === provider.id && choice.model === model.id;
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: `${provider.id}:${model.id}`,
        type: "button",
        role: "option",
        "aria-selected": active,
        className: "df-model-option",
        title: model.description ?? "",
        onClick: () => {
          onChange({ provider: provider.id, model: model.id, reasoningEffort: model.defaultEffort ?? null });
          setOpen(null);
        }
      },
      /* @__PURE__ */ React.createElement("span", { className: "df-model-option-name" }, model.name),
      active ? /* @__PURE__ */ React.createElement("span", { className: "df-model-check" }, "\u2713") : null
    );
  })))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      role: "option",
      "aria-selected": choice?.reasoningEffort === null || choice?.reasoningEffort === void 0,
      className: "df-model-option",
      onClick: () => {
        if (choice !== null) onChange({ ...choice, reasoningEffort: null });
        setOpen(null);
      }
    },
    /* @__PURE__ */ React.createElement("span", null, "\u6A21\u578B\u9ED8\u8BA4"),
    choice?.reasoningEffort === null || choice?.reasoningEffort === void 0 ? /* @__PURE__ */ React.createElement("span", { className: "df-model-check" }, "\u2713") : null
  ), efforts.map((item) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: item.id,
      type: "button",
      role: "option",
      "aria-selected": choice?.reasoningEffort === item.id,
      className: "df-model-option",
      title: item.description ?? "",
      onClick: () => {
        if (choice !== null) onChange({ ...choice, reasoningEffort: item.id });
        setOpen(null);
      }
    },
    /* @__PURE__ */ React.createElement("span", { className: "df-model-option-name" }, item.name),
    choice?.reasoningEffort === item.id ? /* @__PURE__ */ React.createElement("span", { className: "df-model-check" }, "\u2713") : null
  )))));
}

// src/client/tool-shared.ts
var DEV_FLOW_TOOL = "dev_flow";

// src/client/panel/Panel.tsx
var import_react4 = require("react");

// src/client/panel/TaskItem.tsx
function TaskItem({
  task,
  t,
  ui,
  variant = "dev",
  selected,
  onSelect,
  mode,
  picked,
  busy,
  onAction,
  contained,
  actions: customActions,
  pickable
}) {
  const isAccept = variant === "accept" || task.kind === "accept";
  const picking = mode !== null && mode !== void 0;
  const selectable = pickable !== false;
  const icon = picking ? /* @__PURE__ */ React.createElement(
    "span",
    {
      className: `${ui_default.check} ${picked ? ui_default.checkOn : ""}`,
      "data-disabled": selectable ? void 0 : "true",
      "aria-disabled": selectable ? void 0 : true
    },
    picked ? /* @__PURE__ */ React.createElement(IconCheck, { size: 12 }) : null
  ) : isAccept ? /* @__PURE__ */ React.createElement(IconAcceptTask, null) : /* @__PURE__ */ React.createElement(IconDevTask, null);
  const status = /* @__PURE__ */ React.createElement(Status, { tone: toneOf(task.status), label: statusText(t, task.status) });
  const card = isAccept ? /* @__PURE__ */ React.createElement(AcceptCard, { batch: task, contained: contained ?? [], t }) : /* @__PURE__ */ React.createElement(TaskCard, { task, t });
  if (variant === "plain") {
    return /* @__PURE__ */ React.createElement(
      Item,
      {
        icon,
        title: task.title,
        suffix: branchText(task) || (task.repos ?? [])[0],
        trail: status,
        titleAttr: `${task.title} \xB7 ${t("action.detail")}`,
        onClick: onSelect,
        dataId: task.id,
        card
      }
    );
  }
  const actions = customActions !== void 0 ? customActions : isAccept || onAction === void 0 ? null : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    IconAction,
    {
      ui,
      label: t("action.accept"),
      icon: /* @__PURE__ */ React.createElement(IconBadgeCheck, null),
      disabled: busy || task.selectable !== true,
      onClick: (event) => {
        event.stopPropagation();
        onAction("accept");
      }
    }
  ), /* @__PURE__ */ React.createElement(
    IconAction,
    {
      ui,
      label: task.deletable === true ? t("action.delete") : t("action.deleteDisabled"),
      icon: task.deletable === true ? /* @__PURE__ */ React.createElement(IconTrash, null) : /* @__PURE__ */ React.createElement(IconTrashOff, null),
      disabled: busy || task.deletable !== true,
      tone: "danger",
      onClick: (event) => {
        event.stopPropagation();
        onAction("delete");
      }
    }
  ));
  return /* @__PURE__ */ React.createElement(
    Item,
    {
      icon,
      title: task.title,
      titleAttr: task.title,
      suffix: isAccept ? void 0 : branchText(task),
      card,
      trail: /* @__PURE__ */ React.createElement("div", { className: ui_default.trailSwap }, /* @__PURE__ */ React.createElement("span", { className: ui_default.trailStatus }, status), /* @__PURE__ */ React.createElement("span", { className: ui_default.trailActions }, picking ? null : actions)),
      selected,
      onClick: onSelect
    }
  );
}

// src/client/panel/Tasks.tsx
var import_react3 = require("react");
function Tasks({ data, t, call, sessionId, focus, reload, ui, openDiff }) {
  const [picked, setPicked] = (0, import_react3.useState)(null);
  const [diff, setDiff] = (0, import_react3.useState)(null);
  const [pickTick, setPickTick] = (0, import_react3.useState)(0);
  const [mode, setMode] = (0, import_react3.useState)(null);
  const [scope, setScope] = (0, import_react3.useState)("dev");
  const [chosen, setChosen] = (0, import_react3.useState)([]);
  const [busy, setBusy] = (0, import_react3.useState)(false);
  const tasks = data.tasks ?? [];
  const schedules = data.schedules ?? [];
  const newest = (a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  const dev = tasks.filter((task) => task.kind !== "accept").sort((a, b) => openTaskOrder(a.status) - openTaskOrder(b.status) || newest(a, b));
  const accept = tasks.filter((task) => task.kind === "accept").sort((a, b) => (a.status === "accepting" ? 0 : 1) - (b.status === "accepting" ? 0 : 1) || newest(a, b));
  const pickedId = picked?.kind === "task" ? picked.task.id : picked?.schedule.id ?? null;
  const pickedTask = picked?.kind === "task" ? tasks.find((task) => task.id === picked.task.id) ?? picked.task : null;
  const pickedSchedule = picked?.kind === "schedule" ? schedules.find((item) => item.id === picked.schedule.id) ?? picked.schedule : null;
  (0, import_react3.useEffect)(() => {
    setDiff(null);
    if (!pickedTask || pickedTask.kind === "accept") return void 0;
    let alive = true;
    call("task-diff", { sessionId, taskId: pickedTask.id }).then((value) => {
      if (alive) setDiff(value ?? null);
    }).catch(() => {
      if (alive) setDiff(null);
    });
    return () => {
      alive = false;
    };
  }, [pickedTask?.id, pickedTask?.kind, sessionId, call]);
  (0, import_react3.useEffect)(() => {
    if (!focus) return;
    const task = (data.tasks ?? []).find((item) => item.id === focus.id);
    if (task) pickTask(task);
  }, [focus?.tick, data]);
  const judgeMany = async (batch, targets, result = "accepted") => {
    if (busy || targets.length === 0) return;
    setBusy(true);
    try {
      for (const target of targets) {
        await call("accept-task", { sessionId, id: batch.id, taskId: target.id, result });
      }
      await reload();
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };
  const pickTask = (task) => {
    const full = tasks.find((item) => item.id === task.id) ?? task;
    setPicked({ kind: "task", task: full });
    setPickTick((value) => value + 1);
  };
  const pickSchedule = (schedule) => {
    setPicked({ kind: "schedule", schedule });
    setPickTick((value) => value + 1);
  };
  const run = async (endpoint, payload) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await call(endpoint, { sessionId, ...payload });
      const warnings = result?.deleteWarnings ?? [];
      if (warnings.length > 0) notify(warnings.join("\uFF1B"));
      setMode(null);
      setChosen([]);
      await reload();
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };
  const startMode = (next, at = "dev") => {
    setMode(next);
    setScope(at);
    setChosen([]);
  };
  const canPick = (id, at = scope) => {
    if (mode === "accept") return tasks.find((task) => task.id === id)?.selectable === true;
    if (at === "schedule") return true;
    if (at === "accept") return tasks.find((task) => task.id === id)?.status !== "accepting";
    return tasks.find((task) => task.id === id)?.deletable === true;
  };
  const togglePick = (id, at = scope) => {
    if (!canPick(id, at)) {
      notify(mode === "accept" ? t("note.notSelectable") : t("note.notDeletable"));
      return;
    }
    setChosen((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  };
  const confirmBatch = () => {
    if (chosen.length === 0) return;
    if (mode === "accept") {
      void run("accept-start", { id: `b-${Date.now().toString(36)}`, taskIds: chosen });
      return;
    }
    if (scope === "schedule") {
      void run("schedule-delete", { ids: chosen });
      return;
    }
    if (scope === "accept") {
      void run("accept-delete", { ids: chosen });
      return;
    }
    void run("task-delete", { ids: chosen });
  };
  const judgeBatch = pickedTask !== null && pickedTask.kind !== "accept" && typeof pickedTask.batchId === "string" ? tasks.find((task) => task.id === pickedTask.batchId && task.status === "accepting") : void 0;
  const [searchAt, setSearchAt] = (0, import_react3.useState)(null);
  const [searchClosing, setSearchClosing] = (0, import_react3.useState)(false);
  const [query, setQuery] = (0, import_react3.useState)("");
  const needle = query.trim().toLowerCase();
  const matches = (task) => {
    if (needle === "") return true;
    const branches = Object.values(task.slots ?? {}).map((slot) => slot.branch ?? "");
    return [task.title ?? "", ...branches, ...task.repos ?? []].some((text) => String(text).toLowerCase().includes(needle));
  };
  const devShown = dev.filter(matches);
  const acceptShown = accept.filter(matches);
  const closeSearch = () => {
    setSearchClosing(true);
    window.setTimeout(() => {
      setSearchAt(null);
      setQuery("");
      setSearchClosing(false);
    }, 140);
  };
  const searchRow = () => searchAt !== null ? /* @__PURE__ */ React.createElement("div", { className: `${ui_default.searchRow} ${searchClosing ? ui_default.searchRowClosing : ""}` }, /* @__PURE__ */ React.createElement("span", { className: ui_default.searchIcon }, IconSearch({ size: 16 })), /* @__PURE__ */ React.createElement(
    "input",
    {
      autoFocus: true,
      className: ui_default.searchField,
      value: query,
      placeholder: t("search.placeholder"),
      onChange: (event) => setQuery(event.target.value),
      onKeyDown: (event) => {
        if (event.key === "Escape") closeSearch();
      }
    }
  ), /* @__PURE__ */ React.createElement("button", { type: "button", className: ui_default.searchClose, "aria-label": t("action.clear"), onClick: closeSearch }, IconClose({ size: 16 }))) : void 0;
  const barActions = (at, pickable) => {
    const deleting = mode === "delete" && scope === at;
    const accepting = mode === "accept" && scope === at;
    const barCount = deleting || accepting ? chosen.length : 0;
    const active = deleting || accepting;
    const hint = active ? `${t("note.selected")} ${barCount}` : "";
    return /* @__PURE__ */ React.createElement(React.Fragment, null, hint === "" ? null : /* @__PURE__ */ React.createElement("span", { className: ui_default.tailText }, hint), active ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(IconAction, { ui, label: t("action.cancel"), icon: /* @__PURE__ */ React.createElement(IconCancel, null), onClick: () => {
      setMode(null);
      setChosen([]);
    } }), /* @__PURE__ */ React.createElement(IconAction, { ui, label: t("action.selectAll"), icon: /* @__PURE__ */ React.createElement(IconSelectAll, null), onClick: () => setChosen(pickable) }), /* @__PURE__ */ React.createElement(
      IconAction,
      {
        ui,
        label: busy ? deleting ? t("action.deleting") : t("action.working") : `${deleting ? t("action.batchDelete") : t("action.accept")} ${barCount}`,
        icon: deleting ? /* @__PURE__ */ React.createElement(IconTrash, null) : /* @__PURE__ */ React.createElement(IconBadgeCheck, null),
        disabled: busy || barCount === 0,
        tone: deleting ? "danger" : "primary",
        onClick: confirmBatch
      }
    )) : /* @__PURE__ */ React.createElement(React.Fragment, null, at === "dev" ? /* @__PURE__ */ React.createElement(IconAction, { ui, label: t("action.accept"), icon: /* @__PURE__ */ React.createElement(IconBadgeCheck, null), onClick: () => startMode("accept", "dev") }) : null, /* @__PURE__ */ React.createElement(IconAction, { ui, label: t("action.batchDelete"), icon: /* @__PURE__ */ React.createElement(IconTrash, null), onClick: () => startMode("delete", at) })));
  };
  const chrome = (at, actions) => searchAt === at ? { header: searchRow() } : {
    actions: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(IconAction, { ui, label: t("action.search"), icon: /* @__PURE__ */ React.createElement(IconSearch, null), onClick: () => {
      setQuery("");
      setSearchClosing(false);
      setSearchAt(at);
    } }), actions)
  };
  const panes = [
    {
      key: "schedule",
      title: t("section.scheduleTasks"),
      count: schedules.length,
      ...chrome(
        "schedule",
        /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: ui_default.headStatus }, /* @__PURE__ */ React.createElement(
          Status,
          {
            tone: "ok",
            label: `${t("fact.concurrency")} ${data.counts.activeAgents}`
          }
        )), barActions("schedule", schedules.map((schedule) => schedule.id)))
      ),
      content: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
        SchedulePane,
        {
          schedules,
          t,
          ui,
          busy,
          pickedId,
          mode: scope === "schedule" ? mode : null,
          chosen,
          onPick: pickSchedule,
          onToggle: (id) => togglePick(id, "schedule"),
          onDelete: (id) => {
            void run("schedule-delete", { ids: [id] });
          }
        }
      ))
    },
    {
      key: "dev",
      title: t("section.devTasks"),
      count: dev.length,
      ...chrome("dev", barActions("dev", dev.filter((task) => task.deletable === true).map((task) => task.id))),
      content: /* @__PURE__ */ React.createElement(React.Fragment, null, dev.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("section.emptyDev") }) : devShown.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("search.empty") }) : /* @__PURE__ */ React.createElement(
        VirtualList,
        {
          items: devShown,
          rowHeight: 38,
          getKey: (task) => task.id,
          render: (task) => /* @__PURE__ */ React.createElement(
            TaskItem,
            {
              task,
              t,
              variant: "dev",
              mode: scope === "dev" ? mode : null,
              pickable: canPick(task.id, "dev"),
              picked: mode === "delete" && scope === "dev" ? chosen.includes(task.id) : void 0,
              selected: pickedTask?.id === task.id,
              onSelect: () => mode === null ? pickTask(task) : togglePick(task.id, "dev"),
              ui,
              busy,
              onAction: mode === null ? (action) => {
                if (action === "delete") void run("task-delete", { ids: [task.id] });
                else void run("accept-start", { id: `b-${Date.now().toString(36)}`, taskIds: [task.id] });
              } : void 0
            }
          )
        }
      ))
    },
    {
      key: "accept",
      title: t("section.acceptTasks"),
      count: accept.length,
      ...chrome("accept", barActions("accept", accept.filter((batch) => batch.status !== "accepting").map((batch) => batch.id))),
      content: /* @__PURE__ */ React.createElement(React.Fragment, null, accept.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("section.emptyAccept") }) : acceptShown.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("search.empty") }) : /* @__PURE__ */ React.createElement(
        VirtualList,
        {
          items: acceptShown,
          rowHeight: 38,
          getKey: (batch) => batch.id,
          render: (batch) => /* @__PURE__ */ React.createElement(
            TaskItem,
            {
              task: batch,
              t,
              variant: "accept",
              ui,
              busy,
              contained: containedTasks(tasks, batch),
              selected: pickedTask?.id === batch.id,
              onSelect: () => mode === null ? pickTask(batch) : togglePick(batch.id, "accept"),
              mode: scope === "accept" ? mode : null,
              pickable: canPick(batch.id, "accept"),
              picked: mode === "delete" && scope === "accept" ? chosen.includes(batch.id) : void 0,
              actions: mode === null ? /* @__PURE__ */ React.createElement(
                IconAction,
                {
                  ui,
                  label: t("action.deleteBatch"),
                  icon: /* @__PURE__ */ React.createElement(IconTrash, null),
                  tone: "danger",
                  disabled: busy || batch.status === "accepting",
                  onClick: (event) => {
                    event.stopPropagation();
                    void run("accept-delete", { ids: [batch.id] });
                  }
                }
              ) : void 0
            }
          )
        }
      ))
    },
    {
      key: "detail",
      title: t("action.detail"),
      content: pickedTask ? /* @__PURE__ */ React.createElement(
        DetailPane,
        {
          task: pickedTask,
          diff,
          t,
          ui,
          busy,
          onPick: pickTask,
          contained: pickedTask.kind === "accept" ? containedTasks(tasks, pickedTask) : void 0,
          onAction: (action) => {
            const endpoint = { pause: "task-pause", resume: "task-resume", stop: "task-stop", merge: "task-merge", delete: "task-delete" }[action];
            if (action === "delete") void run("task-delete", { ids: [pickedTask.id] });
            else void run(endpoint, { taskId: pickedTask.id });
          },
          onJudgeTask: judgeBatch === void 0 ? void 0 : (target, result) => {
            void run("accept-task", { id: judgeBatch.id, taskId: target.id, result });
          },
          onJudgeAll: pickedTask.kind === "accept" && pickedTask.status === "accepting" ? (targets, result) => {
            void judgeMany(pickedTask, targets, result);
          } : void 0,
          onDeleteBatch: pickedTask.kind === "accept" ? () => {
            void run("accept-delete", { ids: [pickedTask.id] });
          } : void 0,
          onOpenDiff: (index) => openDiff?.(pickedTask.id, pickedTask.title, index)
        }
      ) : pickedSchedule ? /* @__PURE__ */ React.createElement(ScheduleDetail, { schedule: pickedSchedule, t, tasks, ui, busy, onPick: pickTask }) : /* @__PURE__ */ React.createElement(Empty, { text: t("section.emptyDetail") })
    }
  ];
  return /* @__PURE__ */ React.createElement(SplitGroup, { panes, expandKey: "detail", expandSignal: pickTick });
}
function SchedulePane({
  schedules,
  t,
  ui,
  busy,
  pickedId,
  mode,
  chosen,
  onPick,
  onToggle,
  onDelete
}) {
  if (schedules.length === 0) return /* @__PURE__ */ React.createElement(Empty, { text: t("section.emptySchedule") });
  const picking = mode === "delete";
  return /* @__PURE__ */ React.createElement(React.Fragment, null, [...schedules].sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))).map((schedule) => {
    const target = schedule.slots?.[0];
    const icon = picking ? /* @__PURE__ */ React.createElement("span", { className: `${ui_default.check} ${chosen.includes(schedule.id) ? ui_default.checkOn : ""}` }, chosen.includes(schedule.id) ? /* @__PURE__ */ React.createElement(IconCheck, { size: 12 }) : null) : /* @__PURE__ */ React.createElement(IconSchedule, null);
    return /* @__PURE__ */ React.createElement(
      Item,
      {
        key: schedule.id,
        icon,
        title: schedule.title,
        titleAttr: schedule.title,
        suffix: [
          schedule.baseGroup,
          target ? [target.repo, target.number].filter(Boolean).join("/") : void 0
        ].filter(Boolean).join("\u3000") || void 0,
        trail: /* @__PURE__ */ React.createElement("span", { className: ui_default.trailSwap }, /* @__PURE__ */ React.createElement("span", { className: ui_default.trailStatus }, /* @__PURE__ */ React.createElement(Status, { tone: toneOf(schedule.status), label: statusText(t, schedule.status) })), picking ? null : /* @__PURE__ */ React.createElement("span", { className: ui_default.trailActions }, /* @__PURE__ */ React.createElement(
          IconAction,
          {
            ui,
            label: t("action.deleteBatch"),
            icon: /* @__PURE__ */ React.createElement(IconTrash, null),
            tone: "danger",
            disabled: busy,
            onClick: (event) => {
              event.stopPropagation();
              onDelete(schedule.id);
            }
          }
        ))),
        selected: pickedId === schedule.id,
        onClick: () => picking ? onToggle(schedule.id) : onPick(schedule),
        card: /* @__PURE__ */ React.createElement(ScheduleCard, { schedule, t })
      }
    );
  }));
}
function containedTasks(tasks, batch) {
  const ids = batch.taskIds ?? [];
  const fromIds = ids.map((id) => tasks.find((task) => task.kind !== "accept" && task.id === id)).filter((task) => task !== void 0);
  const rows = fromIds.length > 0 ? fromIds : tasks.filter((task) => task.kind !== "accept" && task.batchId === batch.id);
  return rows.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
}
function kv(label, value) {
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.kvRow }, /* @__PURE__ */ React.createElement("span", { className: ui_default.kvLabel }, label), /* @__PURE__ */ React.createElement("span", { className: ui_default.kvValue }, value));
}
function FileList({
  files,
  t,
  ui,
  onOpen
}) {
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.fileList }, files.map((file, index) => /* @__PURE__ */ React.createElement(
    FileRow,
    {
      key: `${file.repo}:${file.path}`,
      file,
      t,
      ui,
      onOpen: onOpen === void 0 ? void 0 : () => onOpen(index)
    }
  )));
}
function FileRow({
  file,
  t,
  ui,
  onOpen
}) {
  const ref = (0, import_react3.useRef)(null);
  const row = /* @__PURE__ */ React.createElement(
    "button",
    {
      ref,
      type: "button",
      className: `${ui_default.fileRow} ${onOpen === void 0 ? "" : ui_default.fileRowAction}`,
      onClick: () => onOpen?.()
    },
    /* @__PURE__ */ React.createElement("span", { className: ui_default.filePath }, file.binary ? `${file.path}\uFF08binary\uFF09` : file.path),
    /* @__PURE__ */ React.createElement("span", { className: ui_default.fileStats }, /* @__PURE__ */ React.createElement("span", { className: ui_default.fileAdd }, `+${file.added}`), /* @__PURE__ */ React.createElement("span", { className: ui_default.fileDel }, `-${file.deleted}`))
  );
  if (ui?.HoverCard !== void 0) {
    const Card = ui.HoverCard;
    return /* @__PURE__ */ React.createElement(
      Card,
      {
        variant: "preview",
        widthAnchorRef: ref,
        openDelayMs: 500,
        anchor: row,
        content: /* @__PURE__ */ React.createElement(DiffPreview, { file, t })
      }
    );
  }
  return row;
}
function DetailPane({ task, diff, t, ui, contained, onPick, onAction, onJudgeTask, onJudgeAll, onDeleteBatch, busy, onOpenDiff }) {
  const files = diff?.files ?? [];
  const entries = Object.entries(task.bases ?? {});
  const base = entries.length > 0 ? entries.map(([repo, branch]) => `${repo} ${branch}`).join("\u3000") : task.base ?? "\u2014";
  const isBatch = task.kind === "accept";
  const deps = task.dependsOn ?? [];
  const passedCount = (contained ?? []).filter((row) => row.status === "accepted" || row.acceptance === "accepted").length;
  const judging = isBatch && task.status === "accepting" && contained !== void 0 && contained.length > 0;
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.detail }, /* @__PURE__ */ React.createElement("div", { className: ui_default.detailHead }, /* @__PURE__ */ React.createElement("span", { className: ui_default.detailHeadIcon }, isBatch ? /* @__PURE__ */ React.createElement(IconAcceptTask, null) : /* @__PURE__ */ React.createElement(IconDevTask, null)), /* @__PURE__ */ React.createElement("span", { className: ui_default.detailHeadTitle, title: task.title }, task.title), /* @__PURE__ */ React.createElement(Status, { tone: toneOf(task.status), label: statusText(t, task.status) }), onAction === void 0 && onJudgeTask === void 0 && onJudgeAll === void 0 ? null : /* @__PURE__ */ React.createElement("span", { className: ui_default.detailActions }, onDeleteBatch === void 0 ? null : /* @__PURE__ */ React.createElement(
    IconAction,
    {
      ui,
      label: t("action.deleteBatch"),
      icon: /* @__PURE__ */ React.createElement(IconTrash, null),
      tone: "danger",
      disabled: busy,
      onClick: onDeleteBatch
    }
  ), judging && onJudgeAll !== void 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    IconAction,
    {
      ui,
      label: t("action.failAll"),
      icon: /* @__PURE__ */ React.createElement(IconCircleX, null),
      disabled: busy,
      onClick: () => onJudgeAll(contained ?? [], "rejected")
    }
  ), /* @__PURE__ */ React.createElement(
    IconAction,
    {
      ui,
      label: t("action.passAll"),
      icon: /* @__PURE__ */ React.createElement(IconCircleCheck, null),
      disabled: busy,
      onClick: () => onJudgeAll(contained ?? [], "accepted")
    }
  )) : null, isBatch || onJudgeTask === void 0 ? null : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    IconAction,
    {
      ui,
      label: t("action.fail"),
      icon: /* @__PURE__ */ React.createElement(IconCircleX, null),
      disabled: busy,
      onClick: () => onJudgeTask(task, "rejected")
    }
  ), /* @__PURE__ */ React.createElement(
    IconAction,
    {
      ui,
      label: t("action.pass"),
      icon: /* @__PURE__ */ React.createElement(IconCircleCheck, null),
      disabled: busy,
      onClick: () => onJudgeTask(task, "accepted")
    }
  )), actionsFor(task, isBatch, t, ui, onAction, busy))), task.warnings && task.warnings.length > 0 ? /* @__PURE__ */ React.createElement(Alert, { items: task.warnings }) : null, /* @__PURE__ */ React.createElement("div", { className: ui_default.kvGrid }, kv(t("fact.slot"), slotText(task) || "\u2014"), kv(t("fact.branch"), Object.values(task.slots ?? {})[0]?.branch || "\u2014"), kv(t("fact.base"), base), kv(t("fact.usage"), usageText(task.usage) || "\u2014"), !isBatch ? kv(t("fact.model"), modelText(task, t) || "\u2014") : null, !isBatch ? kv(t("fact.duration"), durationText(task.durationMs, t) || "\u2014") : null, kv(t("fact.createdAt"), timeText(task.createdAt, t) || "\u2014"), task.pausedAt ? kv(t("fact.paused"), task.pausedAt) : null, task.stoppedAt ? kv(t("fact.stopped"), task.stoppedAt) : null, isBatch && contained && contained.length > 0 ? kv(t("section.devTasks"), String(contained.length)) : null, !isBatch && deps.length > 0 ? kv(t("fact.depends"), String(deps.length)) : null, files.length > 0 ? kv(t("fact.changeFiles"), String(files.length)) : null), isBatch && contained && contained.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: ui_default.detailProgress }, /* @__PURE__ */ React.createElement("span", { className: ui_default.detailBar, "data-done": passedCount >= contained.length ? "true" : void 0 }, /* @__PURE__ */ React.createElement(
    "span",
    {
      className: ui_default.barFill,
      style: { width: `${contained.length > 0 ? Math.round(passedCount / contained.length * 100) : 0}%` }
    }
  )), /* @__PURE__ */ React.createElement("span", { className: ui_default.progressText }, `${passedCount}/${contained.length}`)) : null, isBatch && contained && contained.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: ui_default.detailList }, contained.map((child) => /* @__PURE__ */ React.createElement(
    TaskItem,
    {
      key: child.id,
      task: child,
      t,
      ui,
      busy,
      variant: "dev",
      selected: false,
      onSelect: () => onPick?.(child),
      onAction: void 0,
      actions: judging ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
        IconAction,
        {
          ui,
          label: t("action.fail"),
          icon: /* @__PURE__ */ React.createElement(IconCircleX, null),
          disabled: busy,
          onClick: (event) => {
            event.stopPropagation();
            onJudgeTask?.(child, "rejected");
          }
        }
      ), /* @__PURE__ */ React.createElement(
        IconAction,
        {
          ui,
          label: t("action.pass"),
          icon: /* @__PURE__ */ React.createElement(IconCircleCheck, null),
          disabled: busy,
          onClick: (event) => {
            event.stopPropagation();
            onJudgeTask?.(child, "accepted");
          }
        }
      )) : void 0
    }
  ))) : null, !isBatch && deps.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: ui_default.detailList }, deps.map((dep) => /* @__PURE__ */ React.createElement(
    Item,
    {
      key: dep.id,
      icon: /* @__PURE__ */ React.createElement(IconDevTask, null),
      title: dep.title,
      titleAttr: dep.title,
      suffix: dep.merged ? t("fact.merged") : t("fact.notMerged"),
      trail: /* @__PURE__ */ React.createElement(Status, { tone: toneOf(dep.status), label: statusText(t, dep.status) }),
      onClick: onPick ? () => onPick(dep) : void 0
    }
  ))) : null, files.length > 0 ? /* @__PURE__ */ React.createElement(FileList, { files, t, ui, onOpen: onOpenDiff }) : null);
}
function actionsFor(task, isBatch, t, ui, onAction, busy) {
  if (onAction === void 0 || isBatch) return null;
  const buttons = [];
  if (task.pausedAt) buttons.push({ key: "resume", label: t("action.resume"), icon: /* @__PURE__ */ React.createElement(IconPlay, null) });
  else if (task.status === "developing") buttons.push({ key: "pause", label: t("action.pause"), icon: /* @__PURE__ */ React.createElement(IconPause, null) });
  if (task.status === "developing" || task.pausedAt) buttons.push({ key: "stop", label: t("action.stop"), icon: /* @__PURE__ */ React.createElement(IconStop, null) });
  if (task.status === "pending-merge") buttons.push({ key: "merge", label: t("action.merge"), icon: /* @__PURE__ */ React.createElement(IconMerge, null) });
  if (task.deletable) buttons.push({ key: "delete", label: t("action.delete"), icon: /* @__PURE__ */ React.createElement(IconTrash, null), tone: "danger" });
  if (buttons.length === 0) return null;
  return buttons.map((button) => /* @__PURE__ */ React.createElement(
    IconAction,
    {
      key: button.key,
      ui,
      label: button.label,
      icon: button.icon,
      tone: button.tone,
      disabled: busy === true,
      onClick: () => onAction(button.key)
    }
  ));
}
function ScheduleDetail({ schedule, t, tasks, ui, busy, onPick }) {
  const owned = (schedule.taskIds ?? []).map((id) => tasks.find((task) => task.id === id && task.kind !== "accept")).filter((task) => task !== void 0 && task !== null);
  const target = schedule.slots?.[0];
  const slots = (schedule.slots ?? []).map((slot) => [slot.repo, slot.number].filter(Boolean).join("/")).filter((value) => value !== "");
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.detail }, /* @__PURE__ */ React.createElement("div", { className: ui_default.detailHead }, /* @__PURE__ */ React.createElement("span", { className: ui_default.detailHeadIcon }, /* @__PURE__ */ React.createElement(IconSchedule, null)), /* @__PURE__ */ React.createElement("span", { className: ui_default.detailHeadTitle, title: schedule.title }, schedule.title), /* @__PURE__ */ React.createElement(Status, { tone: toneOf(schedule.status), label: statusText(t, schedule.status) })), /* @__PURE__ */ React.createElement("div", { className: ui_default.kvGrid }, kv(t("fact.base"), schedule.base ?? schedule.baseGroup ?? "\u2014"), kv(t("fact.slot"), slots.join("\u3000") || (target ? [target.repo, target.number].filter(Boolean).join("/") : "\u2014")), kv(t("fact.taskCount"), `${schedule.taskIds.length}`), kv(t("fact.usage"), usageText(schedule.usage) || "\u2014"), kv(t("fact.createdAt"), timeText(schedule.createdAt, t) || "\u2014")), owned.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: ui_default.detailList }, owned.map((task) => /* @__PURE__ */ React.createElement(
    TaskItem,
    {
      key: task.id,
      task,
      t,
      ui,
      busy,
      variant: "dev",
      selected: false,
      onSelect: () => onPick?.(task)
    }
  ))) : null);
}

// src/client/panel/Slots.tsx
function Slots({ data, t }) {
  const repos = data.repos ?? [];
  const tasks = new Map((data.tasks ?? []).map((task) => [task.id, task]));
  if (repos.length === 0) return /* @__PURE__ */ React.createElement(Empty, { text: t("slots.empty") });
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.group, style: { overflow: "hidden" } }, /* @__PURE__ */ React.createElement(
    SplitGroup,
    {
      panes: repos.map((repo) => {
        const used = repo.devSlots.filter((slot) => slot.taskId).length;
        const branch = repo.branch ?? repo.defaultBranch ?? "";
        return {
          key: `repo:${repo.name}`,
          title: repo.name,
          count: used,
          actions: /* @__PURE__ */ React.createElement("span", { className: ui_default.suffix }, branch, repo.dirty ? ` \xB7 ${t("metric.dirtyBases")}` : ""),
          content: /* @__PURE__ */ React.createElement(React.Fragment, null, repo.devSlots.map((slot) => {
            const task = slot.taskId ? tasks.get(slot.taskId) : void 0;
            return /* @__PURE__ */ React.createElement(
              Item,
              {
                key: `dev:${slot.number}`,
                icon: /* @__PURE__ */ React.createElement(IconDevTask, null),
                title: task ? task.title : t("status.idle"),
                titleAttr: task ? task.title : void 0,
                suffix: slot.branch ?? task?.repos?.[0],
                trail: task ? /* @__PURE__ */ React.createElement(Status, { tone: toneOf(task.status), label: statusText(t, task.status) }) : /* @__PURE__ */ React.createElement("span", { className: ui_default.suffix }, slot.number)
              }
            );
          }), acceptRows(repo, tasks, t), repo.devSlots.length === 0 && !(repo.acceptSlots ?? []).length ? /* @__PURE__ */ React.createElement(Empty, { text: t("slots.emptyRepo") }) : null)
        };
      })
    }
  ));
}
function acceptRows(repo, tasks, t) {
  const slots = repo.acceptSlots ?? [];
  if (slots.length === 0) {
    return /* @__PURE__ */ React.createElement(
      Item,
      {
        key: "accept",
        icon: /* @__PURE__ */ React.createElement(IconAcceptTask, null),
        title: /* @__PURE__ */ React.createElement("span", { className: ui_default.itemHint }, t("status.none")),
        suffix: t("slots.accept"),
        trail: /* @__PURE__ */ React.createElement(Status, { tone: "idle", label: t("status.none") })
      }
    );
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, slots.map((slot) => {
    const batch = slot.batchId ? tasks.get(slot.batchId) : void 0;
    return /* @__PURE__ */ React.createElement(
      Item,
      {
        key: `accept:${slot.number}`,
        icon: /* @__PURE__ */ React.createElement(IconAcceptTask, null),
        title: batch ? batch.title : t("slots.acceptFree"),
        titleAttr: batch ? batch.title : void 0,
        suffix: `${slot.number}\u3000:${slot.port ?? "\u2014"}`,
        trail: batch ? /* @__PURE__ */ React.createElement(Status, { tone: toneOf(batch.status), label: statusText(t, batch.status) }) : /* @__PURE__ */ React.createElement(Status, { tone: "idle", label: t("status.idle") })
      }
    );
  }));
}

// src/client/panel/Bases.tsx
var LOCATION = {
  root: { key: "bases.root", tone: "idle" },
  slot: { key: "bases.slot", tone: "idle" },
  busy: { key: "bases.busy", tone: "warn" },
  missing: { key: "bases.missing", tone: "err" },
  none: { key: "bases.none", tone: "idle" }
};
function Bases({ data, t }) {
  const groups = data.baseGroups ?? [];
  if (groups.length === 0) return /* @__PURE__ */ React.createElement(Empty, { text: t("bases.empty") });
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.group, style: { overflow: "hidden" } }, /* @__PURE__ */ React.createElement(
    SplitGroup,
    {
      panes: groups.map((group) => ({
        key: `group:${group.number}`,
        title: groupTitle(group),
        count: group.repos.length,
        content: group.repos.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("bases.emptyGroup") }) : group.repos.map((row) => memberRow(row, t))
      }))
    }
  ));
}
function memberRow(row, t) {
  const state = LOCATION[row.location] ?? LOCATION.none;
  return /* @__PURE__ */ React.createElement(
    Item,
    {
      key: `${row.repo}:${row.branch}:${row.id}`,
      icon: /* @__PURE__ */ React.createElement(IconRepo, null),
      title: row.repo,
      titleAttr: `${row.repo} ${row.branch}`,
      suffix: row.branch,
      trail: /* @__PURE__ */ React.createElement(Status, { tone: state.tone, label: t(state.key) })
    }
  );
}
function groupTitle(group) {
  return `${group.number} ${group.label}`;
}
var BASE_ROW_HINT = ui_default.item;

// src/client/focus-store.ts
var EVENT = "dev-flow:focus-task";
var pending = "";
function requestFocus(taskId) {
  if (taskId === "") return;
  pending = taskId;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: taskId }));
}
function takeFocus() {
  const id = pending;
  pending = "";
  return id;
}
function onFocus(handler) {
  const listener = (event) => {
    const id = event.detail;
    if (typeof id === "string" && id !== "") handler(id);
  };
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

// src/client/panel/Panel.tsx
var lastSnapshot = /* @__PURE__ */ new Map();
var PAGES = ["overview", "tasks", "slots", "bases"];
function textOf(value) {
  return value instanceof Error ? value.message : String(value);
}
function stamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function Panel({ sessionId, call, t, ui, openDiff }) {
  const [page, setPage] = (0, import_react4.useState)("overview");
  const [focus, setFocus] = (0, import_react4.useState)(null);
  const cached = lastSnapshot.get(sessionId ?? "");
  const [data, setData] = (0, import_react4.useState)(cached?.data ?? null);
  const [error, setError] = (0, import_react4.useState)("");
  const [at, setAt] = (0, import_react4.useState)(() => cached?.at ?? /* @__PURE__ */ new Date());
  const alive = (0, import_react4.useRef)(true);
  (0, import_react4.useEffect)(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const root = (0, import_react4.useRef)(null);
  (0, import_react4.useEffect)(() => {
    const node = root.current;
    if (!node) return;
    const onCapture = (event) => {
      const target = event.target;
      const row = target?.closest?.("[data-task-id]");
      if (!row) return;
      const id = row.getAttribute("data-task-id");
      if (!id) return;
      setFocus({ id, tick: Date.now() });
      setPage("tasks");
    };
    node.addEventListener("click", onCapture, true);
    return () => node.removeEventListener("click", onCapture, true);
  }, []);
  const load = (failure) => call("snapshot", { sessionId }).then((value) => {
    if (!alive.current) return;
    const snapshot = normalizeSnapshot(value);
    const now = /* @__PURE__ */ new Date();
    lastSnapshot.set(sessionId ?? "", { data: snapshot, at: now });
    setData(snapshot);
    setAt(now);
    setError(failure ? textOf(failure) : snapshot?.problem ?? "");
  }).catch((reason) => {
    if (alive.current) setError(textOf(reason));
  });
  const reload = () => load();
  (0, import_react4.useEffect)(() => {
    const focusTask = (id) => {
      setPage("tasks");
      setFocus({ id, tick: Date.now() });
      void load();
    };
    const pending2 = takeFocus();
    if (pending2 !== "") focusTask(pending2);
    const off = onFocus(focusTask);
    const onRefresh = () => {
      void load();
    };
    window.addEventListener("dev-flow:refresh", onRefresh);
    return () => {
      off();
      window.removeEventListener("dev-flow:refresh", onRefresh);
    };
  }, []);
  (0, import_react4.useEffect)(() => {
    const hit = lastSnapshot.get(sessionId ?? "");
    if (hit !== void 0) {
      setData(hit.data);
      setAt(hit.at);
    }
    void load();
  }, [sessionId]);
  return /* @__PURE__ */ React.createElement(Boundary, null, /* @__PURE__ */ React.createElement("div", { className: ui_default.pane, ref: root }, /* @__PURE__ */ React.createElement(Toaster, null), /* @__PURE__ */ React.createElement("div", { className: ui_default.head }, PAGES.map((id) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: id,
      type: "button",
      className: id === page ? ui_default.tabOn : ui_default.tab,
      "aria-current": id === page,
      onClick: () => setPage(id)
    },
    t(`page.${id}`)
  )), /* @__PURE__ */ React.createElement("span", { className: ui_default.stamp }, stamp(at)), /* @__PURE__ */ React.createElement(IconAction, { ui, label: t("action.refresh"), icon: /* @__PURE__ */ React.createElement(IconRefresh, null), onClick: () => {
    void load();
  } })), error === "" ? null : /* @__PURE__ */ React.createElement("p", { className: ui_default.note, role: "status" }, error), data === null ? null : data.initialized === false ? /* @__PURE__ */ React.createElement(Empty, { text: t("empty.init") }) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: ui_default.page, hidden: page !== "overview" }, /* @__PURE__ */ React.createElement(Overview, { data, t, ui, onOpenTask: (task) => {
    setFocus({ id: task.id, tick: Date.now() });
    setPage("tasks");
  } })), /* @__PURE__ */ React.createElement("div", { className: ui_default.page, hidden: page !== "tasks" }, /* @__PURE__ */ React.createElement(Tasks, { data, t, call, sessionId, focus, reload, ui, openDiff })), /* @__PURE__ */ React.createElement("div", { className: ui_default.page, hidden: page !== "slots" }, /* @__PURE__ */ React.createElement(Slots, { data, t })), /* @__PURE__ */ React.createElement("div", { className: ui_default.page, hidden: page !== "bases" }, /* @__PURE__ */ React.createElement(Bases, { data, t })))));
}
function Overview({ data, t, ui, onOpenTask }) {
  const all2 = (data.tasks ?? []).filter((task) => isOpenTask(task.status)).sort((a, b) => openTaskOrder(a.status) - openTaskOrder(b.status));
  const projects = data.projects ?? [];
  const counts = data.counts;
  const [picked, setPicked] = (0, import_react4.useState)("");
  const project = projects.find((item) => item.name === picked);
  const tasks = project === void 0 ? all2 : all2.filter((task) => task.repos.includes(project.name));
  const groups = (data.baseGroups ?? []).filter((group) => (group.repos ?? []).some((row) => row.repo === project?.name));
  const scoped = project === void 0 ? counts : {
    projects: 1,
    activeTasks: tasks.length,
    baseGroups: groups.length,
    pending: project.stats?.devTasks?.pending ?? 0,
    dirtyBases: project.dirty ? 1 : 0
  };
  const metrics = [
    { key: "projects", label: t("nav.projects"), value: scoped.projects },
    { key: "tasks", label: t("metric.devTasks"), value: scoped.activeTasks },
    { key: "baseGroups", label: t("metric.baseGroups"), value: scoped.baseGroups },
    { key: "pending", label: t("status.pending-acceptance"), value: scoped.pending },
    { key: "dirty", label: t("metric.dirtyBases"), value: scoped.dirtyBases }
  ];
  return /* @__PURE__ */ React.createElement("div", { className: ui_default.group, style: { overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { className: ui_default.metrics }, metrics.map((metric) => /* @__PURE__ */ React.createElement("div", { key: metric.key, className: ui_default.metric }, /* @__PURE__ */ React.createElement("span", { className: ui_default.metricValue }, metric.value), /* @__PURE__ */ React.createElement("span", { className: ui_default.metricLabel }, metric.label)))), /* @__PURE__ */ React.createElement(
    SplitGroup,
    {
      panes: [
        {
          key: "open",
          title: t("section.open"),
          count: tasks.length,
          content: tasks.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("overview.noTasks") }) : tasks.map((task) => /* @__PURE__ */ React.createElement(TaskItem, { key: task.id, task, t, variant: "plain", onSelect: () => onOpenTask(task) }))
        },
        {
          key: "projects",
          title: t("nav.projects"),
          count: projects.length,
          actions: project === void 0 ? void 0 : /* @__PURE__ */ React.createElement(IconAction, { ui, label: t("overview.clearProject"), icon: /* @__PURE__ */ React.createElement(IconClose, null), onClick: () => setPicked("") }),
          content: projects.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: t("overview.noTasks") }) : projects.map((row) => /* @__PURE__ */ React.createElement(
            ProjectItem,
            {
              key: row.name,
              project: row,
              tasks: all2,
              picked: row.name === picked,
              onSelect: () => setPicked(row.name === picked ? "" : row.name),
              t
            }
          ))
        }
      ]
    }
  ));
}
var COUNT_ORDER = [
  { status: "developing", label: "status.developing" },
  { status: "waiting", label: "status.waiting" },
  { status: "pending-acceptance", label: "status.pending-acceptance" },
  { status: "pending-merge", label: "status.pending-merge" },
  { status: "failed", label: "status.failed", tone: "err" }
];
function ProjectItem({ project, tasks, t, picked, onSelect }) {
  const mine = tasks.filter((task) => task.repos.includes(project.name));
  const pairs = COUNT_ORDER.map((entry) => ({
    label: t(entry.label),
    value: mine.filter((task) => task.status === entry.status).length,
    tone: entry.tone
  }));
  return /* @__PURE__ */ React.createElement(
    Item,
    {
      icon: /* @__PURE__ */ React.createElement(IconRepo, null),
      title: project.name,
      titleAttr: project.path ?? project.name,
      trail: /* @__PURE__ */ React.createElement(Pairs, { items: pairs }),
      onClick: onSelect,
      selected: picked
    }
  );
}

// src/client/TurnTailCard.tsx
var React4 = __toESM(require("react"), 1);

// src/client/ToolCard.tsx
var React3 = __toESM(require("react"), 1);
var import_react5 = require("react");

// src/client/tool-store.ts
var latest = /* @__PURE__ */ new Map();
var KEEP = 40;
function recordCard(sessionId, text) {
  if (sessionId === "" || text === "") return;
  latest.delete(sessionId);
  latest.set(sessionId, text);
  if (latest.size > KEEP) {
    const oldest = latest.keys().next();
    if (!oldest.done) latest.delete(oldest.value);
  }
}
function latestCard(sessionId) {
  if (sessionId === "") return "";
  return latest.get(sessionId) ?? "";
}

// src/client/tool-card.module.css
register("/* \u4F1A\u8BDD\u91CC\u7684\u4EFB\u52A1\u5361\uFF1A\u5B57\u6BB5\u4E0E\u6392\u7248\u7167\u300C\u4EFB\u52A1\u8BE6\u60C5\u300D\u5B50\u9762\u677F\uFF0C\u53EA\u7528\u4E3B\u9898 token\u3002 */\n\n.df-card-7d3a76 {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  margin: 4px 0;\n  padding: 8px 12px 10px;\n  border: 0.5px solid var(--dsw-alias-border-l2);\n  border-radius: var(--dsw-radius-md);\n  background: var(--dsw-alias-bg-layer-1);\n}\n\n.df-head-7d3a76 {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 2px 0 6px;\n  min-width: 0;\n}\n\n.df-icon-7d3a76 {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 18px;\n  height: 18px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-icon-7d3a76 svg { width: 16px; height: 16px; }\n\n.df-title-7d3a76 {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 13px;\n  line-height: 20px;\n  font-weight: 500;\n  color: var(--dsw-alias-label-primary);\n}\n\n.df-running-7d3a76 {\n  flex: none;\n  font-size: 12px;\n  line-height: 16px;\n  color: var(--dsw-alias-state-business-primary);\n}\n\n.df-kvGrid-7d3a76 {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  column-gap: 24px;\n}\n\n.df-kvRow-7d3a76 {\n  display: flex;\n  gap: 12px;\n  align-items: baseline;\n  min-height: 26px;\n  padding: 3px 0;\n  min-width: 0;\n}\n\n.df-kvLabel-7d3a76 {\n  flex: none;\n  width: 56px;\n  white-space: nowrap;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-kvValue-7d3a76 {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-children-7d3a76 {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  padding-top: 4px;\n}\n\n.df-child-7d3a76 {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 24px;\n  min-width: 0;\n}\n\n.df-childIcon-7d3a76 {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 18px;\n  height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-childIcon-7d3a76 svg { width: 16px; height: 16px; }\n\n.df-childTitle-7d3a76 {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-state-7d3a76 {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex: none;\n  font-size: 12px;\n  line-height: 16px;\n  color: var(--dsw-alias-label-tertiary);\n  white-space: nowrap;\n}\n\n.df-lamp-7d3a76 { width: 6px; height: 6px; border-radius: 50%; flex: none; }\n.df-lampOk-7d3a76 { background: var(--dsw-alias-state-success-primary); }\n.df-lampWarn-7d3a76 { background: var(--dsw-alias-state-warn-primary); }\n.df-lampErr-7d3a76 { background: var(--dsw-alias-state-error-primary); }\n.df-lampIdle-7d3a76 { background: var(--dsw-alias-label-tertiary); }\n\n.df-lampRun-7d3a76,\n.df-lampPulse-7d3a76 {\n  width: 7px;\n  height: 7px;\n  background: var(--dsw-alias-state-business-primary);\n  animation: cardBreathe 1.9s ease-in-out infinite;\n}\n\n.df-lampPulse-7d3a76 { background: var(--dsw-alias-state-warn-primary); }\n\n@keyframes cardBreathe {\n  0%, 100% { opacity: 1; }\n  50% { opacity: 0.45; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .df-lampRun-7d3a76,\n  .df-lampPulse-7d3a76 { animation: none; }\n}\n\n/* \u300C\u6539\u52A8 N \u4E2A\u6587\u4EF6\u300D\u6BB5\u843D\uFF1A\u4E0E\u8BE6\u60C5\u9762\u677F\u540C\u4E00\u7EC4\u6570\u503C\uFF0812px \u4E8C\u7EA7\u58A8\u8272 + \u7B49\u5BBD\u8DEF\u5F84 + \u7EA2\u7EFF\u884C\u6570\uFF09\u3002 */\n.df-sectionLabel-7d3a76 {\n  padding: 8px 0 2px;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.df-fileRow-7d3a76 {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  height: 24px;\n  min-width: 0;\n}\n\n.df-filePath-7d3a76 {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-family: var(--dsw-alias-font-mono, ui-monospace, monospace);\n  font-size: 11px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.df-fileAdd-7d3a76 {\n  flex: none;\n  font-size: 11px;\n  color: var(--dsw-alias-state-success-primary, #15803d);\n}\n\n.df-fileDel-7d3a76 {\n  flex: none;\n  font-size: 11px;\n  color: var(--dsw-alias-state-error-primary, #d1242f);\n}\n\n/* \u9996\u884C\u5C3E\u90E8\u7684\u8865\u5145\u8BF4\u660E\uFF08\u5982\u300C\u69FD\u4F4D\u5DF2\u91CA\u653E\uFF0C\u5206\u652F\u4FDD\u7559\u300D\uFF09\uFF0C\u5355\u72EC\u4E00\u884C\u3001\u4E0D\u6324\u72B6\u6001\u3002 */\n.df-note-7d3a76 {\n  padding: 0 0 4px 26px;\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n/* \u6587\u4EF6\u884C\u53EF\u70B9\uFF1A\u70B9\u5F00\u4E0E\u8BE6\u60C5\u9762\u677F\u76F8\u540C\u7684 diff \u9875\u3002 */\nbutton.df-fileRow-7d3a76 {\n  /* \u6587\u5B57\u4ECD\u7F29\u5728\u5361\u7247\u5185\u5BB9\u533A\u91CC\uFF08\u5DE6\u53F3\u5404\u7559 4px\uFF09\uFF0C\u60AC\u505C\u5E95\u8272\u5411\u5916\u591A\u94FA 4px\uFF1B\n     \u5BBD\u5EA6\u8865\u56DE\u4E24\u4FA7\u8D1F\u5916\u8FB9\u8DDD\uFF0C\u53F3\u7F18\u624D\u4E0E\u6807\u9898\u7684\u72B6\u6001\u8BCD\u5BF9\u9F50\u3002 */\n  width: calc(100% + 8px);\n  padding: 0 4px;\n  border: 0;\n  margin: 0 -4px;\n  background: transparent;\n  border-radius: var(--dsw-radius-xs, 4px);\n  cursor: pointer;\n  text-align: left;\n  font: inherit;\n}\n\nbutton.df-fileRow-7d3a76:disabled { cursor: default; }\n\n@media (hover: hover) {\n  button.df-fileRow-7d3a76:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); }\n}\n\n/* \u5B50\u4EFB\u52A1\u884C\u53EF\u70B9\uFF1A\u8DF3\u5230\u4FA7\u8FB9\u680F\u7684\u4EFB\u52A1\u8BE6\u60C5\uFF1B\u60AC\u505C\u51FA\u6C14\u6CE1\u3002 */\nbutton.df-child-7d3a76 {\n  width: calc(100% + 8px);\n  padding: 0 4px;\n  border: 0;\n  margin: 0 -4px;\n  background: transparent;\n  border-radius: var(--dsw-radius-xs, 4px);\n  cursor: pointer;\n  text-align: left;\n  font: inherit;\n}\n\nbutton.df-child-7d3a76:disabled { cursor: default; }\n\n@media (hover: hover) {\n  button.df-child-7d3a76:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); }\n}\n\n.df-bubble-7d3a76 { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; }\n.df-bubbleTitle-7d3a76 { font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-primary); }\n.df-bubbleRow-7d3a76 { display: flex; gap: 12px; font-size: 12px; line-height: 18px; }\n.df-bubbleKey-7d3a76 { flex: none; width: 32px; color: var(--dsw-alias-label-tertiary); }\n.df-bubbleValue-7d3a76 { color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n\n/* \u6807\u9898\u53EF\u70B9\uFF1A\u8DF3\u53F3\u4FA7\u680F\u7684\u4EFB\u52A1\u8BE6\u60C5\u5B50\u9762\u677F\u3002 */\nbutton.df-titleAction-7d3a76 {\n  padding: 0;\n  border: 0;\n  margin: 0;\n  background: transparent;\n  /* \u4E0E\u8BE6\u60C5\u9762\u677F\u7684 .df-detailHeadTitle-7d3a76 \u5B8C\u5168\u4E00\u81F4\uFF1A13/20\u3001500\uFF1B\u70B9\u51FB\u6837\u5F0F\u53EA\u989D\u5916\u52A0\u4E0B\u5212\u7EBF\u3002 */\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 20px;\n  font-weight: 500;\n  color: inherit;\n  text-align: left;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  cursor: pointer;\n}\n\n@media (hover: hover) {\n  button.df-titleAction-7d3a76:hover { text-decoration: underline; text-underline-offset: 2px; }\n}\n\n/* \u6CA1\u6709\u4EFB\u52A1\u6807\u8BB0\u7684\u5DE5\u5177\u7ED3\u679C\uFF1A\u6309\u666E\u901A\u6587\u672C\u663E\u793A\uFF0C\u4E0D\u5957\u5361\u7247\u5916\u58F3\u3002 */\n.df-plain-7d3a76 {\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-secondary);\n  white-space: pre-wrap;\n}\n");
var tool_card_default = { "card": "df-card-7d3a76", "head": "df-head-7d3a76", "icon": "df-icon-7d3a76", "title": "df-title-7d3a76", "running": "df-running-7d3a76", "kvGrid": "df-kvGrid-7d3a76", "kvRow": "df-kvRow-7d3a76", "kvLabel": "df-kvLabel-7d3a76", "kvValue": "df-kvValue-7d3a76", "children": "df-children-7d3a76", "child": "df-child-7d3a76", "childIcon": "df-childIcon-7d3a76", "childTitle": "df-childTitle-7d3a76", "state": "df-state-7d3a76", "lamp": "df-lamp-7d3a76", "lampOk": "df-lampOk-7d3a76", "lampWarn": "df-lampWarn-7d3a76", "lampErr": "df-lampErr-7d3a76", "lampIdle": "df-lampIdle-7d3a76", "lampRun": "df-lampRun-7d3a76", "lampPulse": "df-lampPulse-7d3a76", "sectionLabel": "df-sectionLabel-7d3a76", "fileRow": "df-fileRow-7d3a76", "filePath": "df-filePath-7d3a76", "fileAdd": "df-fileAdd-7d3a76", "fileDel": "df-fileDel-7d3a76", "note": "df-note-7d3a76", "bubble": "df-bubble-7d3a76", "bubbleTitle": "df-bubbleTitle-7d3a76", "bubbleRow": "df-bubbleRow-7d3a76", "bubbleKey": "df-bubbleKey-7d3a76", "bubbleValue": "df-bubbleValue-7d3a76", "titleAction": "df-titleAction-7d3a76", "detailHeadTitle": "df-detailHeadTitle-7d3a76", "plain": "df-plain-7d3a76" };

// src/client/ToolCard.tsx
var STATUS_LABEL = {
  developing: "\u5F00\u53D1\u4E2D",
  waiting: "\u7B49\u5F85",
  scheduling: "\u8C03\u5EA6\u4E2D",
  dispatched: "\u5DF2\u8C03\u5EA6",
  "pending-acceptance": "\u5F85\u9A8C\u6536",
  accepting: "\u9A8C\u6536\u4E2D",
  accepted: "\u5DF2\u901A\u8FC7",
  "pending-merge": "\u5F85\u5408\u5165",
  merged: "\u5DF2\u5408\u5165",
  failed: "\u5931\u8D25",
  rejected: "\u672A\u901A\u8FC7",
  paused: "\u5DF2\u6682\u505C",
  stopped: "\u5DF2\u505C\u6B62",
  abandoned: "\u5DF2\u653E\u5F03"
};
var LAMP = {
  run: tool_card_default.lampRun,
  pulse: tool_card_default.lampPulse,
  ok: tool_card_default.lampOk,
  warn: tool_card_default.lampWarn,
  err: tool_card_default.lampErr,
  idle: tool_card_default.lampIdle
};
function readArgs(props) {
  const block = props.block ?? {};
  for (const candidate of [block.args, props.args, block.argsRaw]) {
    try {
      const value = typeof candidate === "function" ? candidate() : candidate;
      if (value !== null && typeof value === "object") return value;
    } catch {
    }
  }
  return {};
}
function textOf2(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.map((part) => typeof part === "string" ? part : typeof part?.text === "string" ? part.text : "").join("\n").trim();
  }
  const text = value?.text;
  return typeof text === "string" ? text : "";
}
function readResult(props) {
  const block = props.block ?? {};
  for (const candidate of [block.content, block.result, props.result, block.output]) {
    const text = textOf2(candidate);
    if (text.length > 0) return text;
  }
  return "";
}
function State({ status }) {
  if (status === "") return null;
  const tone = toneOf(status);
  return /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.state }, /* @__PURE__ */ React3.createElement("span", { className: `${tool_card_default.lamp} ${LAMP[tone] ?? tool_card_default.lampIdle}`, "aria-hidden": "true" }), /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.stateText }, STATUS_LABEL[status] ?? status));
}
function firstText(...values) {
  for (const value of values) if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}
function turnOf(props) {
  const block = props.block ?? {};
  const location = block.location ?? {};
  const call = block.call ?? {};
  const result = block.result ?? {};
  return firstText(location.turn, block.turn, props.turn, call.turn, result.turn);
}
function sessionOf(props) {
  const block = props.block ?? {};
  const location = block.location ?? {};
  const call = block.call ?? {};
  return firstText(props.sessionId, block.sessionId, location.sessionId, call.sessionId);
}
function ToolCard(props) {
  try {
    return /* @__PURE__ */ React3.createElement(ToolCardBody, { ...props });
  } catch (error) {
    console.error("[dev-flow] tool card render failed", error);
    return /* @__PURE__ */ React3.createElement("div", { style: { fontSize: 12, color: "var(--dsw-alias-label-secondary)" } }, readResult(props) || "dev_flow");
  }
}
function ToolCardBody(props) {
  const resultText = readResult(props);
  const phase = typeof props.phase === "string" ? props.phase : "";
  const action = orderAction(props);
  if (action === "") return null;
  const args = readArgs(props);
  const marked = phase === "result" && resultText.includes("<!--dev-flow ");
  (0, import_react5.useEffect)(() => {
    if (!marked) return;
    recordCard(sessionOf(props), resultText);
    window.dispatchEvent(new CustomEvent("dev-flow:refresh"));
  }, [marked, resultText]);
  const extra = props;
  return /* @__PURE__ */ React3.createElement(
    CardBody,
    {
      text: resultText,
      action,
      phase,
      titleHint: typeof args.title === "string" ? args.title : "",
      openDiff: extra.openDiff,
      openTask: extra.openTask,
      call: extra.call,
      ui: extra.ui,
      t: extra.t,
      sessionId: String(
        props.sessionId ?? props.block?.sessionId ?? ""
      )
    }
  );
}
function orderAction(props) {
  const args = readArgs(props);
  if (typeof args.action === "string") return args.action;
  const raw = props.block?.call?.argsRaw;
  if (typeof raw !== "string") return "";
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed.action === "string" ? parsed.action : "";
  } catch {
    return "";
  }
}
var diffCache = /* @__PURE__ */ new Map();
function loadDiff(call, taskId, sessionId = "") {
  if (call === void 0 || taskId === "") return Promise.resolve(null);
  const hit = diffCache.get(taskId);
  if (hit !== void 0) return hit;
  const pending2 = call("task-diff", { taskId, ...sessionId === "" ? {} : { sessionId } }).then((value) => value ?? null).catch(() => null);
  diffCache.set(taskId, pending2);
  return pending2;
}
function CardChildRow({
  title,
  status,
  taskKey,
  call,
  ui,
  t,
  onOpen,
  sessionId
}) {
  const ref = (0, import_react5.useRef)(null);
  const [task, setTask] = (0, import_react5.useState)(null);
  const asked = (0, import_react5.useRef)(false);
  const load = () => {
    if (asked.current || taskKey === "" || call === void 0) return;
    asked.current = true;
    void call("snapshot", sessionId === void 0 || sessionId === "" ? {} : { sessionId }).then((value) => {
      const data = value;
      const hit = (data?.tasks ?? []).find((item) => item.id === taskKey) ?? null;
      if (hit !== null) setTask(hit);
    }).catch(() => {
      asked.current = false;
    });
  };
  const row = /* @__PURE__ */ React3.createElement(
    "button",
    {
      ref,
      type: "button",
      className: `${tool_card_default.child} ${tool_card_default.childAction}`,
      disabled: taskKey === "",
      onPointerEnter: load,
      onClick: () => {
        if (taskKey !== "") onOpen?.(taskKey);
      }
    },
    /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.childIcon, "aria-hidden": "true" }, /* @__PURE__ */ React3.createElement(IconDevTask, null)),
    /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.childTitle }, title),
    /* @__PURE__ */ React3.createElement(State, { status })
  );
  if (ui?.HoverCard === void 0 || task === null) return row;
  const Card = ui.HoverCard;
  return /* @__PURE__ */ React3.createElement(
    Card,
    {
      variant: "preview",
      widthAnchorRef: ref,
      openDelayMs: 400,
      anchor: row,
      content: /* @__PURE__ */ React3.createElement("div", { className: `${tool_card_default.bubble} ${ui_default.hoverCardBubble}` }, /* @__PURE__ */ React3.createElement(TaskCard, { task, t }))
    }
  );
}
function CardFileRow({
  path,
  added,
  deleted,
  taskId,
  title,
  index,
  onOpen,
  call,
  ui,
  t,
  sessionId
}) {
  const ref = React3.useRef(null);
  const [file, setFile] = React3.useState(null);
  const canOpen = onOpen !== void 0 && taskId !== "";
  const row = /* @__PURE__ */ React3.createElement(
    "button",
    {
      ref,
      type: "button",
      className: tool_card_default.fileRow,
      disabled: !canOpen,
      onClick: canOpen ? () => onOpen(taskId, title, index) : void 0,
      onPointerEnter: () => {
        if (file !== null || taskId === "") return;
        void loadDiff(call, taskId, sessionId).then((diff) => {
          const hit = diff?.files?.find((item) => item.path === path) ?? null;
          if (hit !== null) setFile(hit);
        });
      }
    },
    /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.filePath }, path),
    /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.fileAdd }, "+", added),
    /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.fileDel }, "\u2212", deleted)
  );
  const Card = ui?.HoverCard;
  if (Card === void 0 || file === null || t === void 0) return row;
  return /* @__PURE__ */ React3.createElement(
    Card,
    {
      variant: "preview",
      widthAnchorRef: ref,
      openDelayMs: 500,
      anchor: row,
      content: /* @__PURE__ */ React3.createElement(DiffPreview, { file, t })
    }
  );
}
function CardBody({ text, action, phase = "", titleHint = "", openDiff, openTask, call, ui, t, sessionId = "" }) {
  const running = phase === "preparing" || phase === "start";
  const raw = text.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
  const markerLine = raw.find((line) => line.startsWith("<!--dev-flow "));
  if (markerLine === void 0 && !running) {
    return /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.plain }, text.trim() || "\u2014");
  }
  let marker = {};
  if (markerLine !== void 0) {
    try {
      marker = JSON.parse(markerLine.replace(/^<!--dev-flow /u, "").replace(/-->$/u, ""));
    } catch {
      marker = {};
    }
  }
  const isAcceptTask = marker.kind === "accept" || action.startsWith("accept") || action === "judge" || typeof marker.title === "string" && marker.title.startsWith("\u6279\u6B21");
  const KindIcon = isAcceptTask ? IconAcceptTask : IconDevTask;
  const taskId = typeof marker.id === "string" ? marker.id : "";
  const taskTitle = typeof marker.title === "string" ? marker.title : "";
  const childIds = Array.isArray(marker.children) ? marker.children : [];
  const lines = raw.filter((line) => !line.startsWith("<!--dev-flow "));
  const headline = lines[0] ?? "";
  const parts = headline.replace(/^[^：:]*[：:]\s*/u, "").split(/\s·\s/u);
  const title = titleHint.length > 0 ? titleHint : parts[0] ?? "";
  const rest = parts.slice(1).map((item) => item.trim()).filter((item) => item !== "");
  const known = rest.find((item) => STATUS_LABEL[item] !== void 0);
  const status = known ?? rest[rest.length - 1] ?? "";
  const note = rest.filter((item) => item !== status).join(" \xB7 ");
  const fields = (lines[1] ?? "").split("\xB7").map((item) => item.trim()).filter((item) => item.length > 0).map((item) => {
    const at = item.indexOf(" ");
    return at < 0 ? { label: "", value: item } : { label: item.slice(0, at), value: item.slice(at + 1) };
  });
  const byTitle = /* @__PURE__ */ new Map();
  for (const item of childIds) {
    const title2 = typeof item?.title === "string" ? item.title : "";
    if (title2 !== "" && !byTitle.has(title2)) byTitle.set(title2, item);
  }
  const childQueue = [...childIds];
  const childUsed = /* @__PURE__ */ new Set();
  const children = lines.slice(2).map((line) => {
    const body = line.replace(/^›\s*/u, "");
    const section = /^改动 (\d+) 个文件$/u.exec(body);
    if (section !== null) return { kind: "section", title: `\u6539\u52A8 ${section[1]} \u4E2A\u6587\u4EF6`, status: "" };
    const file = /^(.*\S)\s\+(\d+)\s−(\d+)$/u.exec(body);
    if (file !== null) {
      return { kind: "file", title: file[1] ?? "", status: "", added: file[2] ?? "0", deleted: file[3] ?? "0" };
    }
    const items = body.split(/\s·\s/u);
    return { kind: "task", title: items[0] ?? "", status: items.length > 1 ? items[items.length - 1] : "" };
  });
  return /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.card, "data-phase": phase }, /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.head }, /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.icon, "aria-hidden": "true" }, /* @__PURE__ */ React3.createElement(KindIcon, null)), openTask === void 0 || taskId === "" ? /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.title }, title) : /* @__PURE__ */ React3.createElement(
    "button",
    {
      type: "button",
      className: `${tool_card_default.title} ${tool_card_default.titleAction}`,
      onClick: () => openTask(taskId),
      title
    },
    title
  ), running ? /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.running }, "\u8FDB\u884C\u4E2D") : null, /* @__PURE__ */ React3.createElement(State, { status })), note === "" ? null : /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.note }, note), fields.length > 0 ? /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.kvGrid }, fields.map((field, index) => /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.kvRow, key: `${field.label}-${index}` }, /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.kvLabel }, field.label), /* @__PURE__ */ React3.createElement("span", { className: tool_card_default.kvValue }, field.value)))) : null, children.length > 0 ? /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.children }, children.map((child, index) => {
    if (child.kind === "section") {
      return /* @__PURE__ */ React3.createElement("div", { className: tool_card_default.sectionLabel, key: `section-${index}` }, child.title);
    }
    if (child.kind === "file") {
      const fileIndex = children.slice(0, index).filter((item) => item.kind === "file").length;
      return /* @__PURE__ */ React3.createElement(
        CardFileRow,
        {
          key: `file-${index}`,
          path: child.title,
          added: child.added ?? "0",
          deleted: child.deleted ?? "0",
          taskId,
          title: taskTitle,
          index: fileIndex,
          onOpen: openDiff,
          call,
          ui,
          t,
          sessionId
        }
      );
    }
    const matched = byTitle.get(child.title);
    if (matched?.id !== void 0) childUsed.add(matched.id);
    let linked = matched;
    while (linked === void 0) {
      const next = childQueue.shift();
      if (next === void 0) break;
      if (next.id !== void 0 && childUsed.has(next.id)) continue;
      linked = next;
    }
    if (linked?.id !== void 0) childUsed.add(linked.id);
    return /* @__PURE__ */ React3.createElement(
      CardChildRow,
      {
        key: `${child.title}-${index}`,
        title: child.title,
        status: child.status ?? "",
        taskKey: linked?.id ?? "",
        call,
        ui,
        t,
        onOpen: openTask,
        sessionId
      }
    );
  })) : null);
}

// src/client/TurnTailCard.tsx
function splitCards(text) {
  const parts = text.split(/\n\s*\n/);
  const cards = parts.filter((part) => markerPayload(part) !== null);
  if (cards.length > 0) return cards;
  const single = cards.length === 0 && markerPayload(text) !== null ? [text] : [];
  return single;
}
function findCardTexts(value, depth = 0, out = []) {
  if (depth > 8 || out.length >= 3) return out;
  if (typeof value === "string") {
    if (markerPayload(value) !== null) for (const card of splitCards(value)) out.push(card);
    return out;
  }
  if (value === null || typeof value !== "object") return out;
  if (Array.isArray(value)) {
    for (let index = value.length - 1; index >= 0 && out.length < 3; index -= 1) findCardTexts(value[index], depth + 1, out);
    return out;
  }
  for (const item of Object.values(value)) {
    if (out.length >= 3) break;
    findCardTexts(item, depth + 1, out);
  }
  return out;
}
var IDENTITY = (state) => state;
function callHook(props, name) {
  const hook = props[name];
  if (typeof hook !== "function") return void 0;
  try {
    return hook(IDENTITY);
  } catch {
    return void 0;
  }
}
var MARKER_RE = /<!--dev-flow\s+(\{[\s\S]*?\})-->/;
function markerPayload(text) {
  const hit = MARKER_RE.exec(text);
  if (hit === null) return null;
  try {
    const parsed = JSON.parse(hit[1]);
    return typeof parsed?.id === "string" && parsed.id !== "" ? parsed : null;
  } catch {
    return null;
  }
}
function toNum(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  return null;
}
function boundsOfTurn(trajectory, turnId) {
  if (trajectory === null || typeof trajectory !== "object") return null;
  const nodes = trajectory.eventNodes;
  if (!Array.isArray(nodes)) return null;
  const mine = [];
  const later = [];
  const target = Number(turnId);
  for (const node of nodes) {
    if (node === null || typeof node !== "object") continue;
    const record = node;
    const turn = toNum(record.turn);
    const seq = toNum(record.seq);
    if (turn === null || seq === null) continue;
    if (turn === target) mine.push(seq);
    else if (turn > target && Number.isFinite(turn)) later.push(seq);
  }
  if (mine.length === 0) return null;
  const start = Math.min(...mine);
  const end = later.length === 0 ? Number.POSITIVE_INFINITY : Math.min(...later) - 1;
  return end >= start ? [start, end] : null;
}
function findCardTextsInBounds(trajectory, bounds) {
  if (trajectory === null || typeof trajectory !== "object") return [];
  const nodes = trajectory.eventNodes;
  if (!Array.isArray(nodes)) return [];
  const out = [];
  for (let index = nodes.length - 1; index >= 0 && out.length < 3; index -= 1) {
    const node = nodes[index];
    if (node === null || typeof node !== "object") continue;
    const seq = toNum(node.seq);
    if (seq !== null && (seq < bounds[0] || seq > bounds[1])) continue;
    const found = findCardTexts(node);
    for (const card of found) {
      const id = markerPayload(card)?.id;
      if (typeof id !== "string") continue;
      if (out.some((item) => markerPayload(item)?.id === id)) continue;
      out.push(card);
    }
  }
  return out;
}
function turnHasDevFlow(trajectory, bounds) {
  if (trajectory === null || typeof trajectory !== "object") return false;
  const nodes = trajectory.eventNodes;
  if (!Array.isArray(nodes)) return false;
  for (const node of nodes) {
    if (node === null || typeof node !== "object") continue;
    const seq = toNum(node.seq);
    if (bounds !== null && seq !== null && (seq < bounds[0] || seq > bounds[1])) continue;
    const blob = JSON.stringify(node);
    if (blob.includes("dev_flow") && blob.includes('"action"')) {
      return typeof node.content !== "undefined" || typeof node.blocks !== "undefined" || Array.isArray(node);
    }
  }
  return false;
}
function TurnTailCard(props) {
  const sessionId = sessionOf(props);
  const turn = props.turn ?? {};
  const turnId = typeof turn.turn === "number" || typeof turn.turn === "string" ? String(turn.turn) : turnOf(props);
  const trajectory = callHook(props, "useTrajectory");
  const bounds = boundsOfTurn(trajectory, turnId);
  const cards = [
    ...findCardTexts(props.turn),
    ...bounds === null ? [] : findCardTextsInBounds(trajectory, bounds)
  ];
  const unique = [];
  for (const card of cards) {
    const id = markerPayload(card)?.id;
    if (typeof id !== "string") continue;
    if (unique.some((item) => markerPayload(item)?.id === id)) continue;
    unique.push(card);
  }
  const fallback = unique.length === 0 && turnHasDevFlow(trajectory, bounds) ? latestCard(sessionId) : "";
  const shown = unique.length > 0 ? unique : fallback === "" ? [] : [fallback];
  if (shown.length === 0) return null;
  const pass = props;
  return /* @__PURE__ */ React4.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } }, shown.map((text, index) => /* @__PURE__ */ React4.createElement(
    CardBody,
    {
      key: `${markerPayload(text)?.id ?? "card"}-${index}`,
      text,
      action: text.includes("\u9A8C\u6536") ? "accept_pass" : "status",
      openTask: pass.openTask,
      openDiff: pass.openDiff,
      call: pass.call,
      ui: pass.ui,
      t: pass.t,
      sessionId
    }
  )));
}

// src/client/plugin.tsx
var TYPE_ID = "@jjblau2021/dsh-dev-flow";
var CHANNEL = "/dev-flow";
var PACKAGE_NAME = "@jjblau2021/dsh-dev-flow";
function workspaceOf(ctx, sessionId) {
  if (sessionId === "") return "";
  const sessions = ctx.sessions ?? ctx.get?.("sessions");
  try {
    const cwd = sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.cwd;
    return typeof cwd === "string" ? cwd : "";
  } catch {
    return "";
  }
}
function definition(t) {
  return {
    id: TYPE_ID,
    kind: "dev-flow",
    priority: "extension",
    // 切走再切回来不要卸载面板：保住滚动位置、选中项与已加载的快照
    keepMounted: true,
    title: () => t("tab.title"),
    guide: [{
      id: "open",
      order: 46,
      title: () => t("tab.title"),
      description: () => t("tab.description")
    }]
  };
}
function diffDefinition(t) {
  return {
    id: DIFF_TYPE_ID,
    kind: DIFF_KIND,
    priority: "extension",
    patterns: [DIFF_PATTERN],
    title: (address) => diffTitle(address) || t("tab.diff")
  };
}
function apply(ctx) {
  ensureSheet();
  const ui = loadUi();
  const disposeLocale = ctx.locale.register(NAMESPACE, { zh, en });
  ctx.effect(() => disposeLocale, "dev-flow: locale");
  const t = ctx.locale.bind(NAMESPACE);
  ctx.effect(() => ctx.sidebarRightTabs.register(definition(t)), "dev-flow: type");
  const call = async (endpoint, payload, signal) => {
    const sessionId = typeof payload?.sessionId === "string" ? payload.sessionId : "";
    const workspace = workspaceOf(ctx, sessionId);
    const envelope = await ctx.connection.rpc.call(CHANNEL, endpoint, {
      ...payload ?? {},
      ...workspace === "" ? {} : { workspace }
    }, signal);
    if (!envelope?.ok) throw new Error(envelope?.error?.message || "dev-flow \u8BF7\u6C42\u5931\u8D25");
    return envelope.value;
  };
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
    name: "sidebar.right.pane.tab",
    key: TYPE_ID,
    locale: NAMESPACE,
    inject: (sessionId) => ({
      ...typeof sessionId === "string" ? { sessionId } : {},
      call,
      ui,
      openDiff: (taskId, title, index) => ctx.sidebarRight.openResource(diffAddress({ taskId, title }), { params: { index } })
    })
  }, Panel)), "dev-flow: body");
  ctx.effect(() => ctx.sidebarRightTabs.register(diffDefinition(t)), "dev-flow: diff type");
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => {
    const base = {
      name: "sidebar.right.pane.tab",
      key: DIFF_TYPE_ID,
      locale: NAMESPACE
    };
    const inject2 = (sessionId, handle) => ({
      ...typeof sessionId === "string" ? { sessionId } : {},
      call,
      t,
      ui,
      // 应用列表 / 打开动作都走插件自己的内核端点（内核用 sessionController 的桌面能力），
      // 与 kit 记录面板一致：不依赖宿主插槽，也就不会因插槽 owner 校验失败而整块消失。
      openApps: async (path) => {
        try {
          const value = await call("open-apps", { ...typeof sessionId === "string" ? { sessionId } : {}, path });
          if (!Array.isArray(value?.apps) || value.apps.length === 0) {
            console.info("[dev-flow] open-apps \u4E3A\u7A7A", value?.problem ?? "\u672A\u8FD4\u56DE apps", path);
          }
          return { apps: Array.isArray(value?.apps) ? value.apps : [], ...typeof value?.problem === "string" ? { problem: value.problem } : {} };
        } catch (error) {
          return { apps: [], problem: error instanceof Error ? error.message : String(error) };
        }
      },
      openPath: async (path, action, application) => {
        try {
          const value = await call("open-path", { ...typeof sessionId === "string" ? { sessionId } : {}, path, action, ...application === void 0 ? {} : { application } });
          return value?.ok === true;
        } catch {
          return false;
        }
      },
      // 「在侧边栏打开整个文件」：优先用本 tab 的动作，拿不到时退回插件的 sidebar 服务。
      // 返回 { ok, reason }：ok 表示已在侧边栏打开，reason 是最后一条拒绝原因。
      openFile: (path, relative) => {
        const attempts = [];
        if (typeof sessionId === "string" && typeof relative === "string" && relative !== "") {
          attempts.push(sessionFileAddress(sessionId, relative));
        }
        attempts.push(absoluteFileAddress(path));
        let reason = "";
        for (const address of attempts) {
          try {
            ctx.sidebarRight.openResource(address);
            return { ok: true, reason: "" };
          } catch (error) {
            reason = error instanceof Error ? error.message : String(error);
            console.info("[dev-flow] sidebar \u4E0D\u63A5\u53D7\u8BE5\u5730\u5740", address, error);
          }
        }
        try {
          if (typeof handle?.actions?.openResource === "function") {
            handle.actions.openResource(absoluteFileAddress(path));
            return { ok: true, reason: "" };
          }
        } catch (error) {
          reason = error instanceof Error ? error.message : String(error);
          console.info("[dev-flow] \u52A8\u4F5C\u53E5\u67C4\u4E5F\u6253\u4E0D\u5F00", path, error);
        }
        return { ok: false, reason };
      }
    });
    return ctx.slots.register({ ...base, inject: inject2 }, DiffTab);
  }), "dev-flow: diff body");
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register({
    name: "sidebar.right.pane.tab.title",
    key: TYPE_ID,
    locale: NAMESPACE
  }, Title)), "dev-flow: title");
  ctx.effect(() => ctx.slots.inject("conversation.input.overlay", () => ctx.slots.register({
    name: "conversation.input.overlay",
    id: "dev-flow-switch",
    order: 10,
    locale: NAMESPACE,
    inject: (sessionId) => ({ ...typeof sessionId === "string" ? { sessionId } : {}, call, ui })
  }, WorkflowSwitch)), "dev-flow: switch");
  ctx.effect(() => ctx.slots.inject("tool.call.toolview", () => {
    const unregisters = [DEV_FLOW_TOOL, ""].map((key) => ctx.slots.register({
      name: "tool.call.toolview",
      key,
      // 卡片里的文件行要和详情面板一样能点开 diff，所以把同一个 opener 传进去。
      inject: () => ({
        openDiff: (taskId, title, index) => ctx.sidebarRight.openResource(diffAddress({ taskId, title }), { params: { index } }),
        call,
        ui,
        t,
        // 卡片里点子任务：打开面板并聚焦到这条任务。
        openTask: (taskId) => {
          requestFocus(taskId);
          ctx.sidebarRight.openTab("dev-flow");
        }
      })
    }, ToolCard));
    return () => {
      for (const unregister of unregisters) unregister();
    };
  }), "dev-flow: tool card");
  ctx.effect(() => ctx.slots.inject("conversation.chat.turnTail", () => ctx.slots.register({
    name: "conversation.chat.turnTail",
    id: PACKAGE_NAME,
    locale: NAMESPACE,
    order: 40,
    inject: () => ({
      openDiff: (taskId, title, index) => ctx.sidebarRight.openResource(diffAddress({ taskId, title }), { params: { index } }),
      call,
      ui,
      t,
      openTask: (taskId) => {
        requestFocus(taskId);
        ctx.sidebarRight.openTab("dev-flow");
      }
    })
  }, TurnTailCard)), "dev-flow: turn card");
  ctx.effect(() => ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
    name: "plugins.bundle.config",
    key: PACKAGE_NAME,
    locale: NAMESPACE,
    inject: () => ({ call, ui })
  }, SettingsForm)), "dev-flow: settings");
}

// src/client/index.tsx
var inject = ["slots", "locale", "sidebarRightTabs", "sidebarRight", "connection", "sessions"];

    const plugin = module.exports;
    if (typeof plugin.apply !== 'function') throw new Error('dev-flow: 构建产物缺少 apply');
    return plugin;
  },
});
