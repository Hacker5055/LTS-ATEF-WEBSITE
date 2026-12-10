'use strict';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mouseInput = window.matchMedia('(hover: hover) and (pointer: fine)');

// The greeting opens natively; JavaScript only adds dismissal shortcuts.
{
  const portrait = document.getElementById('portrait');
  const greeting = document.getElementById('portrait-greeting');

  document.addEventListener('click', event => {
    if (greeting.open && !portrait.contains(event.target)) greeting.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && greeting.open && !event.defaultPrevented) greeting.open = false;
  });
}

// Video links and covers are always in the HTML. Pointer light is an enhancement.
document.querySelectorAll('.video-card').forEach(card => {
  const cover = card.querySelector('.video-thumb');
  const percent = value => `${Math.max(0, Math.min(1, value)) * 100}%`;

  function resetTilt() {
    card.style.transform = '';
    cover.style.removeProperty('--cover-x');
    cover.style.removeProperty('--cover-y');
  }

  card.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches || !mouseInput.matches) return;
    const { left, top, width, height } = cover.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    const y = (event.clientY - top) / height;
    cover.style.setProperty('--cover-x', percent(x));
    cover.style.setProperty('--cover-y', percent(y));
    card.style.transform = `perspective(1200px) rotateX(${(0.5 - Math.max(0, Math.min(1, y))) * 5}deg) rotateY(${(x - 0.5) * 5}deg) translateY(-2px)`;
  });
  card.addEventListener('pointerleave', resetTilt);
  motion.addEventListener?.('change', resetTilt);
});

// The whole gallery is visible before JavaScript enhances it with topic filters.
{
  const filters = document.querySelector('.video-filters');
  const grid = document.getElementById('videos-grid');
  const results = document.getElementById('video-results');
  const cards = Array.from(grid.querySelectorAll('[data-video-topic]'));
  const buttons = filters.querySelectorAll('[data-video-filter]');
  const formatCount = new Intl.NumberFormat('ar-EG');

  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const topic = button.dataset.videoFilter;
      const all = topic === 'all';
      let count = 0;
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
      grid.dataset.layout = all ? 'feature' : 'compact';
      for (const card of cards) {
        card.hidden = !all && card.dataset.videoTopic !== topic;
        if (card.hidden) continue;
        if (!motion.matches) {
          card.animate?.([{ opacity: .5, translate: '0 7px' }, { opacity: 1, translate: 'none' }], {
            duration: 235, delay: count * 22, easing: 'ease-out', fill: 'backwards',
          });
        }
        count += 1;
      }
      results.textContent = `عدد الفيديوهات المعروضة: ${formatCount.format(count)}`;
    });
  }
  filters.hidden = false;
}

{
  const days = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const today = (new Date().getDay() + 1) % days.length;
  document.getElementById('schedule-grid').innerHTML = days.map((day, index) => {
    const hasVideo = index === 2 || index === 5;
    return `<article class="panel schedule-day" ${index === today ? 'aria-current="date"' : ''}>
      <h3>${day}</h3>
      <p>${hasVideo ? 'فيديو جديد' : 'شورتس'}</p>
      ${hasVideo ? '<time datetime="13:00">١:٠٠ ظهرًا</time>' : ''}
      ${index === today ? '<small>النهارده</small>' : ''}
    </article>`;
  }).join('');
}

const questions = [
  { text: 'عاطف بيقدّم محتوى عن إيه أكتر؟', options: ['الطبخ والوصفات', 'أنمي وجيمنج', 'السيارات', 'الرياضة'], answer: 1 },
  { text: 'إيه اللعبة اللي عاطف عمل عنها فيديو «هتكون غني»؟', options: ['ماين كرافت', 'روبلوكس MM2', 'GTA 6', 'فورتنايت'], answer: 1 },
  { text: 'مين شارك عاطف في فيديو «اللي اليابان تخفيه خلف الأنمي»؟', options: ['Levan', 'شيف شربيني', 'عمرو دياب', 'محمد صلاح'], answer: 0 },
];

{
  const quiz = document.getElementById('quiz-wrap');
  let index = 0;
  let score = 0;

  function render(focus = false) {
    if (index === questions.length) {
      quiz.innerHTML = `<div class="quiz-result">
        <div class="quiz-score" dir="ltr">${score}/${questions.length}</div>
        <h3 tabindex="-1">${score === questions.length ? 'إنت متابع كويس!' : 'خلصت الاختبار'}</h3>
        <p>جاوبت صح على ${score} من ${questions.length} أسئلة.</p>
        <button class="btn btn-primary" type="button">العب تاني</button>
      </div>`;
      quiz.querySelector('button').addEventListener('click', () => {
        index = 0;
        score = 0;
        render(true);
      });
    } else {
      const question = questions[index];
      quiz.innerHTML = `<div class="quiz-top"><span>السؤال ${index + 1} من ${questions.length}</span><span>النقاط: ${score}</span></div>
        <h3 class="quiz-question" tabindex="-1">${question.text}</h3>
        <div class="quiz-options">${question.options.map(option => `<button class="quiz-option" type="button" dir="auto">${option}</button>`).join('')}</div>`;
      const buttons = Array.from(quiz.querySelectorAll('.quiz-option'));
      buttons.forEach((button, selected) => {
        button.addEventListener('click', () => {
          if (selected === question.answer) score += 1;
          else button.classList.add('is-incorrect');
          buttons[question.answer].classList.add('is-correct');
          buttons.forEach(option => { option.disabled = true; });
          window.setTimeout(() => { index += 1; render(quiz.contains(document.activeElement) || document.activeElement === document.body); }, 950);
        });
      });
    }
    if (focus) quiz.querySelector('h3').focus({ preventScroll: true });
  }

  render();
}
