const STORE_KEY = 'aws_story_course_v2';

function loadCourseState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY));
    if (raw) return Object.assign({ mastered: {}, mistakes: [], night: false }, raw);
  } catch (_) {}
  return { mastered: {}, mistakes: [], night: false };
}

function saveCourseState(st) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (_) {}
}

function applyThemeFromState() {
  const st = loadCourseState();
  const root = document.getElementById('notebookRoot');
  const btn = document.getElementById('themeBtn');
  const meta = document.getElementById('metaThemeColor');
  if (root) root.classList.toggle('night-paper', !!st.night);
  document.body.classList.toggle('night-body', !!st.night);
  if (btn) btn.textContent = st.night ? '📜 ورق كلاسيك' : '🌙 وضع ليلي';
  if (meta) meta.setAttribute('content', st.night ? '#0f172a' : '#e8e0d0');
}

function togglePaperTheme() {
  const st = loadCourseState();
  st.night = !st.night;
  saveCourseState(st);
  applyThemeFromState();
}

function updateGlobalProgress() {
  const st = loadCourseState();
  const doneCount = Object.keys(st.mastered).length;
  const label = document.getElementById('progressLabel');
  const bar = document.getElementById('progressBar');
  if (label) label.textContent = `🎯 تقدمك في الكورس: ${doneCount} من 6 محطات`;
  if (bar) bar.style.width = `${Math.round((doneCount / 6) * 100)}%`;
  document.querySelectorAll('[data-ch-badge]').forEach(el => {
    const ch = el.dataset.chBadge;
    el.textContent = st.mastered[ch] ? '✅ خلّصتها' : '⏳ لسه';
    el.className = st.mastered[ch]
      ? 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700'
      : 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800';
  });
}

function initChapterQuiz(chId, quizConfig) {
  const box = document.getElementById('chapterQuiz');
  if (!box) return;
  const st = loadCourseState();
  const isDone = !!st.mastered[chId];
  const letters = ['أ', 'ب', 'ج', 'د'];

  box.innerHTML = `
    <div class="font-bold text-sm sm:text-base" style="color: var(--ink-blue);">${quizConfig.q}</div>
    <div class="space-y-2 mt-2">
      ${quizConfig.options.map((opt, idx) => `
        <button data-opt="${idx}" class="opt-btn w-full text-right px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold block ${isDone && idx === quizConfig.correct ? 'opt-correct' : ''}">
          ${letters[idx]}) ${opt}
        </button>
      `).join('')}
    </div>
    <div id="quizFeedback" class="text-xs sm:text-sm font-bold leading-relaxed mt-2 ${isDone ? '' : 'hidden'}" style="color: ${isDone ? 'var(--ink-green)' : 'var(--ink-red)'};">
      ${isDone ? quizConfig.win : ''}
    </div>
  `;

  box.querySelectorAll('button[data-opt]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.opt);
      const fb = document.getElementById('quizFeedback');
      box.querySelectorAll('button[data-opt]').forEach(b => b.classList.remove('opt-wrong'));
      const cur = loadCourseState();

      if (idx === quizConfig.correct) {
        btn.classList.add('opt-correct');
        fb.textContent = quizConfig.win;
        fb.style.color = 'var(--ink-green)';
        fb.classList.remove('hidden');
        cur.mastered[chId] = true;
        saveCourseState(cur);
        updateGlobalProgress();
      } else {
        btn.classList.add('opt-wrong');
        fb.textContent = quizConfig.hint;
        fb.style.color = 'var(--ink-red)';
        fb.classList.remove('hidden');
        if (!cur.mistakes.some(m => m.ch === chId)) {
          cur.mistakes.push({ ch: chId, title: quizConfig.title, q: quizConfig.q, hint: quizConfig.hint });
          saveCourseState(cur);
        }
      }
    });
  });
}

function renderMistakesOnHub() {
  const el = document.getElementById('hubMistakes');
  if (!el) return;
  const st = loadCourseState();
  if (!st.mistakes.length) {
    el.innerHTML = '🎉 لسه مفيش أي غلطات متسجلة — لما تبدأ المحطات وتقع في أي سؤال هيتسجّلك هنا أوتوماتيك عشان تراجعه في المواصلات!';
    return;
  }
  el.innerHTML = '<ul class="list-disc pr-4 space-y-2.5">' + st.mistakes.map(m =>
    `<li><b>[${m.title}]</b> ${m.q}<br/><span style="color: var(--ink-green);">${m.hint}</span></li>`
  ).join('') + '</ul>';
}

function resetAllProgress() {
  const st = loadCourseState();
  saveCourseState({ mastered: {}, mistakes: [], night: st.night });
  updateGlobalProgress();
  renderMistakesOnHub();
  location.reload();
}

document.addEventListener('DOMContentLoaded', () => {
  applyThemeFromState();
  updateGlobalProgress();
  renderMistakesOnHub();
});
