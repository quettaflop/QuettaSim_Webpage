const copyCitation = document.querySelector('#copy-citation');
const bibtex = document.querySelector('#bibtex');
let resetLabel;
copyCitation.hidden = false;
copyCitation.addEventListener('click', async () => {
  clearTimeout(resetLabel);
  try {
    await navigator.clipboard.writeText(bibtex.textContent);
    copyCitation.textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren(bibtex);
    copyCitation.textContent = 'Selected · Copy manually';
  }
  resetLabel = setTimeout(() => {
    copyCitation.textContent = 'Copy BibTeX';
  }, 2500);
});
