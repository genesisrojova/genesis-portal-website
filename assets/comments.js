(function () {
  // floating "comment anywhere" widget — INTERNAL ONLY.
  // Enabled with ?internal=1 in the URL (e.g. for your own review).
  // Client-facing production shows no comment button.
  if (!new URLSearchParams(location.search).has('internal')) return;
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/assets/comments.css';
  document.head.appendChild(css);
  // floating "comment anywhere" widget: click icon, click any element, type, send
  var btn = document.createElement('button');
  btn.className = 'cbtn';
  btn.title = 'Comments';
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-5 4V6a2 2 0 0 1 2-2z"/></svg>';
  document.body.appendChild(btn);
  var badge = document.createElement('span');
  badge.className = 'badge';
  badge.style.display = 'none';
  btn.appendChild(badge);

  var panel = document.createElement('div');
  panel.className = 'cpanel';
  panel.innerHTML = '<h4>Comments</h4><button class="cnew">Add a comment</button><div class="clist"><div class="cempty">No comments yet.</div></div>';
  document.body.appendChild(panel);

  var pop = document.createElement('div');
  pop.className = 'cpop';
  pop.innerHTML = '<div class="ctx"></div><textarea placeholder="Your comment…"></textarea>'
    + '<div class="row"><button class="cancel">Cancel</button><button class="send">Save</button></div>';
  document.body.appendChild(pop);

  var target = null, picking = false, lastHover = null;

  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  function loadComments() {
    fetch('/api/comments').then(function (r) { return r.json(); }).then(function (rows) {
      var list = panel.querySelector('.clist');
      if (!Array.isArray(rows) || !rows.length) { list.innerHTML = '<div class="cempty">No comments yet.</div>'; badge.style.display = 'none'; return; }
      list.innerHTML = rows.map(function (c) {
        return '<div class="citem">' + (c.section ? '<div class="who">on “' + esc(c.section) + '”</div>' : '') + esc(c.message) + '</div>';
      }).join('');
      badge.style.display = 'flex';
      badge.textContent = rows.length;
    }).catch(function () { panel.querySelector('.clist').innerHTML = '<div class="cempty">Could not load comments.</div>'; });
  }
  loadComments();

  function pick(e) {
    if (!picking || e.target.closest('.cbtn') || e.target.closest('.cpop')) return;
    e.preventDefault(); e.stopPropagation();
    target = e.target;
    pop.style.left = Math.min(e.clientX + 12, innerWidth - 320) + 'px';
    pop.style.top = Math.min(e.clientY + 12, innerHeight - 220) + 'px';
    pop.querySelector('.ctx').textContent = '“' + (target.textContent || '').trim().slice(0, 60) + '”';
    stopPicking();
    pop.classList.add('open');
    pop.querySelector('textarea').focus();
  }
  function hover(e) {
    if (lastHover) lastHover.classList.remove('pick-hover');
    if (e.target.closest('.cbtn') || e.target.closest('.cpop')) return;
    lastHover = e.target; lastHover.classList.add('pick-hover');
  }
  function stopPicking() {
    picking = false;
    document.body.classList.remove('picking');
    document.removeEventListener('mousemove', hover, true);
    if (lastHover) { lastHover.classList.remove('pick-hover'); lastHover = null; }
  }

  btn.addEventListener('click', function () {
    if (panel.classList.contains('open')) { panel.classList.remove('open'); return; }
    panel.classList.add('open');
    pop.classList.remove('open');
  });
  panel.querySelector('.cnew').addEventListener('click', function () {
    panel.classList.remove('open');
    picking = true;
    document.body.classList.add('picking');
    document.addEventListener('mousemove', hover, true);
  });
  document.addEventListener('click', pick, true);
  pop.querySelector('.cancel').addEventListener('click', function () { pop.classList.remove('open'); });
  pop.querySelector('.send').addEventListener('click', function () {
    var msg = pop.querySelector('textarea').value.trim();
    if (!msg || !target) return;
    var ctx = (target.textContent || '').trim().slice(0, 80);
    fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ section: ctx, message: msg })
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(r); })
      .then(function () { loadComments(); })
      .catch(function () { alert('Could not save your comment. Please try again.'); });
    pop.classList.remove('open');
    pop.querySelector('textarea').value = '';
    panel.classList.add('open');
  });
})();
