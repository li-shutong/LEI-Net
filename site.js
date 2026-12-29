(() => {
  const zh = document.documentElement.lang === 'zh-Hans';
  const picker = document.querySelector('.months');
  const choices = [...picker.querySelectorAll('button')];
  const plot = document.querySelector('.plot');
  const curve = document.querySelector('#curve');
  const label = document.querySelector('#date');
  let current = choices.findIndex(button => button.getAttribute('aria-pressed') === 'true');

  function showMonth(index, focus = false) {
    current = (index + choices.length) % choices.length;
    const selected = choices[current];
    choices.forEach(button => button.setAttribute('aria-pressed', button === selected));
    const path = 'docs/panels/profile-' + selected.dataset.month + '.png';
    plot.href = curve.src = path;
    label.textContent = selected.dataset.date;
    curve.alt = label.textContent + (zh ? ' · 电子密度剖面' : ' · Electron density profile');
    if (focus) selected.focus();
  }

  picker.hidden = false;
  choices.forEach((button, i) => {
    button.addEventListener('click', () => showMonth(i));
    button.addEventListener('keydown', event => {
      const next = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: choices.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      showMonth(next, true);
    });
  });
  for (const [id, delta] of [['left', -1], ['right', 1]]) {
    const button = document.getElementById(id);
    button.hidden = false;
    button.addEventListener('click', () => showMonth(current + delta));
  }
  const otherLanguage = document.querySelector('#switch');
  const month = Number(new URLSearchParams(location.search).get('month'));
  if (Number.isInteger(month) && month >= 1 && month <= 12) showMonth(month - 1);
  otherLanguage.addEventListener('click', () => {
    const target = new URL(otherLanguage.href);
    target.searchParams.set('month', current + 1);
    otherLanguage.href = target.href;
  });

  const dialog = document.querySelector('dialog');
  if (typeof dialog.showModal === 'function') {
    document.querySelectorAll('a.detail').forEach(link => {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        const label = link.getAttribute('aria-label') || link.querySelector('img')?.alt || link.textContent;
        dialog.querySelector('strong').textContent = label;
        const image = dialog.querySelector('img');
        image.alt = label;
        dialog.querySelector('#original').href = image.src = link.href;
        dialog.showModal();
      });
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  document.querySelectorAll('.copy').forEach(button => {
    const label = button.querySelector('span');
    const initial = label.textContent;
    let timer;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const code = button.parentElement.querySelector('code');
      try {
        await navigator.clipboard.writeText(code.textContent);
        label.textContent = zh ? '已复制' : 'Copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        label.textContent = zh ? '已选中，请复制' : 'Selected, copy manually';
      }
      clearTimeout(timer);
      timer = setTimeout(() => { label.textContent = initial; }, 2500);
    });
  });
})();
