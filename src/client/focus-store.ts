/**
 * 跨组件聚焦：会话卡片点任务 → 打开工作流面板并选中这个任务。
 * 面板可能还没挂载（keepMounted 只在打开过一次之后成立），
 * 所以先用模块级 pending 记下 id，面板挂载时取走。
 */
const EVENT = 'dev-flow:focus-task'

let pending = ''

export function requestFocus(taskId: string) {
  if (taskId === '') return
  pending = taskId
  window.dispatchEvent(new CustomEvent(EVENT, { detail: taskId }))
}

export function takeFocus(): string {
  const id = pending
  pending = ''
  return id
}

export function onFocus(handler: (taskId: string) => void): () => void {
  const listener = (event: Event) => {
    const id = (event as CustomEvent<string>).detail
    if (typeof id === 'string' && id !== '') handler(id)
  }
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}
