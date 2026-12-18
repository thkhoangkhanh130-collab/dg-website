/* Dương Gia — xnkduonggia.vn
   Giá niêm yết + tình trạng kho đọc trực tiếp từ hệ thống DG Đặt Hàng (cổng công khai, không có giá đại lý).
   Nội dung tĩnh trong trang là bản chụp lúc dựng — trang vẫn hiển thị đầy đủ khi không kết nối được hệ thống. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbw6S1jHEfsWmsyHwW3COmzDLawIWZWzG35yVnyuU_TujN0s7rDlRUZu50-E4Uxyp0lBzQ/exec';
  var HOTLINE = '0973 929 321';
  var TTL = 10 * 60 * 1000;
  var EN = document.documentElement.lang === 'en';
  function L(vi, en) { return EN ? en : vi; }
  function numEn(s) { return EN ? String(s).replace(/(\d+),(\d{1,2})(?![\d,])/g, '$1.$2').replace(/(\d{1,3}(?:\.\d{3})+)(?![\d]|\.\d)/g, function (m) { return m.replace(/\./g, ','); }) : s; }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function fmt(n) { n = Number(n); return (isFinite(n) && n > 0) ? (EN ? n.toLocaleString('en-US') + ' VND' : n.toLocaleString('vi-VN') + ' đ') : L('Liên hệ', 'Contact us'); }
  function key(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stKey(tt) {
    tt = String(tt || '');
    if (tt === 'Còn hàng') return 'ok';
    if (tt === 'Sắp hết') return 'warn';
    if (tt === 'Sắp về') return 'info';
    return 'off';
  }
  function stLabel(tt) { var k = stKey(tt); return k === 'ok' ? L('Còn hàng', 'In stock') : k === 'warn' ? L('Sắp hết hàng', 'Low stock') : k === 'info' ? L('Sắp về hàng', 'Arriving soon') : L('Tạm hết hàng', 'Out of stock'); }
  function setStatus(el, tt) { if (!el) return; var k = stKey(tt); el.className = el.className.replace(/\bst-\w+\b/g, '').trim() + ' st-' + k; el.textContent = stLabel(tt); }
  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v })); } catch (e) { } }
  function load(k) { try { var o = JSON.parse(sessionStorage.getItem(k) || 'null'); return o && Date.now() - o.t < TTL ? o.v : null; } catch (e) { return null; } }

  function call(ten, args) {
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    return fetch(API, { method: 'POST', body: JSON.stringify({ token: '', ten: ten, args: args || {} }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        clearTimeout(timer);
        var j = JSON.parse(txt);
        if (!j.ok) { var e = new Error(EN ? 'The system could not process your request. Please call or Zalo ' + HOTLINE + '.' : (j.thongBao || 'Hệ thống chưa phản hồi.')); e.api = true; throw e; }
        return j.data;
      }, function (err) { clearTimeout(timer); throw err; });
  }
  function cached(ten) {
    var c = load('dg_' + ten); if (c) return Promise.resolve(c);
    return call(ten, { lang: 'vi' }).then(function (d) { store('dg_' + ten, d); return d; });
  }

  /* ---------- menu điện thoại ---------- */
  var burger = $('.burger'), drawer = $('#drawer');
  if (burger && drawer) burger.addEventListener('click', function () {
    var open = drawer.hidden; drawer.hidden = !open; burger.setAttribute('aria-expanded', String(open));
  });

  /* ---------- ưu đãi có thời hạn ---------- */
  $$('[data-until]').forEach(function (el) {
    var d = new Date(el.getAttribute('data-until') + 'T23:59:59+07:00');
    if (!isNaN(d) && Date.now() > d.getTime()) el.hidden = true;
  });

  /* ---------- trang mẫu gai: chọn cỡ ---------- */
  var pdEl = $('#pdata'), PD = null;
  if (pdEl) { try { PD = JSON.parse(pdEl.textContent); } catch (e) { PD = null; } }
  var showPrice = true;
  function renderSel() {
    if (!PD) return;
    var s = PD.skus[PD.sel] || PD.skus[0]; if (!s) return;
    $$('.sz').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-i')) === PD.sel)); });
    ['li', 'od', 'sw', 'td', 'rim', 'single', 'dual'].forEach(function (k) { var el = $('#kv-' + k); if (el) el.textContent = numEn(s[k] || '—'); });
    var pl = $('#p-pl'); if (pl) pl.textContent = L('Giá niêm yết · ', 'List price · ') + s.size + ' ' + s.pr;
    var pr = $('#p-price'); if (pr) pr.textContent = showPrice ? fmt(s.price) : L('Liên hệ', 'Contact us');
    setStatus($('#p-status'), s.status);
    var q = $('#p-quote'); if (q) q.href = q.getAttribute('data-base') + '?ma=' + encodeURIComponent(s.label);
  }
  $$('.sz').forEach(function (b) { b.addEventListener('click', function () { PD.sel = Number(b.getAttribute('data-i')); renderSel(); }); });
  if (PD) { var h0 = location.hash.slice(1); PD.skus.forEach(function (s, i) { if (h0 && s.anchor === h0) PD.sel = i; }); if (h0) renderSel(); }

  /* ---------- danh mục: lọc ---------- */
  var list = $('#sp-list'), F = { route: '', size: '', type: '', avail: false };
  function applyFilter(push) {
    if (!list) return;
    var cards = $$('.pc', list), n = 0;
    cards.forEach(function (c) {
      var st = c.getAttribute('data-status');
      var ok = (!F.route || c.getAttribute('data-route') === F.route) && (!F.size || c.getAttribute('data-size') === F.size) &&
        (!F.type || c.getAttribute('data-type') === F.type) && (!F.avail || st === 'ok' || st === 'warn');
      c.hidden = !ok; if (ok) n++;
    });
    var cnt = $('#f-count'); if (cnt) cnt.textContent = n + L(' quy cách', n === 1 ? ' size' : ' sizes');
    var em = $('#f-empty'); if (em) em.hidden = n > 0;
    $$('.chip[data-route]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-route') === F.route)); });
    if (push && window.history && history.replaceState) {
      var p = []; if (F.size) p.push('size=' + encodeURIComponent(F.size)); if (F.route) p.push('route=' + F.route); if (F.type) p.push('type=' + F.type); if (F.avail) p.push('avail=1');
      try { history.replaceState(null, '', location.pathname + (p.length ? '?' + p.join('&') : '')); } catch (e) { }
    }
  }
  function sortList() {
    if (!list) return;
    var rank = { ok: 0, warn: 0, info: 1, off: 2 };
    $$('.pc', list).sort(function (a, b) {
      return (rank[a.getAttribute('data-status')] - rank[b.getAttribute('data-status')]) || (Number(a.getAttribute('data-idx')) - Number(b.getAttribute('data-idx')));
    }).forEach(function (c) { list.appendChild(c); });
  }
  if (list) {
    var qs = {}; location.search.replace(/^\?/, '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) qs[p[0]] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    F.size = qs.size || ''; F.route = qs.route || ''; F.type = qs.type || ''; F.avail = qs.avail === '1';
    var fs = $('#f-size'), ft = $('#f-type'), fa = $('#f-avail');
    if (fs) { fs.value = F.size; fs.addEventListener('change', function () { F.size = fs.value; applyFilter(true); }); }
    if (ft) { ft.value = F.type; ft.addEventListener('change', function () { F.type = ft.value; applyFilter(true); }); }
    if (fa) { fa.checked = F.avail; fa.addEventListener('change', function () { F.avail = fa.checked; applyFilter(true); }); }
    $$('.chip[data-route]').forEach(function (b) { b.addEventListener('click', function () { F.route = b.getAttribute('data-route'); applyFilter(true); }); });
    var fr = $('#f-reset'); if (fr) fr.addEventListener('click', function () { F = { route: '', size: '', type: '', avail: false }; if (fs) fs.value = ''; if (ft) ft.value = ''; if (fa) fa.checked = false; applyFilter(true); });
    applyFilter(false);
  }

  /* ---------- trang chủ: hàng có sẵn ---------- */
  function applyFeatured() {
    $$('[data-featured]').forEach(function (box) {
      var lim = Number(box.getAttribute('data-limit')) || 8, n = 0;
      $$('.pc', box).forEach(function (c) { var st = c.getAttribute('data-status'), show = (st === 'ok' || st === 'warn') && n < lim; c.hidden = !show; if (show) n++; });
      var em = $('[data-featured-empty]'); if (em) em.hidden = n > 0;
    });
  }

  /* ---------- dữ liệu sống từ hệ thống ---------- */
  function stamp() {
    var d = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; };
    $$('.js-stamp').forEach(function (el) { el.textContent = L('Giá và tình trạng hàng cập nhật từ hệ thống lúc ', 'Prices and stock status updated from our system at ') + p(d.getHours()) + ':' + p(d.getMinutes()) + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + '.'; });
  }
  var needCat = $$('[data-sku]').length > 0 || !!PD;
  if (needCat) cached('catalog').then(function (data) {
    var map = {}; (data.san_pham || []).forEach(function (p) { map[key(p.ma_sp)] = p; });
    showPrice = data.hien_niem_yet !== false;
    $$('[data-sku]').forEach(function (el) {
      var p = map[el.getAttribute('data-sku')]; if (!p) return;
      var pe = $('.js-price', el); if (pe) pe.textContent = showPrice ? fmt(p.gia_niem_yet) : L('Liên hệ', 'Contact us');
      setStatus($('.js-status', el), p.tinh_trang);
      el.setAttribute('data-status', stKey(p.tinh_trang));
    });
    if (PD) { PD.skus.forEach(function (s) { var p = map[s.sku]; if (p) { s.price = p.gia_niem_yet; s.status = p.tinh_trang; } }); renderSel(); }
    sortList(); applyFilter(false); applyFeatured(); stamp();
  })['catch'](function () { /* giữ dữ liệu đã dựng sẵn */ });

  var tiers = $('[data-tiers]');
  if (tiers && !EN) cached('thongTin').then(function (d) {
    (d.hang_ds || []).forEach(function (h) {
      var box = $('.tier[data-tier="' + String(h.ten).replace(/"/g, '') + '"] .js-ql', tiers); if (!box || !h.quyen_loi) return;
      box.innerHTML = String(h.quyen_loi).split(/\s*·\s*|\n+/).filter(Boolean).map(function (x) { return '<li>' + esc(x.charAt(0).toUpperCase() + x.slice(1)) + '</li>'; }).join('');
    });
  })['catch'](function () { });

  /* ---------- form: yêu cầu báo giá / đăng ký đại lý → hệ thống DG Đặt Hàng ---------- */
  function phone(v) { v = String(v || '').replace(/[^\d+]/g, ''); if (v.indexOf('+84') === 0) v = '0' + v.slice(3); else if (/^84\d{9,10}$/.test(v)) v = '0' + v.slice(2); return v; }
  function val(f, n) { var el = f.elements[n]; return el ? String(el.value || '').trim() : ''; }
  $$('form[data-form]').forEach(function (f) {
    var kind = f.getAttribute('data-form'), msg = $('.msg', f), btn = $('button[type=submit]', f);
    function say(cls, html) { if (!msg) return; msg.className = 'msg full ' + cls; msg.innerHTML = html; msg.hidden = false; }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (val(f, 'website')) { say('ok', L('Dương Gia đã nhận thông tin.', 'Dương Gia has received your details.')); f.reset(); return; }
      var sdt = phone(val(f, 'dien_thoai')), ten = val(f, 'ten') || val(f, 'nguoi_lien_he');
      if (!ten) { say('err', L('Vui lòng nhập tên cửa hàng, đơn vị hoặc họ tên.', 'Please enter your business, organisation or full name.')); return; }
      if (!/^0\d{9,10}$/.test(sdt)) { say('err', L('Số điện thoại chưa đúng — cần 10–11 số, bắt đầu bằng 0.', 'Please enter a Vietnamese phone number (10–11 digits starting with 0, or +84). For international enquiries, email xuatnhapkhau.duonggia@gmail.com.')); return; }
      if (f.elements.consent && !f.elements.consent.checked) { say('err', L('Vui lòng đồng ý để Dương Gia dùng thông tin này liên hệ với bạn.', 'Please agree that Dương Gia may use this information to contact you.')); return; }
      var parts = kind === 'dai-ly'
        ? [L('[Website · Đăng ký đại lý]', '[Website EN · Đăng ký đại lý]'), val(f, 'loai_hinh'), val(f, 'mst') ? 'MST: ' + val(f, 'mst') : '', val(f, 'ghi_chu')]
        : [L('[Website · Yêu cầu báo giá]', '[Website EN · Yêu cầu báo giá]'), val(f, 'ma') ? 'Lốp: ' + val(f, 'ma') : '', val(f, 'so_luong') ? 'SL: ' + val(f, 'so_luong') : '', val(f, 'ghi_chu')];
      parts.splice(1, 0, 'Đã đồng ý CS bảo mật');
      var args = { ten: ten, nguoi_lien_he: val(f, 'nguoi_lien_he'), dien_thoai: sdt, tinh_thanh: val(f, 'tinh_thanh'), loai_xe: val(f, 'loai_xe'), ghi_chu: parts.filter(Boolean).join(' · ').slice(0, 300), lang: 'vi' };
      if (btn) btn.disabled = true; say('', L('Đang gửi…', 'Sending…'));
      call('dangKyDaiLy', args).then(function () {
        say('ok', EN ? '<b>Dương Gia has received your details.</b> We will contact ' + esc(sdt) + ' during business hours (Vietnam time). If urgent, please call or Zalo +84 ' + HOTLINE.slice(1) + '.' : '<b>Dương Gia đã nhận thông tin.</b> Chúng tôi sẽ liên hệ số ' + esc(sdt) + ' trong giờ làm việc. Cần gấp, vui lòng gọi hoặc Zalo ' + HOTLINE + '.');
        f.reset();
      })['catch'](function (err) {
        if (err && err.api) say('err', esc(err.message));
        else say('err', EN ? 'Could not send due to a connection error. Please call or Zalo <b>+84 ' + HOTLINE.slice(1) + '</b> — Dương Gia will help right away.' : 'Chưa gửi được do lỗi kết nối. Vui lòng gọi hoặc Zalo <b>' + HOTLINE + '</b> — Dương Gia sẽ hỗ trợ ngay.');
      }).then(function () { if (btn) btn.disabled = false; });
    });
  });
  var qma = $('#q-ma');
  if (qma) { var m = /[?&]ma=([^&]+)/.exec(location.search); if (m) qma.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); }
})();

/* Hiệu ứng mùa lễ 18/12/2026 — tuyết 18–31/12/2026, pháo hoa Tết 01/01–15/02/2027; tự tắt sau 15/02/2027 */
window.DG_MUA_LE = window.DG_MUA_LE || { vitri: "bl", le: 16, day: 16 };
(function () { try { var s = document.createElement("style"); s.textContent = "@media (max-width:640px){#dg-mua-le-nut{bottom:calc(70px + env(safe-area-inset-bottom,0px))!important}}"; document.head.appendChild(s); } catch (e) {} })();
/* Dương Gia · hiệu ứng mùa lễ (bản 1 · 18/12/2026)
   - Tuyết rơi: 18/12/2026 → 31/12/2026  · "Mừng Chúa Giáng Sinh 2026"
   - Pháo hoa Tết: 01/01/2027 → 15/02/2027 (hết mùng 10 Tết Đinh Mùi; mùng 1 = 06/02/2027) · "Chúc Mừng Năm Mới Đinh Mùi 2027"
   Ngày tính theo giờ Việt Nam. Hết mùa thì tự tắt, không cần gỡ mã.
   Lớp vẽ không nhận chuột/chạm (pointer-events:none) nên không chặn thao tác; có nút nhỏ để tắt/bật, nhớ theo từng máy.
   Tùy chỉnh trước khi nạp: window.DG_MUA_LE = { vitri:'bl'|'br'|'tl'|'tr', le:16, day:16, en:false|function, z:2147483000 } */
(function () {
  'use strict';
  if (window.__dgMuaLe) return;
  window.__dgMuaLe = 1;

  var CFG = window.DG_MUA_LE || {};
  var VITRI = CFG.vitri || 'bl', LE = CFG.le == null ? 14 : CFG.le, DAY = CFG.day == null ? 14 : CFG.day;
  var Z = CFG.z || 2147483000;
  var LICH = [
    { loai: 'tuyet', tu: '2026-12-18', den: '2026-12-31', vi: 'Mừng Chúa Giáng Sinh 2026', en: 'Merry Christmas 2026' },
    { loai: 'phao', tu: '2027-01-01', den: '2027-02-15', vi: 'Chúc Mừng Năm Mới Đinh Mùi 2027', en: 'Happy Lunar New Year 2027' }
  ];

  function homNay() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); }
  }
  function muaHienTai() {
    if (CFG.thu) { for (var j = 0; j < LICH.length; j++) if (LICH[j].loai === CFG.thu) return LICH[j]; }
    var d = homNay();
    for (var i = 0; i < LICH.length; i++) if (d >= LICH[i].tu && d <= LICH[i].den) return LICH[i];
    return null;
  }
  function laEN() {
    try { if (typeof CFG.en === 'function') return !!CFG.en(); if (CFG.en != null) return !!CFG.en; } catch (e) {}
    return /^en/i.test(document.documentElement.lang || '');
  }
  var BO_NHO = {};
  function docNho(k) { try { var v = localStorage.getItem(k); if (v != null) return v; } catch (e) {} return BO_NHO.hasOwnProperty(k) ? BO_NHO[k] : null; }
  function ghiNho(k, v) { BO_NHO[k] = v; try { localStorage.setItem(k, v); } catch (e) {} }
  var giamChuyenDong = false;
  try { giamChuyenDong = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var mua = null, cv = null, ctx = null, nut = null, chu = null, raf = 0, dangChay = false;
  var W = 0, H = 0, DPR = 1, nho = false, last = 0, hatTuyet = [], tenLua = [], manh = [], henPhao = 0, hanThuGon = 0;

  /* ---------- giao diện ---------- */
  var SVG_TUYET = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2M4.2 10.6l3.2-.6-1-3.2M19.8 13.4l-3.2.6 1 3.2M4.2 13.4l3.2.6-1 3.2M19.8 10.6l-3.2-.6 1-3.2"/></svg>';
  var SVG_PHAO = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 12V3M12 12l6.4-6.4M12 12h9M12 12l6.4 6.4M12 12v9M12 12l-6.4 6.4M12 12H3M12 12L5.6 5.6"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>';

  function themCSS() {
    if (document.getElementById('dg-mua-le-css')) return;
    var st = document.createElement('style');
    st.id = 'dg-mua-le-css';
    st.textContent =
      '#dg-mua-le-cv{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:' + Z + '}' +
      '#dg-mua-le-nut{position:fixed;z-index:' + (Z + 1) + ';display:inline-flex;align-items:center;gap:0;height:30px;max-width:31px;padding:0 7px;' +
      'border:1px solid rgba(217,171,79,.55);border-radius:15px;background:rgba(35,34,32,.86);color:#F3EDE0;box-shadow:0 2px 10px rgba(0,0,0,.18);' +
      'font:600 12px/1 "Be Vietnam Pro","Segoe UI",system-ui,-apple-system,sans-serif;letter-spacing:.01em;white-space:nowrap;overflow:hidden;cursor:pointer;' +
      'transition:max-width .45s ease,gap .45s ease,opacity .3s ease;-webkit-tap-highlight-color:transparent;opacity:.92}' +
      '#dg-mua-le-nut.mo{max-width:340px;gap:7px;padding-right:11px}' +
      '#dg-mua-le-nut .i{display:inline-flex;flex:none;color:#D9AB4F}' +
      '#dg-mua-le-nut.tat .i{color:#8f8a7e}' +
      '#dg-mua-le-nut .t{opacity:0;transition:opacity .3s ease}' +
      '#dg-mua-le-nut.mo .t{opacity:1}' +
      '#dg-mua-le-nut:focus-visible{outline:2px solid #D9AB4F;outline-offset:2px}' +
      '@media (hover:hover) and (pointer:fine){#dg-mua-le-nut:hover{max-width:340px;gap:7px;padding-right:11px;opacity:1}#dg-mua-le-nut:hover .t{opacity:1}}' +
      '@media print{#dg-mua-le-cv,#dg-mua-le-nut{display:none!important}}';
    (document.head || document.documentElement).appendChild(st);
  }
  function datViTri(el) {
    var sx = 'env(safe-area-inset-', p = function (n, s) { return 'calc(' + n + 'px + ' + sx + s + ',0px))'; };
    el.style.left = el.style.right = el.style.top = el.style.bottom = '';
    if (VITRI.charAt(0) === 't') el.style.top = p(DAY, 'top'); else el.style.bottom = p(DAY, 'bottom');
    if (VITRI.charAt(1) === 'l') el.style.left = p(LE, 'left'); else el.style.right = p(LE, 'right');
  }
  function loiChao() { return laEN() ? mua.en : mua.vi; }
  function khoaTat() { return 'dg_mua_le_' + mua.loai; }
  function dangBat() { var v = docNho(khoaTat()); return v == null ? !giamChuyenDong : v === '1'; }
  function moChu(ms, txt) {
    chu.textContent = txt || loiChao();
    nut.classList.add('mo');
    clearTimeout(hanThuGon);
    hanThuGon = setTimeout(function () { nut.classList.remove('mo'); }, ms);
  }
  function capNhatNut() {
    var bat = dangBat();
    nut.classList.toggle('tat', !bat);
    var goiY = laEN() ? (bat ? 'Tap to turn off the effect' : 'Tap to turn on the effect') : (bat ? 'Chạm để tắt hiệu ứng' : 'Chạm để bật hiệu ứng');
    nut.title = loiChao() + ' · ' + goiY;
    nut.setAttribute('aria-label', nut.title);
    nut.setAttribute('aria-pressed', bat ? 'true' : 'false');
  }
  function dungUI() {
    themCSS();
    nut = document.createElement('button');
    nut.type = 'button';
    nut.id = 'dg-mua-le-nut';
    nut.innerHTML = '<span class="i">' + (mua.loai === 'tuyet' ? SVG_TUYET : SVG_PHAO) + '</span><span class="t"></span>';
    chu = nut.querySelector('.t');
    datViTri(nut);
    nut.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var bat = !dangBat();
      ghiNho(khoaTat(), bat ? '1' : '0');
      capNhatNut();
      if (bat) { batDau(); moChu(3500); }
      else { dung(); moChu(2600, laEN() ? 'Effect off · tap to turn on' : 'Đã tắt hiệu ứng · chạm để bật'); }
    });
    document.body.appendChild(nut);
    capNhatNut();
    moChu(9000);
  }

  /* ---------- lớp vẽ ---------- */
  function dungCanvas() {
    cv = document.createElement('canvas');
    cv.id = 'dg-mua-le-cv';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');
    doKichThuoc();
  }
  function doKichThuoc() {
    W = window.innerWidth || document.documentElement.clientWidth || 360;
    H = window.innerHeight || document.documentElement.clientHeight || 640;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    nho = W < 560;
    if (!cv) return;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (mua && mua.loai === 'tuyet') khoiTaoTuyet(true);
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* Tuyết: vẽ sẵn bông tuyết. Nền sáng → xanh xám nhạt; nền tối → trắng. Bông lớn có hình tinh thể 6 cánh. */
  function nenSang() {
    try {
      var els = [document.body, document.documentElement];
      for (var i = 0; i < els.length; i++) {
        var c = getComputedStyle(els[i]).backgroundColor, m = c && c.match(/[\d.]+/g);
        if (!m || (m.length > 3 && +m[3] === 0)) continue;
        return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 > 0.55;
      }
    } catch (e) {}
    return true;
  }
  var mauTuyet = [];
  function veMauTuyet() {
    if (mauTuyet.length) return;
    var sang = CFG.nen ? CFG.nen === 'sang' : nenSang();
    var loi = sang ? '150,176,206' : '255,255,255', vien = sang ? '150,176,206' : '220,232,245';
    [2.4, 3.4].forEach(function (r) {           /* chấm tuyết mềm */
      var c = document.createElement('canvas'), s = Math.ceil(r * 2 + 4);
      c.width = c.height = s * 2;
      var g = c.getContext('2d'); g.scale(2, 2);
      var m = s / 2, gr = g.createRadialGradient(m, m, 0, m, m, r + 1);
      gr.addColorStop(0, 'rgba(' + loi + ',1)');
      gr.addColorStop(0.6, 'rgba(' + loi + ',.85)');
      gr.addColorStop(1, 'rgba(' + vien + ',0)');
      g.fillStyle = gr; g.beginPath(); g.arc(m, m, r + 1, 0, Math.PI * 2); g.fill();
      mauTuyet.push({ c: c, s: s });
    });
    (function () {                              /* bông tinh thể 6 cánh */
      var R = 6.5, s = 18, c = document.createElement('canvas');
      c.width = c.height = s * 2;
      var g = c.getContext('2d'); g.scale(2, 2); g.translate(s / 2, s / 2);
      g.strokeStyle = 'rgba(' + loi + ',' + (sang ? '.95' : '1') + ')'; g.lineWidth = 1.15; g.lineCap = 'round';
      for (var k = 0; k < 6; k++) {
        g.save(); g.rotate(k * Math.PI / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R);
        g.moveTo(0, -R * 0.55); g.lineTo(-2.1, -R * 0.55 - 2.1); g.moveTo(0, -R * 0.55); g.lineTo(2.1, -R * 0.55 - 2.1);
        g.stroke(); g.restore();
      }
      mauTuyet.push({ c: c, s: s, xoay: 1 });
    })();
  }
  function khoiTaoTuyet(giuCu) {
    veMauTuyet();
    var n = Math.round(Math.max(16, Math.min(nho ? 28 : 55, (W * H) / (nho ? 14000 : 26000))));
    if (!giuCu || !hatTuyet.length) hatTuyet = [];
    while (hatTuyet.length < n) hatTuyet.push(taoHat(true));
    hatTuyet.length = n;
  }
  function taoHat(rai) {
    var k = Math.random() < 0.5 ? 0 : (Math.random() < 0.62 ? 1 : 2);
    return {
      x: rnd(0, W), y: rai ? rnd(-H, H) : rnd(-40, -10), k: k,
      vy: rnd(0.35, 0.75) + k * 0.18, vx: rnd(-0.15, 0.15),
      pha: rnd(0, 6.28), bien: rnd(0.4, 1.1), a: k === 2 ? rnd(0.7, 0.95) : rnd(0.55, 0.9),
      goc: rnd(0, 6.28), vgoc: rnd(-0.012, 0.012), co: k === 2 ? rnd(0.8, 1.25) : 1
    };
  }
  function veTuyet(dt, t) {
    for (var i = 0; i < hatTuyet.length; i++) {
      var h = hatTuyet[i];
      h.y += h.vy * dt;
      h.x += (h.vx + Math.sin(t / 1600 + h.pha) * 0.35 * h.bien) * dt;
      if (h.y > H + 12 || h.x < -20 || h.x > W + 20) { hatTuyet[i] = taoHat(false); continue; }
      var m = mauTuyet[h.k];
      ctx.globalAlpha = h.a;
      if (m.xoay) {
        h.goc += h.vgoc * dt;
        var z = m.s * h.co;
        ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.goc); ctx.drawImage(m.c, -z / 2, -z / 2, z, z); ctx.restore();
      } else ctx.drawImage(m.c, h.x - m.s / 2, h.y - m.s / 2, m.s, m.s);
    }
    ctx.globalAlpha = 1;
  }

  /* Pháo hoa: đỏ – vàng – cam, nổ ở nửa trên màn hình, thưa để không rối mắt */
  var BANG_MAU = ['#E53935', '#E0A526', '#FF8F3A', '#F25C84', '#D4342C', '#F2C14E'];
  function henLanSau(t) { henPhao = t + (nho ? rnd(2600, 5200) : rnd(1900, 4200)); }
  function banTenLua() {
    var x = rnd(W * 0.1, W * 0.9), ty = rnd(H * 0.12, H * 0.42);
    tenLua.push({ x: x, y: H + 6, ty: ty, vy: -rnd(6.5, 8.5) * Math.min(1, H / 800 + 0.35), mau: BANG_MAU[(Math.random() * BANG_MAU.length) | 0], vet: [] });
  }
  function no(x, y, mau) {
    var n = nho ? (rnd(26, 38) | 0) : (rnd(38, 56) | 0), m2 = Math.random() < 0.45 ? BANG_MAU[(Math.random() * BANG_MAU.length) | 0] : mau;
    var tocDo = nho ? rnd(1.6, 2.6) : rnd(2, 3.2);
    for (var i = 0; i < n; i++) {
      var g = (i / n) * Math.PI * 2 + rnd(-0.08, 0.08), v = tocDo * rnd(0.55, 1);
      manh.push({ x: x, y: y, px: x, py: y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, song: 0, tuoi: rnd(55, 85), mau: i % 3 === 0 ? m2 : mau, r: rnd(1.2, 2) });
    }
  }
  function vePhao(dt, t) {
    if (t >= henPhao) { banTenLua(); if (!nho && Math.random() < 0.25) banTenLua(); henLanSau(t); }
    ctx.lineCap = 'round';
    for (var i = tenLua.length - 1; i >= 0; i--) {
      var r = tenLua[i];
      r.vet.push(r.x, r.y); if (r.vet.length > 12) r.vet.splice(0, 2);
      r.y += r.vy * dt; r.vy *= Math.pow(0.985, dt); r.x += Math.sin(r.y / 40) * 0.15 * dt;
      ctx.globalAlpha = 0.75; ctx.strokeStyle = r.mau; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(r.vet[0], r.vet[1]); ctx.lineTo(r.x, r.y); ctx.stroke();
      if (r.y <= r.ty || r.vy > -1.2) { no(r.x, r.y, r.mau); tenLua.splice(i, 1); }
    }
    for (var j = manh.length - 1; j >= 0; j--) {
      var p = manh[j];
      p.px = p.x; p.py = p.y;
      p.vx *= Math.pow(0.975, dt); p.vy = p.vy * Math.pow(0.975, dt) + 0.035 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.song += dt;
      var con = 1 - p.song / p.tuoi;
      if (con <= 0) { manh.splice(j, 1); continue; }
      var a = Math.min(1, con * 1.4) * 0.85;
      if (con < 0.3 && Math.random() < 0.35) a *= 0.35;
      ctx.globalAlpha = a; ctx.strokeStyle = p.mau; ctx.lineWidth = p.r;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x + (p.x - p.px) * 0.6, p.y + (p.y - p.py) * 0.6); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- vòng chạy ---------- */
  function khung(t) {
    if (!dangChay) return;
    raf = requestAnimationFrame(khung);
    var dt = last ? Math.min(3, (t - last) / 16.667) : 1;
    last = t;
    ctx.clearRect(0, 0, W, H);
    if (mua.loai === 'tuyet') veTuyet(dt, t); else vePhao(dt, t);
  }
  function batDau() {
    if (dangChay || !mua || !dangBat() || document.hidden) return;
    if (!cv) dungCanvas();
    cv.style.display = '';
    if (mua.loai === 'tuyet') khoiTaoTuyet(true); else { tenLua = []; manh = []; henPhao = 0; }
    dangChay = true; last = 0;
    raf = requestAnimationFrame(khung);
  }
  function dung() {
    dangChay = false;
    cancelAnimationFrame(raf);
    if (ctx) ctx.clearRect(0, 0, W, H);
    if (cv) cv.style.display = 'none';
  }
  function goBo() {
    dung();
    if (cv) { cv.remove(); cv = null; ctx = null; }
    if (nut) { nut.remove(); nut = null; }
  }
  function kiemTraMua() {
    var m = muaHienTai();
    if ((m && m.loai) === (mua && mua.loai)) return;
    goBo(); mua = m; hatTuyet = []; tenLua = []; manh = [];
    if (!mua) return;
    dungUI(); batDau();
  }
  function khoiDong() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', khoiDong); return; }
    kiemTraMua();
    var hen = 0;
    window.addEventListener('resize', function () { clearTimeout(hen); hen = setTimeout(doKichThuoc, 150); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) dung(); else batDau(); });
    setInterval(kiemTraMua, 5 * 60 * 1000);
    window.DG_MUA_LE_API = { tat: function () { ghiNho(khoaTat(), '0'); capNhatNut(); dung(); }, bat: function () { ghiNho(khoaTat(), '1'); capNhatNut(); batDau(); }, mua: function () { return mua && mua.loai; } };
  }
  khoiDong();
})();
