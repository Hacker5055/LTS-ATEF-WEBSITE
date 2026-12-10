'use strict';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mouseInput = window.matchMedia('(hover: hover) and (pointer: fine)');

// The greeting opens natively. These handlers only add mouse motion and shortcuts.
{
  const portrait = document.getElementById('portrait');
  const greeting = document.getElementById('portrait-greeting');

  function resetPosition() {
    portrait.style.removeProperty('--char-x');
    portrait.style.removeProperty('--char-y');
  }

  greeting.addEventListener('toggle', resetPosition);
  document.addEventListener('click', event => {
    if (greeting.open && !portrait.contains(event.target)) greeting.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && greeting.open && !event.defaultPrevented) greeting.open = false;
  });
  portrait.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches || !mouseInput.matches || greeting.open) return;
    const rect = portrait.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    portrait.style.setProperty('--char-x', `${x * 11}px`);
    portrait.style.setProperty('--char-y', `${y * 7}px`);
  });
  portrait.addEventListener('pointerleave', resetPosition);
  motion.addEventListener?.('change', resetPosition);
}

// Video links and covers are in the HTML, regardless of whether motion is available.
document.querySelectorAll('.video-card').forEach(card => {
  function resetTilt() { card.style.transform = ''; }
  card.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches || !mouseInput.matches) return;
    const { left, top, width, height } = card.getBoundingClientRect();
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;
    card.style.transform = `perspective(950px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) translateY(-2px)`;
  });
  card.addEventListener('pointerleave', resetTilt);
  motion.addEventListener?.('change', resetTilt);
});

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
