import { createElement } from 'react'

export function Button({ children }) { return createElement('button', null, children) }
export function languageForPath() { return 'text' }
export function useCodeHighlighter() {
  return (text) => String(text).split('\n').map((line) => [{ text: line }])
}
export default new Proxy({}, { get: () => () => null })
