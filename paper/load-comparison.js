(() => {
  const figure = document.querySelector('.load-demo');
  const controls = figure.querySelectorAll('[data-sessions]');
  const rows = figure.querySelectorAll('.load-row');
  // Table 8(b), layouts B and D: measured and simulated output tokens/s.
  const measurements = {
    96: [789, 768, 848, 768],
    192: [1109, 1058, 1293, 1159]
  };
  for (const control of controls) {
    control.addEventListener('click', () => {
      const sessions = control.dataset.sessions;
      const values = measurements[sessions];
      for (const button of controls) button.setAttribute('aria-pressed', String(button === control));
      rows.forEach((row, i) => {
        row.querySelector('i').style.setProperty('--share', (100 * values[i] / 1400) + '%');
        row.querySelector('b').textContent = values[i].toLocaleString('en-US');
      });
      figure.querySelector('#load-summary').textContent =
        'At ' + sessions + ' sessions, the two layouts deliver ' +
        values[0].toLocaleString('en-US') + ' and ' + values[2].toLocaleString('en-US') +
        ' output tokens/s respectively.';
    });
  }
})();
