// Уведомление о статистике (дополнение Лёши 26.11 13:41): строка под кнопкой "Играть", окно "Подробнее"
// и переключатель "Статистика" в меню настроек (menu.js). Выбор хранится в памяти браузера (localStorage 'krai-stats'), не в куки.
// Текст окна совпадает с PRIVACY.md в корне проекта: меняешь одно - поправь и другое.
const CSS = `
.krai-pv { margin: 2px 0 0; max-width: 340px; font-size: 11.5px; line-height: 1.4; color: var(--ink-soft, rgba(243,234,217,.7)); text-align: center; }
.krai-pv a { color: inherit; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
#krai-pvd { position: fixed; inset: 0; z-index: 45; display: grid; place-items: center; background: rgba(12, 9, 6, .5); }
#krai-pvd[hidden] { display: none; }
#krai-pvd .bx { width: min(420px, calc(100% - 28px)); max-height: calc(100% - 28px); overflow: auto; background: rgba(28, 20, 14, .97); border: 1px solid rgba(243, 234, 217, .2);
  border-radius: 14px; padding: 16px 18px; color: #f3ead9; font: 13.5px/1.45 system-ui, -apple-system, 'Segoe UI', sans-serif; text-align: left; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
#krai-pvd h2 { margin: 0 0 8px; font-size: 16px; } #krai-pvd h3 { margin: 10px 0 3px; font-size: 13.5px; color: #f2b33d; }
#krai-pvd p, #krai-pvd ul { margin: 0 0 4px; } #krai-pvd ul { padding-left: 18px; }
#krai-pvd .row { display: flex; gap: 8px; justify-content: flex-end; margin-top: 12px; flex-wrap: wrap; }
#krai-pvd button { font: inherit; padding: 9px 14px; min-height: 40px; border-radius: 10px; cursor: pointer; border: 1px solid rgba(243,234,217,.25); background: transparent; color: inherit; }
#krai-pvd button.go { background: #f2b33d; color: #2a1a08; border-color: #f2b33d; font-weight: 600; }
`;
const ABOUT = '<h2>Статистика игры</h2>' +
  '<p>Игра отправляет анонимную статистику, чтобы понять, где игроки застревают и что чинить первым.</p>' +
  '<h3>Что собирается</h3><ul>' +
  '<li>события игры: запуск, шаги обучения, покупки, ночи и удары по духу, гибель, победа, ошибки страницы;</li>' +
  '<li>устройство и экран: телефон или компьютер, размер экрана, система, видеокарта, число ядер и памяти, версия браузера;</li>' +
  '<li>случайный номер сессии и случайный номер браузера (чтобы отличать игроков и видеть возвраты, ни с чем не связан);</li>' +
  '<li>текст баг-репорта или предложения - только если ты сам его отправил.</li></ul>' +
  '<h3>Чего нет</h3><ul>' +
  '<li>имени, почты, телефона, точного места;</li>' +
  '<li>IP-адреса в базе: сервер держит его только в памяти на минуту, чтобы ограничить частоту запросов, и не записывает. Хостинг (Vercel) может хранить IP в своих служебных журналах запросов, как любой сайт;</li>' +
  '<li>куки: игра их не использует. Сохранение острова, настройки, номер браузера и этот выбор лежат в памяти браузера (localStorage) на твоём устройстве.</li></ul>' +
  '<p>В Telegram-версии к событиям привязан числовой id Telegram (по нему же работает сохранение), язык и платформа приложения.</p>' +
  '<h3>Где хранится</h3><p>В базе Supabase проекта игры. Доступ - только у разработчика, наружу данные не передаются.</p>' +
  '<h3>Как выключить</h3><p>"Выключить" под кнопкой "Играть" или переключатель "Статистика" в меню настроек (кнопка-шестерёнка в углу). Выключено - ничего не отправляется; то, что ещё не ушло, стирается. Баг-репорт уходит, только когда ты сам нажимаешь "Отправить".</p>';

export function createPrivacy(stats) {
  if (typeof document === 'undefined') return null;
  let line = null, dlg = null, tbtn = null;
  const label = () => (stats.off ? 'Статистика выключена. ' : 'Игра собирает анонимную статистику без личных данных, чтобы стать лучше. ');
  function sync() {
    if (line) { line.firstChild.textContent = label(); line.querySelector('[data-k=tog]').textContent = stats.off ? 'Включить' : 'Выключить'; }
    if (tbtn) tbtn.setAttribute('aria-pressed', String(!stats.off));
  }
  const toggle = () => { stats.setEnabled(stats.off); sync(); };
  function about() {
    if (!dlg) {
      dlg = document.createElement('div'); dlg.id = 'krai-pvd'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'Статистика игры');
      dlg.innerHTML = '<div class="bx">' + ABOUT + '<div class="row"><button type="button" data-k="tog"></button><button type="button" class="go" data-k="ok">Понятно</button></div></div>';
      document.body.appendChild(dlg);
      const t = dlg.querySelector('[data-k=tog]'), st = () => { t.textContent = stats.off ? 'Включить статистику' : 'Выключить статистику'; };
      t.addEventListener('click', () => { toggle(); st(); }); dlg.querySelector('[data-k=ok]').addEventListener('click', () => { dlg.hidden = true; });
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.hidden = true; });
      dlg.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') dlg.hidden = true; });
      dlg._st = st;
    }
    dlg._st(); dlg.hidden = false; dlg.querySelector('[data-k=ok]').focus();
  }
  function build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    // строка на заставке: под кнопкой "Играть"
    const boxEl = document.querySelector('.load-box');
    if (boxEl) {
      line = document.createElement('p'); line.className = 'krai-pv'; line.id = 'krai-pv';
      line.innerHTML = '<span></span><a role="button" tabindex="0" data-k="more">Подробнее</a> / <a role="button" tabindex="0" data-k="tog"></a>';
      boxEl.appendChild(line);
      const act = (k) => (k === 'more' ? about() : toggle());
      line.querySelectorAll('a').forEach((a) => { a.addEventListener('click', (e) => { e.preventDefault(); act(a.dataset.k); }); a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(a.dataset.k); } }); });
    }
    // переключатель в меню настроек (menu.js, 26.11 14:27): место #menu-stats, рядом с кнопкой "Подробнее"
    const menu = document.getElementById('menu-stats');
    const grp = menu || document.querySelector('.bar .group'), hide = menu ? menu.firstChild : document.getElementById('btn-hide');
    if (grp) {
      tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.id = 'btn-stats';
      if (menu) { tbtn.className = 'km-row'; tbtn.innerHTML = '<span class="km-l">Статистика</span>'; } else tbtn.innerHTML = 'Стат<span class="wide">истика</span>';
      tbtn.setAttribute('aria-label', 'Статистика');
      tbtn.title = 'Анонимная статистика: нажми, чтобы выключить или включить. Долгое нажатие или правый клик - подробнее';
      tbtn.addEventListener('click', () => { if (lp === -1) { lp = 0; return; } toggle(); });   // долгое нажатие открыло окно - не переключаем
      tbtn.addEventListener('contextmenu', (e) => { e.preventDefault(); about(); });
      let lp = 0; tbtn.addEventListener('pointerdown', () => { lp = setTimeout(() => { lp = -1; about(); }, 650); });
      for (const t of ['pointerup', 'pointerleave', 'pointercancel']) tbtn.addEventListener(t, () => { if (lp > 0) { clearTimeout(lp); lp = 0; } });
      if (hide && hide.parentNode === grp) grp.insertBefore(tbtn, hide); else grp.appendChild(tbtn);
    }
    sync();
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
  window.__privacy = { about, toggle };   // кнопка "Подробнее" в меню (menu.js)
  return { about, toggle };
}
