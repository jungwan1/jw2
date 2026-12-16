/* After a successful lead send, remember it for 30 days and replace contact forms. */
(function(){
  var KEY = 'jy_hs_applied';
  var MAX_AGE = 30 * 24 * 60 * 60 * 1000;
  var TEL = 'tel:01095921038';
  var PHONE = '010-9592-1038';

  function digits(phone){
    return String(phone == null ? '' : phone).replace(/\D/g, '');
  }

  function lang(){
    var value = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    if (value.indexOf('zh') === 0) return 'zh';
    if (value.indexOf('en') === 0) return 'en';
    return 'ko';
  }

  function readRaw(){
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      var phoneDigits = digits(data.phoneDigits);
      var ts = Number(data.ts);
      if (!phoneDigits || !isFinite(ts)) return null;
      return {ts: ts, phoneDigits: phoneDigits};
    } catch (e) {
      return null;
    }
  }

  function isFresh(rec){
    if (!rec) return false;
    var age = Date.now() - rec.ts;
    return age < MAX_AGE && age > -60000;
  }

  function fillNotice(el){
    while (el.firstChild) el.removeChild(el.firstChild);
    var which = lang();
    var lead = '신청이 접수됐어요. 곧 연락드릴게요. 급하시면 ';
    if (which === 'en') lead = 'Your request has been received. We will contact you soon. If urgent, call ';
    if (which === 'zh') lead = '申请已收到，我们会尽快联系您。如有急事请拨打 ';
    el.appendChild(document.createTextNode(lead));
    var link = document.createElement('a');
    link.href = TEL;
    link.textContent = PHONE;
    el.appendChild(link);
  }

  function hide(el){
    if (el) el.classList.add('applied-hidden');
  }

  function showNote(parent, before){
    if (!parent) return null;
    var note = null;
    for (var i = 0; i < parent.children.length; i++) {
      if (parent.children[i].classList.contains('applied-note')) {
        note = parent.children[i];
        break;
      }
    }
    if (!note) {
      note = document.createElement('p');
      note.className = 'applied-note';
      note.setAttribute('role', 'status');
      note.tabIndex = -1;
      if (before && before.parentNode === parent) parent.insertBefore(note, before);
      else parent.appendChild(note);
    }
    fillNotice(note);
    return note;
  }

  function hideLabeled(id){
    var input = document.getElementById(id);
    if (!input) return;
    hide(input);
    var label = document.querySelector('label[for="' + id + '"]');
    if (label) hide(label);
  }

  function hideCalcField(id){
    var input = document.getElementById(id);
    if (!input) return;
    var wrap = input.closest ? (input.closest('.inp') || input) : input;
    hide(wrap);
    var label = wrap.previousElementSibling;
    if (label && label.tagName === 'LABEL') hide(label);
  }

  function pageNote(){
    var notes = document.querySelectorAll('.applied-note');
    for (var i = 0; i < notes.length; i++) {
      var node = notes[i];
      var shown = true;
      var parent = node;
      while (parent && parent !== document.body) {
        if (parent.hidden || (parent.classList && parent.classList.contains('applied-hidden'))) {
          shown = false;
          break;
        }
        parent = parent.parentElement;
      }
      if (!shown) continue;
      var style = window.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      return node;
    }
    return null;
  }

  function ensureStyle(){
    if (document.getElementById('applied-note-style')) return;
    var style = document.createElement('style');
    style.id = 'applied-note-style';
    style.textContent = '.applied-hidden{display:none !important}.applied-note{margin:10px 0 0;padding:12px 14px;border:1px solid #e3dcd0;border-radius:12px;background:#fff;color:#121816;font-size:14.5px;line-height:1.55;font-weight:600;word-break:keep-all}.applied-note a{color:#173f32;font-weight:800;white-space:nowrap}.applied-note:focus{outline:3px solid #c6b08a;outline-offset:3px}';
    document.head.appendChild(style);
  }

  function hideLeadForms(){
    document.querySelectorAll('form.quick-form').forEach(function(form){
      hide(form);
      showNote(form.parentNode, form);
    });

    var consult = document.getElementById('consultForm');
    if (consult) hide(consult);

    var eligName = document.getElementById('eligName');
    if (eligName) {
      hideLabeled('eligName');
      hideLabeled('eligPhone');
      var agree = document.getElementById('eligAgree');
      if (agree && agree.closest) hide(agree.closest('.chk'));
      var send = document.getElementById('eligSend');
      var fieldset = send && send.closest ? send.closest('fieldset') : null;
      if (fieldset) {
        var details = fieldset.querySelector('details');
        hide(details);
        hide(document.getElementById('eligErr'));
        hide(send);
        var legend = fieldset.querySelector('legend');
        showNote(fieldset, legend ? legend.nextSibling : fieldset.firstChild);
      }
    }

    var calcName = document.getElementById('name');
    var calcBtn = document.getElementById('calcBtn');
    if (calcName && calcBtn) {
      var nameWrap = calcName.closest ? calcName.closest('.inp') : null;
      var nameLabel = nameWrap && nameWrap.previousElementSibling;
      var prompt = nameLabel && nameLabel.previousElementSibling;
      if (prompt && prompt.classList.contains('sec-s')) hide(prompt);
      hideCalcField('name');
      hideCalcField('phone');
      var calcAgree = document.getElementById('agree');
      if (calcAgree && calcAgree.closest) hide(calcAgree.closest('.chk'));
      var privacy = document.querySelector('#calc details:not(.assets)');
      hide(privacy);
      hide(document.getElementById('err2'));
      showNote(document.getElementById('calc'), calcBtn);
    }
  }

  window.jyHsDuplicateSource = function(source, phone){
    var rec = readRaw();
    var phoneDigits = digits(phone);
    var text = source == null ? '' : String(source);
    if (rec && phoneDigits && phoneDigits === rec.phoneDigits && text.indexOf('[중복] ') !== 0) {
      return '[중복] ' + text;
    }
    return text;
  };

  window.jyHsAppliedActive = function(){
    return isFresh(readRaw());
  };

  window.jyHsRemember = function(phone){
    var phoneDigits = digits(phone);
    if (!phoneDigits) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ts: Date.now(), phoneDigits: phoneDigits}));
    } catch (e) {}
    window.jyHsApplyAppliedState();
  };

  window.jyHsApplyAppliedState = function(){
    if (!isFresh(readRaw())) return;
    ensureStyle();
    hideLeadForms();
  };

  if (!document.documentElement.getAttribute('data-applied-bound')) {
    document.documentElement.setAttribute('data-applied-bound', '1');
    document.addEventListener('click', function(e){
      if (!window.jyHsAppliedActive()) return;
      var target = e.target;
      if (!target || !target.closest) return;
      if (!target.closest('.js-consult')) return;
      e.preventDefault();
      e.stopPropagation();
      var note = pageNote();
      if (!note) {
        window.location.href = TEL;
        return;
      }
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      note.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'center'});
      note.focus({preventScroll: true});
    }, true);
  }

  ensureStyle();
  window.jyHsApplyAppliedState();
})();
