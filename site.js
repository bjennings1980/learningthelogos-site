// Learning λόγος website: mobile menu and the tap-a-word reader on the home page.
(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var panel = document.getElementById('parse');
  if (!panel) return;
  var words = document.querySelectorAll('.word');
  function show(w) {
    words.forEach(function (x) { x.setAttribute('aria-pressed', x === w ? 'true' : 'false'); });
    panel.innerHTML = '';
    var lemma = document.createElement('span'); lemma.className = 'lemma greek'; lemma.textContent = w.dataset.lemma;
    var gloss = document.createElement('span'); gloss.className = 'gloss'; gloss.textContent = '\u201c' + w.dataset.gloss + '\u201d';
    var detail = document.createElement('span'); detail.className = 'detail';
    detail.textContent = w.dataset.parse + ' \u2003 Strong\u2019s ' + w.dataset.strongs;
    panel.appendChild(lemma); panel.appendChild(gloss); panel.appendChild(detail);
  }
  words.forEach(function (w) { w.addEventListener('click', function () { show(w); }); });
})();
