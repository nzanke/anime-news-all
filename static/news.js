// アニメニュース検索：newsall.json を読み、まとまり（色のボタン）・項目（その下のボタン。複数可）・検索・サイトでその場で絞り込む
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var PAGE = 200, all = [], res = [], shown = 0, grp = '', picked = {}, ex = {}, SEL = {}, SUB = {}, G = {}, GI = {}, groups = [];
  var HUE = window.HUE || {};
  // 項目の印（一覧の左に出す。記事の最初の項目）
  var AB = { '制作決定（テレビアニメ化）': 'TV', '制作決定（映画化）': '映画', '制作決定（その他）': '決', '放送・公開日': '日', 'キャスト公開': '声', 'SNS開設': 'SNS', 'アニソン': '歌', 'スタッフ': 'ス', '主題歌・音楽': '♪', '映像解禁': '映', 'ビジュアル公開': '絵', '原作': '原', '各話レビュー・反応': '話',
    '舞台あいさつ': '壇', '上映会': '上', '再上映': '再', '先行上映': '先', '映画祭': '祭', 'ライブ・コンサート': 'LV', '大型催し・ステージ': '催', '特番': '番', '同時視聴会': '視', 'イベントレポート': 'レポ', '展覧会': '展', '原画展': '原画', '展示情報': '示', 'コスプレ': 'コ',
    'フィギュア・模型': '模', 'グッズ・アパレル・雑貨': '品', '飲食・食品コラボ': '食', '企業・自治体・観光コラボ': '連', 'コラボビジュアル公開': 'コ絵', 'コラボグッズ': 'コ品', 'Blu-ray・書籍': '盤', '入場者特典': '特', '劇場販売商品': '劇', '雑誌特集': '誌', 'ゲーム': 'G',
    '配信': '配', '無料配信': '無', 'テレビ放送': 'TV放', '映画興行': '興', 'ランキング・チャート': '位', '発行部数': '部', '受賞・顕彰': '賞',
    '会社・経営': '社', '決算': '決算', '政策・行政': '政', '権利・AI': '権', '市場・産業': '業', '海外の反応・海外展開': '外', '訃報': '訃', '社会': '会',
    'インタビュー': '問', 'コメント': '言', '声優ニュース': '優', 'コラム・解説': '記', '芸能・スポーツ×アニメ': '芸', '受賞・興行': '賞', 'ビジネス': '業', '政治': '政', 'コラム': '記', '海外の反応': '外', '未分類': '他', 'コメント公開': '言', 'スタッフ公開': 'ス', '音楽情報公開': '♪', '再放送・再配信': '再放', 'コラボビジュアル': 'コ絵', 'その他コラボ': 'コラ', '紙媒体': '紙', 'ビデオソフト': '盤', '音楽ソフト': 'CD', 'くじ': 'くじ', 'フェア・ポップアップ': '店', 'その他アイテム': '品' };
  // RSS の分類（大カテゴリ）の印
  ['エンタメ:エ', '訃報・人事:訃', '社会:社', '経済:経', 'IT:IT', '国際:国', '中国・韓国:中韓', '政治:政', '地方・地域:地', 'サイエンス:科', 'スポーツ:ス', 'その他:他'].forEach(function (x) { x = x.split(':'); AB[x[0]] = x[1]; });
  var WD = '日月火水木金土';
  // ×で非表示にした記事（このブラウザに記録。キーは記事のリンク）
  var HID = (function () { try { return JSON.parse(localStorage.getItem('ans_hide') || '{}'); } catch (x) { return {}; } })(), showHid = false;
  function saveHid() { try { localStorage.setItem('ans_hide', JSON.stringify(HID)); } catch (x) {} }
  function urls(e) { return [e.u].concat((e._f || []).map(function (f) { return f.u; })); }
  function isHid(e) { return !!HID[e.u]; }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/[\s・!！?？:：~〜～\-－「」『』【】]/g, ''); }
  function hue(i) { return HUE[GI[i]] || 70; }
  // 媒体はファビコンで示す（RSSリーダーと同じ仕様。媒体名はファビコンに重ねると出る）
  function host(u) { try { return new URL(u).hostname; } catch (x) { return ''; } }
  function fav(u, s) { var h = host(u); return '<img class="fav" src="https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=32" alt="" width="14" height="14" loading="lazy" title="' + esc(s || h) + '">'; }
  function row(e) {   // 一記事一行：日付・ファビコン・見出し（はみ出しは…）・作品名・伝えた記事の数
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(e.d || '');
    var dd = m ? +m[2] + '/' + +m[3] + '<small>' + WD[new Date(+m[1], +m[2] - 1, +m[3]).getDay()] + '</small>' : '<span class="dq">—</span>';
    var os = (e.o || []).concat([].concat.apply([], (e._f || []).map(function (f) { return [[f.s, f.u, f.t]].concat(f.o || []); })));
    var cnt = e._c || e.c;
    var more = os.length ? '<ul class="olist" hidden>' + os.map(function (o) { return '<li>' + fav(o[1], o[0]) + '<a href="' + esc(o[1]) + '" target="_blank" rel="noopener" title="' + esc(o[0]) + '">' + esc(o[2]) + '</a></li>'; }).join('') + '</ul>' : '';
    return '<li class="ur' + (isHid(e) ? ' hid' : '') + '" data-u="' + esc(e.u) + '" data-us="' + esc(urls(e).join('\n')) + '"><span class="ud">' + dd + '</span>' + fav(e.u, e.s) +
      '<span class="sb"><span class="ln"><a class="un" href="' + esc(e.u) + '" target="_blank" rel="noopener" title="' + esc(e.t + '（' + e.s + '）') + '">' + esc(e.t) + '</a>' +
      '<span class="meta">' +   // 一覧に分野の札は出さない（2026-12-18）    // 作品名（キーワード）は表示しない（折り畳みと検索には使う。2026-12-18）

      '<button type="button" class="hx" data-hx="' + (isHid(e) ? '0' : '1') + '" title="' + (isHid(e) ? '表示に戻す' : 'この記事を非表示にする') + '">' + (isHid(e) ? '↺' : '×') + '</button>' +
      (cnt ? '<button type="button" class="cn' + (cnt >= 4 ? ' hot' : '') + '" aria-expanded="false" title="同じ話題・同じ日の同じ作品の記事の数（押すと見出しを全部広げる）">' + cnt + '件</button>' : '') + '</span></span>' +
      more + '</span></li>';
  }
  document.addEventListener('click', function (ev) {   // 青い件数を押すと、同じ話題の見出しを広げる・たたむ
    var b = ev.target.closest && ev.target.closest('button.cn'); if (!b) return;
    var ul = b.closest('li').querySelector('.olist'); if (!ul) return;
    ul.hidden = !ul.hidden; b.setAttribute('aria-expanded', !ul.hidden);
  });
  var lastG = '';
  function ymd(t) { return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  var NEWD = (function () { var t = new Date(), y = new Date(t.getTime() - 864e5); return [ymd(t), ymd(y)]; })();   // 今日と昨日は「新着ニュース」として、月とは別の見出しに
  function mon(e) { var m = /^(\d{4})-(\d{2})/.exec(e.d || ''); return m ? m[1] + '年' + (+m[2]) + '月' : '日付なし'; }
  function render(more) {
    if (!more) { $('list').innerHTML = ''; shown = 0; lastG = ''; }
    var big = $('big').checked;
    var h = '';
    res.slice(shown, shown + PAGE).forEach(function (e) {
      var g = big ? ((e._c || e.c || 1) + ' 件が伝えた話題') : mon(e);
      if (g !== lastG) { if (big || lastG) h += '<li class="ug">' + esc(g) + '</li>'; lastG = g; }   // 日付順では先頭の月の見出しは出さない（月が変わったところから出す）
      h += row(e);
    });
    $('list').insertAdjacentHTML('beforeend', h);
    shown = Math.min(shown + PAGE, res.length);
    $('more').hidden = shown >= res.length;
  }
  function subs() {   // 選んだまとまりの項目ボタン
    if (!grp) { $('sub').hidden = true; $('sub').innerHTML = ''; return; }
    $('sub').innerHTML = G[grp].map(function (i) {
      return '<button type="button" data-i="' + esc(i) + '" style="--h:' + hue(i) + '"' + (picked[i] ? ' class="on"' : ex[i] ? ' class="ng"' : '') + ' title="1回で絞り込み、2回で除外、3回で元に戻す"' + '>' + esc(i) + '<span class="n"></span></button>';
    }).join('');
    $('sub').hidden = G[grp].length < 2 && !SUB[grp];
  }
  function exrow() {   // 除外している項目（まとまりを切り替えても効いたまま。押すと除外をやめる）
    var xs = Object.keys(ex);
    $('exrow').hidden = !xs.length;
    $('exrow').innerHTML = xs.length ? '除外中：' + xs.map(function (i) { return '<button type="button" data-i="' + esc(i) + '" style="--h:' + hue(i) + '">' + esc(i) + ' ×</button>'; }).join('') : '';
  }
  function inGroup(e, g) { return e.g.some(function (i) { return GI[i] === g; }); }
  function search() {
    var terms = $('q').value.split(/\s+/).map(norm).filter(Boolean), ss = Object.keys(SEL);
    var QZ = $('qz').checked, nq = all.filter(function (e) { return e.qz; }).length;
    $('qzn').textContent = nq;
    var base0 = all.filter(function (e) { return !e.qz === !QZ && (!ss.length || SEL[e.s] || (e.o || []).some(function (o) { return SEL[o[0]]; })) && terms.every(function (t) { return e._t.indexOf(t) >= 0; }); });
    var xs = Object.keys(ex);
    var base = xs.length ? base0.filter(function (e) { return !xs.some(function (i) { return e.g.indexOf(i) >= 0; }); }) : base0;
    exrow();
    [].forEach.call(document.querySelectorAll('#seg button'), function (b) {
      var g = b.getAttribute('data-g'); b.querySelector('.n').textContent = ' ' + (g ? base.filter(function (e) { return inGroup(e, g); }).length : base.length).toLocaleString();
    });
    var inG = grp ? base.filter(function (e) { return inGroup(e, grp); }) : base;
    [].forEach.call(document.querySelectorAll('#sub button'), function (b) {
      var i = b.getAttribute('data-i'); b.querySelector('.n').textContent = ' ' + (ex[i] ? base0.filter(function (e) { return !grp || inGroup(e, grp); }) : inG).filter(function (e) { return e.g.indexOf(i) >= 0; }).length.toLocaleString();
    });
    var ps = Object.keys(picked);
    res = (grp && SUB[grp] && !ps.length) ? [] : ps.length ? inG.filter(function (e) { return ps.some(function (i) { return e.g.indexOf(i) >= 0; }); }) : inG;
    res = fold(res);
    var nh = res.filter(isHid).length;
    if (!showHid) res = res.filter(function (e) { return !isHid(e); });
    $('hidbtn').hidden = !nh; $('hidbtn').textContent = showHid ? '隠した記事を戻す' : '隠した記事 ' + nh + '件を表示';
    if ($('old').checked) res = res.slice().reverse();
    if ($('big').checked) res = res.slice().sort(function (a, b) { return (b._c || b.c || 1) - (a._c || a.c || 1); });
    $('count').textContent = (grp && SUB[grp] && !ps.length) ? '小カテゴリを選ぶと記事が出ます' : res.length.toLocaleString() + ' 件 / 全 ' + (all.length - nq).toLocaleString() + ' 件' + (QZ ? '（隔離した記事を表示中）' : '');
    render(false);
    var qs = [];
    if ($('q').value) qs.push('q=' + encodeURIComponent($('q').value));
    if (grp) qs.push('g=' + encodeURIComponent(grp));
    if (ps.length) qs.push('i=' + encodeURIComponent(ps.join(',')));
    if (xs.length) qs.push('x=' + encodeURIComponent(xs.join(',')));
    if (ss.length) qs.push('s=' + encodeURIComponent(ss.join('|')));
    if (QZ) qs.push('z=1');
    siteui();
    try { history.replaceState(null, '', qs.length ? '?' + qs.join('&') : location.pathname); } catch (x) {}
  }
  // 同じ日で作品名（見出しから読み取ったキーワード）が同じ記事は1行に折り畳む（先に出てくる記事を代表に、ほかは「n件」で広げる）
  function fold(list) {
    var first = {}, out = [];
    list.forEach(function (e) {
      var k = e.n ? (e.d || '').slice(0, 10) + '|' + norm(e.n) : '';
      if (k && first[k]) { var r = first[k]; r._f.push(e); r._c += (e.c || 1); return; }
      if (k) { var r2 = Object.assign({}, e, { _f: [], _c: e.c || 1 }); first[k] = r2; out.push(r2); return; }
      out.push(e);
    });
    out.forEach(function (e) { if (e._f && !e._f.length) { delete e._f; delete e._c; } });
    return out;
  }
  function setGroup(g) {
    grp = g; picked = {};
    [].forEach.call(document.querySelectorAll('#seg button'), function (x) { x.classList.toggle('on', x.getAttribute('data-g') === g); });
    subs();
  }
  fetch(window.NEWS).then(function (r) { return r.json(); }).then(function (j) {
    groups = j.groups || [];
    groups.forEach(function (x) { G[x[0]] = x[1]; if (x[2]) SUB[x[0]] = 1; x[1].forEach(function (i) { GI[i] = x[0]; }); });
    all = j.items || [];
    all.forEach(function (e) { e._t = norm([e.t, e.n, e.s].concat((e.o || []).map(function (o) { return o[0] + ' ' + o[2]; })).join(' ')); });
    var p = new URLSearchParams(location.search);
    if (p.get('z') === '1') $('qz').checked = true;
    $('qz').addEventListener('change', search);
    if (p.get('q')) $('q').value = p.get('q');
    (p.get('s') || '').split('|').forEach(function (s) { if (s) SEL[s] = 1; });
    (p.get('x') || '').split(',').forEach(function (i) { if (GI[i]) ex[i] = 1; });
    if (p.get('g') && G[p.get('g')]) { setGroup(p.get('g')); (p.get('i') || '').split(',').forEach(function (i) { if (GI[i] === grp) picked[i] = 1; }); subs(); }
    search();
  });
  var timer;
  $('q').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(search, 150); });
  ['old', 'big'].forEach(function (id) { $(id).addEventListener('change', search); });
  $('seg').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    setGroup(b.getAttribute('data-g')); search();
  });
  $('sub').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var i = b.getAttribute('data-i');
    if (picked[i]) { delete picked[i]; ex[i] = 1; } else if (ex[i]) delete ex[i]; else picked[i] = 1;   // 1回で絞り込み、2回で除外、3回で元に戻す
    b.classList.toggle('on', !!picked[i]); b.classList.toggle('ng', !!ex[i]); search();
  });
  $('hidbtn').addEventListener('click', function () { showHid = !showHid; search(); });
  $('list').addEventListener('click', function (ev) {   // ×：その行（折り畳んだ記事も含む）を非表示に。↺：戻す
    var b = ev.target.closest('.hx'); if (!b) return;
    var li = b.closest('li.ur'), us = li.getAttribute('data-us').split('\n'), on = b.getAttribute('data-hx') === '1', t = Math.floor(Date.now() / 1000);
    us.forEach(function (u) { if (on) HID[u] = t; else delete HID[u]; });
    saveHid();
    if (on && !showHid) { li.remove(); var n = res.filter(function (e) { return !isHid(e); }).length; $('count').textContent = $('count').textContent.replace(/^[\d,]+/, n.toLocaleString()); $('hidbtn').hidden = false; $('hidbtn').textContent = '隠した記事 ' + Object.keys(HID).length + '件を表示'; }
    else search();
  });
  $('list').addEventListener('click', function (ev) {   // 記事の下の項目・作品名を押すと、その項目だけ／その作品名で検索
    var t = ev.target.closest('.tg'); if (!t) return;
    if (t.getAttribute('data-n')) { $('q').value = t.getAttribute('data-n'); search(); window.scrollTo(0, 0); return; }
    var i = t.getAttribute('data-i'); if (!i) return;
    setGroup(GI[i]); picked = {}; picked[i] = 1; delete ex[i]; subs(); search(); window.scrollTo(0, 0);
  });
  $('exrow').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    delete ex[b.getAttribute('data-i')]; subs(); search();
  });
  // ---- サイトを選ぶパネル（ジャンルごと。複数選べる）
  // 絞り込みのボタンは1つ：並び順・隔離・サイトをパネルで選ぶ。選んでいる条件は検索欄の下に札で出す
  function sortv() { return $('big').checked ? 'big' : $('old').checked ? 'old' : 'new'; }
  var SORTN = { 'new': '新しい順', old: '古い順', big: '伝えた記事の多い順' };
  function siteui() {
    var ss = Object.keys(SEL), sv = sortv(), qz = $('qz').checked;
    var n = ss.length + (sv !== 'new' ? 1 : 0) + (qz ? 1 : 0);
    $('sitelbl').textContent = n ? n : '';
    $('sitebtn').classList.toggle('on', n > 0);
    $('siterow').hidden = !n;
    $('siterow').innerHTML = (sv !== 'new' ? '<button type="button" data-sort="new">' + SORTN[sv] + ' ×</button>' : '') + (qz ? '<button type="button" data-qz="0">隔離した記事 ×</button>' : '') +
      ss.map(function (s) { return '<button type="button" data-s="' + esc(s) + '">' + esc(s) + ' ×</button>'; }).join('') + (n ? '<button type="button" class="clr" data-clr="1">すべて外す</button>' : '');
    [].forEach.call(document.querySelectorAll('#sitepanel [data-sort]'), function (b) { b.classList.toggle('on', b.getAttribute('data-sort') === sv); });
    [].forEach.call(document.querySelectorAll('#sitepanel [data-qz]'), function (b) { b.classList.toggle('on', qz); b.setAttribute('aria-pressed', qz); });
    [].forEach.call(document.querySelectorAll('#sitepanel .qzn'), function (b) { b.textContent = $('qzn').textContent; });
    [].forEach.call(document.querySelectorAll('#sitepanel [data-s]'), function (b) { b.classList.toggle('on', !!SEL[b.getAttribute('data-s')]); });
    [].forEach.call(document.querySelectorAll('#sitepanel [data-g]'), function (b) {
      var g = (window.SITES || []).filter(function (x) { return x[0] === b.getAttribute('data-g'); })[0];
      b.classList.toggle('on', !!g && g[1].every(function (x) { return SEL[x[0]]; }));
    });
  }
  function sitepanel() {
    $('sitepanel').innerHTML = '<div class="ph"><b>並び順</b><div class="segc">' + ['new', 'old', 'big'].map(function (k) { return '<button type="button" data-sort="' + k + '">' + SORTN[k] + '</button>'; }).join('') + '</div></div>' +
      '<div class="ph"><b>隔離した記事</b><button type="button" class="tgl" data-qz="1" aria-pressed="false" title="質の低い情報を出すサイトの記事。ふだんの一覧には混ぜない"><i></i>隔離した記事だけ見る（<span class="qzn">0</span>件）</button></div>' +
      '<div class="ph"><b>サイト</b><span class="sub">複数選べます</span></div>' + (window.SITES || []).map(function (g) {
      return '<section><h3><span>' + esc(g[0]) + '</span><button type="button" class="all" data-g="' + esc(g[0]) + '">まとめて選ぶ</button></h3><div class="chips">' +
        g[1].map(function (x) { return '<button type="button" data-s="' + esc(x[0]) + '">' + esc(x[0]) + '<span class="n">' + x[1] + '</span></button>'; }).join('') + '</div></section>';
    }).join('') + '<div class="foot"><button type="button" class="clr" data-clr="1">すべて外す</button><button type="button" class="done" data-done="1">閉じる</button></div>';
  }
  function openpanel(o) { $('sitepanel').hidden = !o; $('sitebtn').setAttribute('aria-expanded', o ? 'true' : 'false'); }
  $('sitebtn').addEventListener('click', function () { if (!$('sitepanel').innerHTML) sitepanel(); siteui(); openpanel($('sitepanel').hidden); });
  function siteclick(ev) {
    var b = ev.target.closest('button'); if (!b) return;
    if (b.getAttribute('data-done')) { openpanel(false); return; }
    if (b.getAttribute('data-sort')) { var k = b.getAttribute('data-sort'); $('old').checked = k === 'old'; $('big').checked = k === 'big'; search(); return; }
    if (b.getAttribute('data-qz')) { $('qz').checked = b.closest('#siterow') ? false : !$('qz').checked; search(); return; }
    if (b.getAttribute('data-clr')) { SEL = {}; $('old').checked = $('big').checked = $('qz').checked = false; }
    else if (b.getAttribute('data-g')) {
      var g = (window.SITES || []).filter(function (x) { return x[0] === b.getAttribute('data-g'); })[0], on = g[1].every(function (x) { return SEL[x[0]]; });
      g[1].forEach(function (x) { if (on) delete SEL[x[0]]; else SEL[x[0]] = 1; });
    } else if (b.getAttribute('data-s')) { var s = b.getAttribute('data-s'); if (SEL[s]) delete SEL[s]; else SEL[s] = 1; }
    search();
  }
  $('sitepanel').addEventListener('click', siteclick);
  $('siterow').addEventListener('click', siteclick);
  $('more').addEventListener('click', function () { render(true); });
})();
