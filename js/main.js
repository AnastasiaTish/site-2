// js/main.js
(function () {
  'use strict';

  const MONTH_NAMES = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  const FILTER_NAMES = ['type', 'duration', 'month'];

  function plural(n, forms) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }

  function monthLabel(key) {
    const parts = key.split('-');
    return MONTH_NAMES[Number(parts[1]) - 1] + ' ' + parts[0];
  }

  function hasOption(select, value) {
    return Array.prototype.some.call(select.options, function (opt) {
      return opt.value === value;
    });
  }

  function matchDuration(days, value) {
    switch (value) {
      case '1': return days === 1;
      case '2-3': return days >= 2 && days <= 3;
      case '4+': return days >= 4;
      default: return true;
    }
  }

  function initCatalog() {
    const form = document.getElementById('tour-filters');
    const list = document.getElementById('tour-list');
    if (!form || !list) return;

    const status = document.getElementById('filter-status');
    const empty = document.getElementById('filter-empty');
    const emptyReset = document.getElementById('filter-empty-reset');
    const monthSelect = form.elements.month;

    const tours = Array.from(list.querySelectorAll('[data-tour]')).map(function (el) {
      const dateEls = Array.from(el.querySelectorAll('.tour-card__dates time[datetime]'));
      const months = dateEls.map(function (t) {
        return t.getAttribute('datetime').slice(0, 7);
      });
      return {
        el: el,
        types: (el.dataset.type || '').split(/\s+/).filter(Boolean),
        days: Number(el.dataset.days) || 0,
        months: Array.from(new Set(months)),
        dateEls: dateEls
      };
    });

    // Месяцы для фильтра собираются из дат в карточках
    const allMonths = Array.from(new Set(
      tours.reduce(function (acc, t) { return acc.concat(t.months); }, [])
    )).sort();

    allMonths.forEach(function (key) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = monthLabel(key);
      monthSelect.appendChild(opt);
    });

    // Начальные значения из адресной строки (?type=kids&duration=2-3&month=2025-07)
    const params = new URLSearchParams(window.location.search);
    FILTER_NAMES.forEach(function (name) {
      const value = params.get(name);
      const field = form.elements[name];
      if (value && field && hasOption(field, value)) field.value = value;
    });

    function getValues() {
      return {
        type: form.elements.type.value,
        duration: form.elements.duration.value,
        month: form.elements.month.value
      };
    }

    function updateUrl(values) {
      if (!window.history || !window.history.replaceState) return;
      const p = new URLSearchParams();
      FILTER_NAMES.forEach(function (name) {
        if (values[name]) p.set(name, values[name]);
      });
      const query = p.toString();
      const url = window.location.pathname + (query ? '?' + query : '') + window.location.hash;
      window.history.replaceState(null, '', url);
    }

    function apply() {
      const v = getValues();
      let visible = 0;

      tours.forEach(function (t) {
        const ok =
          (!v.type || t.types.indexOf(v.type) !== -1) &&
          matchDuration(t.days, v.duration) &&
          (!v.month || t.months.indexOf(v.month) !== -1);

        t.el.hidden = !ok;
        if (ok) visible += 1;

        t.dateEls.forEach(function (timeEl) {
          const li = timeEl.closest('li');
          if (!li) return;
          const match = Boolean(v.month) && timeEl.getAttribute('datetime').indexOf(v.month) === 0;
          li.classList.toggle('is-match', match);
        });
      });

      if (visible === 0) {
        status.textContent = 'Туров не найдено';
      } else if (visible === tours.length) {
        status.textContent = 'Показаны все ' + visible + ' ' + plural(visible, ['тур', 'тура', 'туров']);
      } else {
        status.textContent =
          plural(visible, ['Найден', 'Найдено', 'Найдено']) + ' ' +
          visible + ' ' + plural(visible, ['тур', 'тура', 'туров']) +
          ' из ' + tours.length;
      }

      if (empty) empty.hidden = visible !== 0;
      updateUrl(v);
    }

    form.addEventListener('change', apply);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      apply();
    });

    // Событие reset срабатывает до сброса значений — применяем на следующем такте
    form.addEventListener('reset', function () {
      window.setTimeout(apply, 0);
    });

    if (emptyReset) {
      emptyReset.addEventListener('click', function () {
        form.reset();
        window.setTimeout(function () {
          apply();
          form.elements.type.focus();
        }, 0);
      });
    }

    form.hidden = false;
    apply();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCatalog);
  } else {
    initCatalog();
  }
})();
// js/main.js — заменить завершающий блок запуска (от «if (document.readyState === 'loading')» до конца) на этот код

  function initTourPage() {
    const select = document.getElementById('f-date');
    const buttons = document.querySelectorAll('[data-pick-date]');
    if (!select || !buttons.length) return;

    const status = document.getElementById('f-date-status');
    const formSection = document.getElementById('zayavka');
    const nameField = document.getElementById('f-name');
    const reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function announce() {
      if (!status) return;
      const opt = select.options[select.selectedIndex];
      status.textContent = select.value && select.value !== 'other'
        ? 'Выбрана дата: ' + opt.textContent
        : '';
    }

    // Дата из адресной строки (?date=2025-07-12)
    const preset = new URLSearchParams(window.location.search).get('date');
    if (preset && hasOption(select, preset)) {
      select.value = preset;
      announce();
    }

    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        const value = btn.getAttribute('data-pick-date');
        if (!hasOption(select, value)) return;
        select.value = value;
        announce();
        if (formSection) {
          formSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
        if (nameField) nameField.focus({ preventScroll: true });
      });
    });

    select.addEventListener('change', announce);
  }

  function init() {
    initCatalog();
    initTourPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
