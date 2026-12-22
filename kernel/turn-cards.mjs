/**
 * 把一轮 dev-flow 的任务／验收结果汇总成一个正文卡片模型。
 *
 * 卡片仍然通过正文里的 A2UI 围栏渲染。宿主在组装系统提示时调用这里的函数，
 * 把本轮已经去重好的结果包成一个 `Column` + `dev-flow:TaskCard` 围栏；模型只需要
 * 在正文中讲到对应事情时插入它，不再由会话扩展在回复结束后自动追加卡片节点。
 */

export const DEV_FLOW_TOOL = 'dev_flow';
export const TASK_CARD_COMPONENT = 'dev-flow:TaskCard';

export const CARD_STATUS_LABEL = {
  developing: '开发中',
  waiting: '等待',
  scheduling: '调度中',
  dispatched: '已调度',
  'pending-acceptance': '待验收',
  accepting: '验收中',
  accepted: '已通过',
  'pending-merge': '待合入',
  merged: '已合入',
  failed: '失败',
  rejected: '未通过',
  paused: '已暂停',
  stopped: '已停止',
  abandoned: '已放弃',
};

function recordOf(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function textOf(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === 'string') return part;
        const text = recordOf(part)?.text;
        return typeof text === 'string' ? text : '';
      })
      .join('\n')
      .trim();
  }
  const text = recordOf(value)?.text;
  return typeof text === 'string' ? text : '';
}

/**
 * 解析工具结果里的 `<!--dev-flow {...}-->` 标记。
 *
 * 与 src/client/card-model.ts 的 parseCardModel 保持同一套字段；host 端不依赖 TS
 * 构建产物，所以这里用纯 JS 再实现一份解析，测试会对照真实会话事件验证结果。
 */
export function parseDevFlowCard(text, action, phase = '', titleHint = '') {
  const running = phase === 'preparing' || phase === 'start';
  const raw = String(text ?? '').split('\n').map((line) => line.trim()).filter((line) => line.length > 0);
  const markerLine = raw.find((line) => line.startsWith('<!--dev-flow '));
  if (markerLine === undefined && !running) return { kind: 'plain', text: String(text ?? '') };

  let marker = {};
  if (markerLine !== undefined) {
    try {
      marker = JSON.parse(markerLine.replace(/^<!--dev-flow /u, '').replace(/-->$/u, ''));
    } catch {
      marker = {};
    }
  }

  const isAcceptTask = marker.kind === 'accept'
    || String(action ?? '').startsWith('accept')
    || action === 'judge'
    || (typeof marker.title === 'string' && marker.title.startsWith('批次'));
  const taskId = typeof marker.id === 'string' ? marker.id : '';
  const taskTitle = typeof marker.title === 'string' ? marker.title : '';
  const childIds = Array.isArray(marker.children) ? marker.children : [];

  const lines = raw.filter((line) => !line.startsWith('<!--dev-flow '));
  const headline = lines[0] ?? '';
  const parts = headline.replace(/^[^：:]*[：:]\s*/u, '').split(/\s·\s/u);
  const title = String(titleHint ?? '').length > 0 ? String(titleHint) : (parts[0] ?? '');
  const rest = parts.slice(1).map((item) => item.trim()).filter((item) => item !== '');
  const known = rest.find((item) => CARD_STATUS_LABEL[item] !== undefined);
  const status = known ?? rest[rest.length - 1] ?? '';
  const note = rest.filter((item) => item !== status).join(' · ');

  const fields = (lines[1] ?? '')
    .split('·')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .map((item) => {
      const at = item.indexOf(' ');
      return at < 0 ? { label: '', value: item } : { label: item.slice(0, at), value: item.slice(at + 1) };
    });

  const byTitle = new Map();
  for (const item of childIds) {
    const childTitle = typeof item?.title === 'string' ? item.title : '';
    if (childTitle !== '' && !byTitle.has(childTitle)) byTitle.set(childTitle, item);
  }
  const children = lines.slice(2).map((line) => {
    const body = line.replace(/^›\s*/u, '');
    const section = /^改动 (\d+) 个文件$/u.exec(body);
    if (section !== null) return { kind: 'section', title: `改动 ${section[1]} 个文件` };
    const file = /^(.*\S)\s\+(\d+)\s−(\d+)$/u.exec(body);
    if (file !== null) {
      return { kind: 'file', title: file[1] ?? '', added: file[2] ?? '0', deleted: file[3] ?? '0' };
    }
    const items = body.split(/\s·\s/u);
    const childTitle = items[0] ?? '';
    const matched = byTitle.get(childTitle);
    return {
      kind: 'task',
      title: childTitle,
      status: items.length > 1 ? items[items.length - 1] ?? '' : '',
      taskKey: typeof matched?.id === 'string' ? matched.id : '',
    };
  });

  return { kind: 'task', isAcceptTask, taskId, taskTitle, title, phase, running, status, note, fields, children };
}

/**
 * 一次工具结果可能同时包含多张卡片（例如 present 同时展示验收批次和一个
 * 独立开发任务）。每个 `<!--dev-flow {...}-->` 标记收束一张卡，必须逐张解析，
 * 否则后面卡片的标题和字段行会全部落进第一张卡的 children。
 */
export function parseDevFlowCards(text, action, phase = '', titleHint = '') {
  const raw = String(text ?? '').split('\n').map((line) => line.trim()).filter((line) => line.length > 0);
  const markerIndexes = [];
  for (let index = 0; index < raw.length; index += 1) {
    if (raw[index].startsWith('<!--dev-flow ')) markerIndexes.push(index);
  }
  if (markerIndexes.length === 0) return [parseDevFlowCard(text, action, phase, titleHint)];

  const cards = [];
  let start = 0;
  for (const index of markerIndexes) {
    const block = raw.slice(start, index + 1).join('\n');
    // titleHint 是这次调用的标题提示，只适用于单卡结果；多卡结果各自取标记里的标题。
    cards.push(parseDevFlowCard(block, action, phase, markerIndexes.length === 1 ? titleHint : ''));
    start = index + 1;
  }
  return cards;
}

function turnOfEvent(event) {
  const turn = recordOf(recordOf(event)?.data)?.turn;
  return typeof turn === 'number' && Number.isSafeInteger(turn) && turn >= 0 ? turn : undefined;
}

function seqOf(event) {
  const seq = recordOf(event)?.seq;
  return typeof seq === 'number' && Number.isFinite(seq) ? seq : 0;
}

function argsOf(value) {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = undefined;
    }
  }
  const args = recordOf(parsed) ?? {};
  return {
    action: typeof args.action === 'string' ? args.action : '',
    titleHint: typeof args.title === 'string' ? args.title : '',
  };
}

/**
 * 从会话事件中截出指定轮次；不传轮次时取最后一次 turn/start。
 * 事件里通常带 data.turn，但旧日志未必都有，所以优先按 turn/start 的边界切片。
 */
export function eventsOfTurn(events, requestedTurn) {
  const list = Array.isArray(events) ? events.filter((event) => event !== null && typeof event === 'object') : [];
  let turn = Number.isSafeInteger(requestedTurn) && requestedTurn >= 0 ? requestedTurn : undefined;
  if (turn === undefined) {
    for (let index = list.length - 1; index >= 0; index -= 1) {
      if (list[index].type !== 'turn/start') continue;
      const value = turnOfEvent(list[index]);
      if (value !== undefined && value >= 1) { turn = value; break; }
    }
  }
  if (turn === undefined) {
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const value = turnOfEvent(list[index]);
      if (value !== undefined) { turn = value; break; }
    }
  }
  if (turn === undefined) return { turn: 0, events: [] };

  let start = -1;
  for (let index = 0; index < list.length; index += 1) {
    if (list[index].type === 'turn/start' && turnOfEvent(list[index]) === turn) start = index;
  }
  if (start >= 0) {
    let end = list.length;
    for (let index = start + 1; index < list.length; index += 1) {
      if (list[index].type === 'turn/start') { end = index; break; }
    }
    return { turn, events: list.slice(start, end) };
  }
  return { turn, events: list.filter((event) => turnOfEvent(event) === turn) };
}

/**
 * 汇总某一轮的卡片模型：同一任务多次更新只留最后一次结果；验收批次已经覆盖的
 * 开发任务不再单列（和 dev_flow present 的约束一致）。返回的卡片可直接交给 CardView。
 */
export function devFlowTurnCards(events, requestedTurn) {
  const scoped = eventsOfTurn(events, requestedTurn);
  const calls = new Map();
  const byTask = new Map();
  const loose = [];

  for (const event of scoped.events) {
    const type = event.type;
    const data = recordOf(event.data) ?? {};
    if (type === 'tool/call') {
      if (data.name !== DEV_FLOW_TOOL) continue;
      const callId = typeof data.callId === 'string' ? data.callId : '';
      if (callId === '') continue;
      calls.set(callId, argsOf(data.arguments));
      continue;
    }
    if (type === 'tool/result') {
      const message = recordOf(data.message) ?? {};
      const source = recordOf(message.source) ?? {};
      const callId = typeof source.callId === 'string'
        ? source.callId
        : (typeof message.toolCallId === 'string' ? message.toolCallId : '');
      const call = calls.get(callId);
      if (call === undefined) continue;
      const text = textOf(message.content);
      const models = parseDevFlowCards(text, call.action, 'result', call.titleHint);
      for (let index = 0; index < models.length; index += 1) {
        const model = models[index];
        if (model.kind !== 'task') continue;
        const card = {
          callId,
          seq: seqOf(event),
          action: call.action,
          titleHint: call.titleHint,
          blockIndex: index,
          model,
        };
        if (model.taskId !== '') byTask.set(model.taskId, card);
        else loose.push(card);
      }
    }
  }

  const rawCards = [...byTask.values(), ...loose]
    .sort((left, right) => (
      left.seq - right.seq
      || left.callId.localeCompare(right.callId)
      || left.blockIndex - right.blockIndex
    ));
  const parsed = rawCards.map((card) => ({ card, model: card.model }));
  const covered = new Set();
  for (const item of parsed) {
    if (!item.model.isAcceptTask) continue;
    for (const child of item.model.children) {
      if (child.kind === 'task' && child.taskKey !== '') covered.add(child.taskKey);
    }
  }
  const cards = parsed
    .filter((item) => item.model.isAcceptTask || !covered.has(item.model.taskId))
    .map((item) => item.model);
  return { turn: scoped.turn, cards };
}

/** 正文里的多卡片围栏：一个 Column 纵向排列 TaskCard，卡片之间用内置 Divider 分隔。 */
export function turnCardsSurface(turn, sessionId, cards, surfaceId = `dev-flow-turn-${turn}`) {
  const root = { id: 'root', component: 'Column', children: [] };
  const components = [root];
  for (let index = 0; index < cards.length; index += 1) {
    if (index > 0) {
      root.children.push(`divider-${index}`);
      components.push({ id: `divider-${index}`, component: 'Divider', axis: 'horizontal' });
    }
    const id = `task-${index}`;
    root.children.push(id);
    components.push({
      id,
      component: TASK_CARD_COMPONENT,
      card: { '@path': `/cards/${index}` },
      sessionId: { '@path': '/sessionId' },
    });
  }
  return {
    version: '1.0',
    createSurface: {
      surfaceId,
      components,
      dataModel: { turn, sessionId, cards },
    },
  };
}

function isSubagent(session) {
  const header = recordOf(session?.header);
  return header?.parentSession !== undefined && header?.parentSession !== null
    || (typeof header?.delegationDepth === 'number' && header.delegationDepth > 0);
}

/**
 * 系统提示里的本轮卡片段。没有卡片时返回空串，不占用提示。
 */
export function devFlowTurnCardsPrompt(session) {
  if (!session || typeof session !== 'object' || isSubagent(session)) return '';
  let events = [];
  try {
    events = typeof session.snapshotEvents === 'function' ? session.snapshotEvents() : [];
  } catch {
    events = [];
  }
  const { turn, cards } = devFlowTurnCards(events);
  if (!Number.isSafeInteger(turn) || turn < 1 || cards.length === 0) return '';
  const sessionId = typeof session.header?.id === 'string' ? session.header.id
    : (typeof session.id === 'string' ? session.id : '');
  const surface = turnCardsSurface(turn, sessionId, cards);
  const list = cards.map((card) => {
    const label = CARD_STATUS_LABEL[card.status] ?? card.status;
    return `- ${card.title}${label === '' ? '' : `（${label}）`}`;
  });
  return [
    `本轮（第 ${turn} 轮）出现了以下 dev-flow 任务结果，已经去重并汇总到下面这一个 A2UI 围栏里；最终回复需要展示这些卡片时，把整个围栏原样放进回复正文。`,
    ...list,
    '```a2ui',
    JSON.stringify(surface),
    '```',
    '这些卡片是正文的一部分，不是回复末尾的附件。摆放要求：',
    '1. 先用一句自然的话说明本轮发生了什么、这张卡对应哪件事，再紧接着放这个围栏；不要把围栏无说明、无过渡地堆在段末或另一个围栏后面。',
    '2. 放在你正文里正在讲这件事的位置，让读者顺着正文读到卡片；不要固定挪到回复末尾，也不要只写一句“看卡片”。',
    '3. 上面这一个围栏已经用 Column 和 Divider 把本轮全部 dev-flow 任务／验收批次纵向排好（同一任务已去重，验收批次覆盖的开发任务已省略）。必须原样使用、只放一次；不要自行生成 dev-flow:TaskCard 围栏，也不要改写或拆开其中的 JSON。',
    '4. 如果前后还有其他卡片或无关内容（例如改动记录），先用一句正文承上启下；无关的卡片不要并进这个围栏，也不要让多个围栏无过渡地连续出现。',
    '5. 只有当你这次回复就是本轮最终答复、不会再调用工具时，才插入这个围栏。',
  ].join('\n');
}
