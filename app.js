// ===== AAC 沟通板 =====
// 纯前端实现：词卡数据存 localStorage，句子由本地规则引擎拼装，
// 朗读使用浏览器自带的 Web Speech API（SpeechSynthesis），全程离线运行。

const STORAGE_KEY = 'aac_board_state_v1';

const ROLE_LABELS = {
  subject: '主语（我/你/他…）',
  modal: '需求词（想/要…）',
  negation: '否定（不）',
  verb: '动作',
  adjective: '感受/形容词',
  noun: '物品/名词',
  place: '地点',
  time: '时间',
  particle: '疑问/语气词',
  standalone: '独立短语（你好/谢谢…）',
};

const EMOJI_PALETTE = ['🙋','🫵','👦','👧','👴','👵','💭','🙌','🚫','🍽️','🥤','😣','😴','🥱','🥶','🥵','😊','😢','😨','😠','🚻','🙏','✅','❌','👋','💧','🍚','🍎','🥛','🍞','🍪','🧃','💊','🏠','🏫','🏥','🚪','🌳','🎵','📺','📖','🧸','❓','🤔'];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function defaultState() {
  const mk = (text, emoji, role, category) => ({ id: uid(), text, emoji, role, category });
  const words = [
    // 常用 core
    mk('我', '🙋', 'subject', 'core'),
    mk('你', '🫵', 'subject', 'core'),
    mk('想', '💭', 'modal', 'core'),
    mk('要', '🙌', 'modal', 'core'),
    mk('不', '🚫', 'negation', 'core'),
    mk('吃', '🍽️', 'verb', 'core'),
    mk('喝', '🥤', 'verb', 'core'),
    mk('疼', '😣', 'adjective', 'core'),
    mk('累', '😴', 'adjective', 'core'),
    mk('上厕所', '🚻', 'verb', 'core'),
    mk('帮忙', '🙏', 'verb', 'core'),
    mk('是', '✅', 'standalone', 'core'),
    mk('不是', '❌', 'standalone', 'core'),
    mk('谢谢', '🙏', 'standalone', 'core'),
    mk('你好', '👋', 'standalone', 'core'),

    // 人称
    mk('我', '🙋', 'subject', 'people'),
    mk('你', '🫵', 'subject', 'people'),
    mk('他', '👦', 'subject', 'people'),
    mk('她', '👧', 'subject', 'people'),
    mk('妈妈', '👩', 'subject', 'people'),
    mk('爸爸', '👨', 'subject', 'people'),
    mk('老师', '🧑‍🏫', 'subject', 'people'),
    mk('朋友', '🧑‍🤝‍🧑', 'subject', 'people'),
    mk('医生', '👩‍⚕️', 'subject', 'people'),

    // 需求
    mk('想', '💭', 'modal', 'needs'),
    mk('要', '🙌', 'modal', 'needs'),
    mk('不想', '🙅', 'modal', 'needs'),
    mk('不要', '🙅‍♂️', 'modal', 'needs'),
    mk('可以', '👍', 'modal', 'needs'),
    mk('能不能', '🤝', 'modal', 'needs'),

    // 动作
    mk('吃', '🍽️', 'verb', 'actions'),
    mk('喝', '🥤', 'verb', 'actions'),
    mk('睡觉', '🛌', 'verb', 'actions'),
    mk('玩', '🧸', 'verb', 'actions'),
    mk('走', '🚶', 'verb', 'actions'),
    mk('看', '👀', 'verb', 'actions'),
    mk('听', '👂', 'verb', 'actions'),
    mk('休息', '🛋️', 'verb', 'actions'),
    mk('上厕所', '🚻', 'verb', 'actions'),
    mk('帮忙', '🙏', 'verb', 'actions'),
    mk('出去', '🚪', 'verb', 'actions'),
    mk('回家', '🏠', 'verb', 'actions'),
    mk('洗澡', '🚿', 'verb', 'actions'),
    mk('穿衣服', '👕', 'verb', 'actions'),

    // 感受
    mk('疼', '😣', 'adjective', 'feelings'),
    mk('累', '😴', 'adjective', 'feelings'),
    mk('饿', '🍽️', 'adjective', 'feelings'),
    mk('渴', '🥤', 'adjective', 'feelings'),
    mk('冷', '🥶', 'adjective', 'feelings'),
    mk('热', '🥵', 'adjective', 'feelings'),
    mk('高兴', '😊', 'adjective', 'feelings'),
    mk('难过', '😢', 'adjective', 'feelings'),
    mk('害怕', '😨', 'adjective', 'feelings'),
    mk('生气', '😠', 'adjective', 'feelings'),
    mk('不舒服', '🤒', 'adjective', 'feelings'),
    mk('舒服', '😌', 'adjective', 'feelings'),

    // 食物饮品
    mk('水', '💧', 'noun', 'food'),
    mk('饭', '🍚', 'noun', 'food'),
    mk('苹果', '🍎', 'noun', 'food'),
    mk('牛奶', '🥛', 'noun', 'food'),
    mk('面包', '🍞', 'noun', 'food'),
    mk('饼干', '🍪', 'noun', 'food'),
    mk('果汁', '🧃', 'noun', 'food'),
    mk('药', '💊', 'noun', 'food'),

    // 地点
    mk('家', '🏠', 'place', 'places'),
    mk('学校', '🏫', 'place', 'places'),
    mk('医院', '🏥', 'place', 'places'),
    mk('厕所', '🚻', 'place', 'places'),
    mk('外面', '🌳', 'place', 'places'),
    mk('房间', '🚪', 'place', 'places'),
    mk('公园', '🌳', 'place', 'places'),

    // 社交
    mk('你好', '👋', 'standalone', 'social'),
    mk('谢谢', '🙏', 'standalone', 'social'),
    mk('再见', '👋', 'standalone', 'social'),
    mk('对不起', '🙇', 'standalone', 'social'),
    mk('是的', '✅', 'standalone', 'social'),
    mk('不是', '❌', 'standalone', 'social'),
    mk('好的', '👌', 'standalone', 'social'),
    mk('帮帮我', '🆘', 'standalone', 'social'),
    mk('我爱你', '❤️', 'standalone', 'social'),

    // 疑问
    mk('吗', '❓', 'particle', 'questions'),
    mk('什么', '❓', 'particle', 'questions'),
    mk('哪里', '📍', 'particle', 'questions'),
    mk('为什么', '🤔', 'particle', 'questions'),
    mk('怎么了', '🤔', 'particle', 'questions'),
    mk('谁', '❓', 'particle', 'questions'),
  ];

  const categories = [
    { id: 'core', name: '常用', emoji: '⭐', builtin: true },
    { id: 'people', name: '人称', emoji: '🧑', builtin: true },
    { id: 'needs', name: '需求', emoji: '💭', builtin: true },
    { id: 'actions', name: '动作', emoji: '🏃', builtin: true },
    { id: 'feelings', name: '感受', emoji: '😊', builtin: true },
    { id: 'food', name: '食物饮品', emoji: '🍎', builtin: true },
    { id: 'places', name: '地点', emoji: '🏠', builtin: true },
    { id: 'social', name: '社交', emoji: '👋', builtin: true },
    { id: 'questions', name: '疑问', emoji: '❓', builtin: true },
  ];

  return {
    words,
    categories,
    settings: { rate: 0.9, pitch: 1, voiceURI: '', fontSize: 'medium', contrast: 'normal', sentenceEngine: 'browser', f5VoiceId: 'tingting' },
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.words) && Array.isArray(parsed.categories)) {
        parsed.settings = Object.assign({ rate: 0.9, pitch: 1, voiceURI: '', fontSize: 'medium', contrast: 'normal' }, parsed.settings || {});
        return parsed;
      }
    }
  } catch (e) { /* ignore corrupted storage */ }
  return defaultState();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();
let activeCategory = state.categories[0]?.id || 'core';
let editMode = false;
let selected = []; // array of word objects (copies) in tap order, each with instanceId

// ===================== 句子拼装（本地规则引擎） =====================
function composeSentence(sel) {
  if (!sel.length) return '';

  const groups = {};
  sel.forEach(w => { (groups[w.role] = groups[w.role] || []).push(w); });

  const allStandalone = sel.every(w => w.role === 'standalone');
  if (allStandalone) {
    return sel.map(w => w.text).join('，') + (sel.length ? '！' : '');
  }

  const time = groups.time?.[0];
  const subject = groups.subject?.[0];
  const explicitNegation = !!groups.negation?.length;
  const modal = groups.modal?.[0];
  const verbs = groups.verb || [];
  const adjs = groups.adjective || [];
  const nouns = groups.noun || [];
  const place = groups.place?.[0];
  const particles = groups.particle || [];
  const standalones = groups.standalone || [];

  let negation = explicitNegation;
  let modalText = modal ? modal.text : '';
  if (modalText.startsWith('不')) {
    negation = true;
    modalText = modalText.slice(1);
  }

  const subjectText = subject ? subject.text : '我';

  // 有些动词不带宾语（"睡觉""上厕所"这类），选了这些动词时名词不能硬接在
  // 后面当宾语，否则会出现"我想睡觉牛奶"这种错误搭配。
  const INTRANSITIVE_VERBS = new Set(['睡觉', '走', '休息', '上厕所', '出去', '回家', '洗澡', '穿衣服', '帮忙']);
  const hasTransitiveVerb = verbs.some(v => !INTRANSITIVE_VERBS.has(v.text));

  // 判断这句话的主谓语"占位"给谁：有动词时动词优先（及物动词才能带名词宾语，
  // 地点不会硬接在任意动词后面，比如不能是"我想吃医院"）；没有动词时，
  // 形容词（感受）> 名词 > 地点 依次抢占主句，避免"我牛奶医院"这种名词和
  // 地点硬拼在一起的说法，多出来的内容各自补一个动词单独成句。
  let mainConsumesNoun = false;
  let mainConsumesPlace = false;
  let mainConsumesAdj = false;
  if (verbs.length) {
    mainConsumesNoun = hasTransitiveVerb && nouns.length > 0;
  } else if (adjs.length) {
    mainConsumesAdj = true;
  } else if (nouns.length) {
    mainConsumesNoun = true;
  } else if (place) {
    mainConsumesPlace = true;
  }

  const parts = [];
  if (time) parts.push(time.text);
  parts.push(subjectText);
  if (negation) parts.push('不');

  // 主语是"我"、没有明确说"想/要"，但选了动词或要去某个地点时，默认补上"想"，让表达更像请求
  const mainHasAction = verbs.length > 0 || mainConsumesPlace;
  if (!modalText && !negation && mainHasAction && subjectText === '我') {
    modalText = '想';
  }
  if (modalText) parts.push(modalText);

  // 主句里没有动词、但要接名词/地点时，补上"要"（名词）或"去"（地点）
  let impliedVerbText = '';
  if (!verbs.length) {
    if (mainConsumesPlace) {
      impliedVerbText = '去';
    } else if (mainConsumesNoun && modalText !== '要') {
      impliedVerbText = '要';
    }
  }

  verbs.forEach(v => parts.push(v.text));
  if (impliedVerbText) parts.push(impliedVerbText);

  if (mainConsumesAdj) {
    adjs.forEach((a, i) => {
      if (!negation && i === 0) parts.push('很');
      parts.push(a.text);
    });
  }
  if (mainConsumesNoun) nouns.forEach(n => parts.push(n.text));
  if (mainConsumesPlace) parts.push(place.text);

  // 没能挂进主句的内容（不及物动词后面的名词、和名词冲突的地点等），
  // 各自补一个动词，用"，"隔开单独成句，而不是硬凑成一句话
  const extraClauses = [];
  if (nouns.length && !mainConsumesNoun) {
    extraClauses.push((subjectText === '我' ? '还要' : '要') + nouns.map(n => n.text).join(''));
  }
  if (place && !mainConsumesPlace) {
    extraClauses.push((subjectText === '我' ? '还想去' : '去') + place.text);
  }
  if (adjs.length && !mainConsumesAdj) {
    extraClauses.push((subjectText === '我' ? '还很' : '很') + adjs.map(a => a.text).join(''));
  }

  let trailingQuestionMark = false;
  let hasWhQuestion = false;
  particles.forEach(p => {
    if (p.text === '吗') {
      trailingQuestionMark = true;
    } else {
      parts.push(p.text);
      hasWhQuestion = true;
    }
  });

  let sentence = parts.join('') + extraClauses.map(c => '，' + c).join('');
  if (trailingQuestionMark) sentence += '吗';

  if (standalones.length) {
    sentence = standalones.map(s => s.text).join('，') + '，' + sentence;
  }

  if (hasWhQuestion || trailingQuestionMark) {
    sentence += '？';
  } else {
    sentence += '。';
  }

  return sentence;
}

// ===================== 语音朗读 =====================
let voicesCache = [];
function refreshVoices() {
  if (!('speechSynthesis' in window)) return;
  voicesCache = window.speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('zh'));
  if (!voicesCache.length) voicesCache = window.speechSynthesis.getVoices();
  renderVoiceOptions();
}

function speak(text) {
  if (!text) return;
  if (!('speechSynthesis' in window)) {
    alert('当前浏览器不支持语音朗读功能，请更换浏览器（如 Chrome / Edge / Safari）');
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'zh-CN';
  utter.rate = state.settings.rate || 0.9;
  utter.pitch = state.settings.pitch || 1;
  if (state.settings.voiceURI) {
    const v = voicesCache.find(v => v.voiceURI === state.settings.voiceURI);
    if (v) utter.voice = v;
  }
  window.speechSynthesis.speak(utter);
}

// ===================== F5-TTS（朗读整句时可选的高音质本地语音） =====================
// 需要在本机另外运行 tts-server（见 README），点词卡的即时反馈不受影响，
// 一直用上面的浏览器自带语音；只有"朗读整句"按钮会在设置里选用 F5-TTS 时才走这里。
// 每句话要等几秒，所以绝不能用在点词卡的即时反馈上。
const F5_SERVER_URL = 'http://127.0.0.1:8765';
const F5_FALLBACK_VOICES = [
  { id: 'tingting', label: '婷婷（标准女声）' },
  { id: 'reed', label: '标准男声' },
  { id: 'grandma', label: '奶奶音' },
  { id: 'grandpa', label: '爷爷音' },
];

async function fetchF5Voices() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${F5_SERVER_URL}/voices`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function fetchF5Audio(text, voice) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch(`${F5_SERVER_URL}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`TTS server responded ${res.status}`);
    return await res.blob();
  } finally {
    clearTimeout(timeout);
  }
}

function playAudioBlob(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => { URL.revokeObjectURL(url); resolve(); };
    audio.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    audio.play().catch(reject);
  });
}

// 朗读整句：按设置选用 F5-TTS 或浏览器语音；F5-TTS 生成失败/超时/服务没开，
// 自动退回浏览器语音，保证沟通板任何时候都能发出声音
async function speakSentence(text) {
  if (!text) return;
  if (state.settings.sentenceEngine !== 'f5') {
    speak(text);
    return;
  }
  const btn = document.getElementById('speakBtn');
  const originalLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = '🎙️ 生成中…';
  try {
    const blob = await fetchF5Audio(text, state.settings.f5VoiceId || 'tingting');
    await playAudioBlob(blob);
  } catch (e) {
    console.warn('F5-TTS 合成失败，已回退到浏览器语音', e);
    speak(text);
  } finally {
    btn.disabled = false;
    btn.textContent = originalLabel;
  }
}

// ===================== 渲染 =====================
const categoryTabsEl = document.getElementById('categoryTabs');
const wordGridEl = document.getElementById('wordGrid');
const sentenceStripEl = document.getElementById('sentenceStrip');
const sentencePreviewEl = document.getElementById('sentencePreview');

function applySettingsToRoot() {
  document.documentElement.style.setProperty('--font-scale', { small: 0.85, medium: 1, large: 1.25 }[state.settings.fontSize] || 1);
  if (state.settings.contrast === 'high') {
    document.documentElement.setAttribute('data-contrast', 'high');
  } else {
    document.documentElement.removeAttribute('data-contrast');
  }
}

function renderCategoryTabs() {
  categoryTabsEl.innerHTML = '';
  state.categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'category-tab' + (cat.id === activeCategory ? ' active' : '');
    btn.textContent = `${cat.emoji} ${cat.name}`;
    btn.addEventListener('click', () => {
      activeCategory = cat.id;
      renderCategoryTabs();
      renderGrid();
    });
    if (editMode && !cat.builtin) {
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
      const delBtn = document.createElement('span');
      delBtn.textContent = ' ×';
      delBtn.style.color = '#e6493f';
      delBtn.style.fontWeight = '900';
      btn.appendChild(delBtn);
      btn.title = '编辑模式下点击可删除该分类';
      btn.addEventListener('click', (e) => {
        if (cat.id === activeCategory) return; // 上面已有切换逻辑，第一次点击先选中
      });
    }
    categoryTabsEl.appendChild(btn);
  });

  if (editMode) {
    const addTab = document.createElement('button');
    addTab.className = 'category-tab add-tab';
    addTab.textContent = '＋ 新分类';
    addTab.addEventListener('click', openCategoryDialog);
    categoryTabsEl.appendChild(addTab);
  }
}

function renderGrid() {
  wordGridEl.innerHTML = '';
  const wordsInCat = state.words.filter(w => w.category === activeCategory);

  wordsInCat.forEach((word, idx) => {
    const card = document.createElement('button');
    card.className = `word-card role-${word.role}`;
    card.innerHTML = `<span class="emoji">${word.emoji}</span><span class="label">${word.text}</span>`;
    card.addEventListener('click', () => {
      if (editMode) return;
      onWordTap(word);
    });

    if (editMode) {
      const delBtn = document.createElement('button');
      delBtn.className = 'del-btn';
      delBtn.textContent = '×';
      delBtn.title = '删除词卡';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`确定删除词卡「${word.text}」吗？`)) {
          state.words = state.words.filter(w => w.id !== word.id);
          saveState();
          renderGrid();
        }
      });
      card.appendChild(delBtn);

      const moveWrap = document.createElement('div');
      moveWrap.className = 'move-controls';
      const leftBtn = document.createElement('button');
      leftBtn.className = 'move-btn';
      leftBtn.textContent = '◀';
      leftBtn.title = '前移';
      leftBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveWord(word.id, -1);
      });
      const rightBtn = document.createElement('button');
      rightBtn.className = 'move-btn';
      rightBtn.textContent = '▶';
      rightBtn.title = '后移';
      rightBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveWord(word.id, 1);
      });
      moveWrap.appendChild(leftBtn);
      moveWrap.appendChild(rightBtn);
      card.appendChild(moveWrap);

      card.draggable = true;
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', word.id);
      });
      card.addEventListener('dragover', (e) => e.preventDefault());
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        const draggedId = e.dataTransfer.getData('text/plain');
        reorderWords(draggedId, word.id);
      });
    }

    wordGridEl.appendChild(card);
  });

  if (editMode) {
    const addCard = document.createElement('button');
    addCard.className = 'word-card add-card';
    addCard.innerHTML = `<span class="emoji">➕</span><span class="label">添加词卡</span>`;
    addCard.addEventListener('click', () => openWordDialog());
    wordGridEl.appendChild(addCard);
  }
}

function moveWord(id, dir) {
  const catWords = state.words.filter(w => w.category === activeCategory);
  const idx = catWords.findIndex(w => w.id === id);
  const swapIdx = idx + dir;
  if (idx < 0 || swapIdx < 0 || swapIdx >= catWords.length) return;
  const a = catWords[idx], b = catWords[swapIdx];
  const globalIdxA = state.words.findIndex(w => w.id === a.id);
  const globalIdxB = state.words.findIndex(w => w.id === b.id);
  [state.words[globalIdxA], state.words[globalIdxB]] = [state.words[globalIdxB], state.words[globalIdxA]];
  saveState();
  renderGrid();
}

function reorderWords(draggedId, targetId) {
  if (draggedId === targetId) return;
  const draggedIdx = state.words.findIndex(w => w.id === draggedId);
  const targetIdx = state.words.findIndex(w => w.id === targetId);
  if (draggedIdx < 0 || targetIdx < 0) return;
  const [item] = state.words.splice(draggedIdx, 1);
  const newTargetIdx = state.words.findIndex(w => w.id === targetId);
  state.words.splice(newTargetIdx, 0, item);
  saveState();
  renderGrid();
}

function onWordTap(word) {
  selected.push({ ...word, instanceId: uid() });
  speak(word.text);
  renderSentenceBar();
}

function renderSentenceBar() {
  sentenceStripEl.innerHTML = '';
  selected.forEach(w => {
    const chip = document.createElement('button');
    chip.className = `sentence-chip role-${w.role}`;
    chip.innerHTML = `<span>${w.emoji}</span><span>${w.text}</span><span class="x">✕</span>`;
    chip.addEventListener('click', () => {
      selected = selected.filter(s => s.instanceId !== w.instanceId);
      renderSentenceBar();
    });
    sentenceStripEl.appendChild(chip);
  });
  sentencePreviewEl.textContent = selected.length ? composeSentence(selected) : '点选词卡，AI 会自动组成通顺的句子…';
}

// ===================== 词卡 / 分类 编辑弹窗 =====================
const wordDialog = document.getElementById('wordDialog');
const wordForm = document.getElementById('wordForm');
const wordEmojiInput = document.getElementById('wordEmoji');
const wordTextInput = document.getElementById('wordText');
const wordRoleSelect = document.getElementById('wordRole');
const wordCategorySelect = document.getElementById('wordCategory');
const emojiPaletteEl = document.getElementById('emojiPalette');

function populateRoleOptions() {
  wordRoleSelect.innerHTML = '';
  Object.entries(ROLE_LABELS).forEach(([role, label]) => {
    const opt = document.createElement('option');
    opt.value = role;
    opt.textContent = label;
    wordRoleSelect.appendChild(opt);
  });
}

function populateCategoryOptions() {
  wordCategorySelect.innerHTML = '';
  state.categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = `${cat.emoji} ${cat.name}`;
    wordCategorySelect.appendChild(opt);
  });
}

function populateEmojiPalette() {
  emojiPaletteEl.innerHTML = '';
  EMOJI_PALETTE.forEach(e => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = e;
    btn.addEventListener('click', () => { wordEmojiInput.value = e; });
    emojiPaletteEl.appendChild(btn);
  });
}

function openWordDialog() {
  wordForm.reset();
  populateCategoryOptions();
  wordCategorySelect.value = activeCategory;
  wordDialog.showModal();
}

document.getElementById('wordCancelBtn').addEventListener('click', () => wordDialog.close());

wordForm.addEventListener('submit', () => {
  const emoji = wordEmojiInput.value.trim() || '💬';
  const text = wordTextInput.value.trim();
  const role = wordRoleSelect.value;
  const category = wordCategorySelect.value;
  if (!text) return;
  state.words.push({ id: uid(), text, emoji, role, category });
  saveState();
  activeCategory = category;
  renderCategoryTabs();
  renderGrid();
});

// 分类弹窗
const categoryDialog = document.getElementById('categoryDialog');
const categoryForm = document.getElementById('categoryForm');
const categoryEmojiInput = document.getElementById('categoryEmoji');
const categoryNameInput = document.getElementById('categoryName');

function openCategoryDialog() {
  categoryForm.reset();
  categoryDialog.showModal();
}

document.getElementById('categoryCancelBtn').addEventListener('click', () => categoryDialog.close());

categoryForm.addEventListener('submit', () => {
  const emoji = categoryEmojiInput.value.trim() || '📁';
  const name = categoryNameInput.value.trim();
  if (!name) return;
  const id = uid();
  state.categories.push({ id, name, emoji, builtin: false });
  saveState();
  activeCategory = id;
  renderCategoryTabs();
  renderGrid();
});

// ===================== 设置弹窗 =====================
const settingsDialog = document.getElementById('settingsDialog');
const settingsForm = document.getElementById('settingsForm');
const rateInput = document.getElementById('rateInput');
const pitchInput = document.getElementById('pitchInput');
const rateValueEl = document.getElementById('rateValue');
const pitchValueEl = document.getElementById('pitchValue');
const voiceSelect = document.getElementById('voiceSelect');
const sentenceVoiceSelect = document.getElementById('sentenceVoiceSelect');
const f5StatusText = document.getElementById('f5StatusText');
const fontSizeSelect = document.getElementById('fontSizeSelect');
const highContrastInput = document.getElementById('highContrastInput');

function renderVoiceOptions() {
  voiceSelect.innerHTML = '';
  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = '默认语音';
  voiceSelect.appendChild(defaultOpt);
  voicesCache.forEach(v => {
    const opt = document.createElement('option');
    opt.value = v.voiceURI;
    opt.textContent = `${v.name} (${v.lang})`;
    voiceSelect.appendChild(opt);
  });
  voiceSelect.value = state.settings.voiceURI || '';
}

function currentSentenceVoiceValue() {
  return state.settings.sentenceEngine === 'f5' ? `f5:${state.settings.f5VoiceId || 'tingting'}` : 'browser';
}

async function renderSentenceVoiceOptions() {
  const previousValue = currentSentenceVoiceValue();
  sentenceVoiceSelect.innerHTML = '<option value="browser">浏览器自带（秒出）</option>';
  f5StatusText.textContent = '正在连接本地 F5-TTS 服务…';

  const voices = await fetchF5Voices();
  if (!voices) {
    f5StatusText.textContent = '未连接到本地 F5-TTS 服务（在 tts-server 文件夹双击 start.command 启动），当前只能用浏览器语音';
    sentenceVoiceSelect.value = 'browser';
    return;
  }
  voices.forEach(v => {
    const opt = document.createElement('option');
    opt.value = `f5:${v.id}`;
    opt.textContent = `F5-TTS · ${v.label}`;
    sentenceVoiceSelect.appendChild(opt);
  });
  f5StatusText.textContent = `已连接本地 F5-TTS 服务，${voices.length} 个音色可选（生成需要几秒）`;
  const stillValid = [...sentenceVoiceSelect.options].some(o => o.value === previousValue);
  sentenceVoiceSelect.value = stillValid ? previousValue : 'browser';
}

document.getElementById('settingsBtn').addEventListener('click', () => {
  rateInput.value = state.settings.rate;
  pitchInput.value = state.settings.pitch;
  rateValueEl.textContent = state.settings.rate.toFixed(1);
  pitchValueEl.textContent = state.settings.pitch.toFixed(1);
  fontSizeSelect.value = state.settings.fontSize;
  highContrastInput.checked = state.settings.contrast === 'high';
  renderVoiceOptions();
  renderSentenceVoiceOptions();
  settingsDialog.showModal();
});

rateInput.addEventListener('input', () => { rateValueEl.textContent = parseFloat(rateInput.value).toFixed(1); });
pitchInput.addEventListener('input', () => { pitchValueEl.textContent = parseFloat(pitchInput.value).toFixed(1); });

settingsForm.addEventListener('submit', () => {
  state.settings.rate = parseFloat(rateInput.value);
  state.settings.pitch = parseFloat(pitchInput.value);
  state.settings.voiceURI = voiceSelect.value;
  if (sentenceVoiceSelect.value.startsWith('f5:')) {
    state.settings.sentenceEngine = 'f5';
    state.settings.f5VoiceId = sentenceVoiceSelect.value.slice(3);
  } else {
    state.settings.sentenceEngine = 'browser';
  }
  state.settings.fontSize = fontSizeSelect.value;
  state.settings.contrast = highContrastInput.checked ? 'high' : 'normal';
  saveState();
  applySettingsToRoot();
});

document.getElementById('resetDataBtn').addEventListener('click', () => {
  if (confirm('确定要恢复默认词库吗？你自行添加的词卡和分类将会丢失。')) {
    state = defaultState();
    saveState();
    activeCategory = state.categories[0].id;
    applySettingsToRoot();
    renderCategoryTabs();
    renderGrid();
    settingsDialog.close();
  }
});

// ===================== 编辑模式 / 撤销 / 清空 / 朗读 =====================
document.getElementById('editModeBtn').addEventListener('click', (e) => {
  editMode = !editMode;
  e.currentTarget.classList.toggle('active', editMode);
  renderCategoryTabs();
  renderGrid();
});

document.getElementById('undoBtn').addEventListener('click', () => {
  selected.pop();
  renderSentenceBar();
});

document.getElementById('clearBtn').addEventListener('click', () => {
  selected = [];
  renderSentenceBar();
});

document.getElementById('speakBtn').addEventListener('click', () => {
  const sentence = composeSentence(selected);
  if (!sentence) return;
  sentencePreviewEl.textContent = sentence;
  speakSentence(sentence);
});

// ===================== 初始化 =====================
if ('speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

populateRoleOptions();
populateEmojiPalette();
applySettingsToRoot();
renderCategoryTabs();
renderGrid();
renderSentenceBar();
