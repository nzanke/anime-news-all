"""アニメニュース検索（https://nzanke.github.io/anime-news-all/）を組み立てる。
データは data/newsall.json（非公開の anime-database の articles/newsall_tag.py が書き出し、公開の anime-world を経由して届く）。
記事の本文は持たず、日付・見出し・リンク・サイトと、見出しから読み取った作品名・項目だけを載せる。"""
import hashlib, html, json, os, shutil
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
D = lambda *p: os.path.join(HERE, *p)
OUT = D('_site')
SITE = 'アニメニュース検索'
esc = lambda s: html.escape(str(s or ''))
if os.path.exists(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
for f in ('style.css', 'news.js'): shutil.copy(D('static', f), OUT)
open(os.path.join(OUT, '.nojekyll'), 'w').close()
# 過去の版（archive/ の下をそのまま _site/old/ に置く。更新しない）
if os.path.isdir(D('archive')): shutil.copytree(D('archive'), os.path.join(OUT, 'old'))
NEWS = json.load(open(D('data', 'newsall.json'), encoding='utf-8'))
# 表示の分野：「エンタメ」と「IT」は1つの「エンタメ・IT」にまとめる（依頼者の判断、2026-12-18。振り分け自体は変えず、公開する一覧で合わせる）
MERGE = {'エンタメ': 'エンタメ・IT', 'IT': 'エンタメ・IT'}
for e in NEWS['items']:
    e['g'] = list(dict.fromkeys(MERGE.get(g, g) for g in e['g']))
_gs = []
for x in NEWS['groups']:
    x = [MERGE.get(x[0], x[0]), list(dict.fromkeys(MERGE.get(i, i) for i in x[1]))] + x[2:]
    if x[0] not in [y[0] for y in _gs]: _gs.append(x)
NEWS['groups'] = _gs
nj = json.dumps(NEWS, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(OUT, 'newsall.json'), 'w', encoding='utf-8').write(nj)
V = lambda b: hashlib.sha1(b).hexdigest()[:8]
CSS_V, NJS_V, NEWS_V = V(open(D('static', 'style.css'), 'rb').read()), V(open(D('static', 'news.js'), 'rb').read()), V(nj.encode())

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=BIZ+UDPGothic:wght@400;700&display=swap">'
         # 半角の数字・英字・記号だけ BIZ UDゴシック（text= でその文字だけの字体にし、日本語は BIZ UDPゴシック に落ちる）
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=BIZ+UDGothic:wght@400;700&display=swap&text=%21%22%23%24%25%26%27%28%29%2A%2B%2C-.%2F0123456789%3A%3B%3C%3D%3E%3F%40ABCDEFGHIJKLMNOPQRSTUVWXYZ%5B%5C%5D%5E_%60abcdefghijklmnopqrstuvwxyz%7B%7C%7D~">'
         # 見出し以外の文字は Zen Kaku Gothic New（RSSリーダー nzanke/rss-reader と同じ仕様、2026-12）
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap">')
HUE = {'エンタメ・IT': 330, 'エンタメ': 330, '訃報・人事': 270, '社会': 200, '経済': 150, 'IT': 230, '国際': 180, '中国・韓国': 10, '政治': 300, '地方・地域': 120, 'サイエンス': 250, 'スポーツ': 40, 'その他': 70}
GROUPS = NEWS['groups']
items_txt = '' if True else ''.join(f'<p><b>{esc(x[0])}</b>：{"、".join(esc(i) for i in x[1])}{"（小カテゴリを選ぶと記事が出ます）" if len(x) > 2 else ""}</p>' for x in GROUPS)
ABOUT = f'''<details class="about"><summary><span class="qi">?</span>このサイトについて</summary><div class="aboutbox"><p class="abh">このサイトについて</p>
<p>アニメに関するニュースを30分ごとに集め、分野ごとに絞り込めるようにした一覧です。上の色のボタンで分野を選ぶと、その分野の記事が出ます。分野はニュースサイトの RSS の分類です。</p>
<p><b>同じ話題</b>：違うサイトが同じ話題を伝えた記事は1行にまとめ、伝えた記事の数を右に出しています（見出しの似ている度合いで機械的にまとめているため、誤りが混じることがあります）。「伝えた記事の多い順」で、多くのサイトが伝えた話題から並べます。</p>
<p><b>検索</b>：スペースで区切ると、すべての語を含むものだけを出します。記事の下の作品名を押すと、その作品名で検索します。</p>
<p><b>集めている記事</b>：ニュースサイトの RSS で見つけた、新聞各紙・ニュースサイトのアニメに関する記事。30分ごとに新着を集めます。</p>
<p><b>載せているもの</b>：記事の日付・見出し・リンクと、見出しから読み取った作品名と項目。記事の本文は載せていません。項目の読み取りは見出しの言葉から決まった規則で機械的に行っているため、誤りが混じることがあります。</p>
<p>アニメの制作決定と放送日・公開日だけを見るなら <a href="https://nzanke.github.io/anime-news/">アニメ制作決定ニュース</a>。</p>
</div></details>'''

from sitegenre import genre, ORDER as GORDER
_sc = Counter(s for e in NEWS['items'] for s in [e['s']] + [o[0] for o in e.get('o', [])])
nsites = [x for x, _ in _sc.most_common()]
SITES = [[g, [[s, _sc[s]] for s in nsites if genre(s) == g]] for g in GORDER]
SITES = [x for x in SITES if x[1]]   # サイトを選ぶパネル：ジャンルごとのサイトと記事数
btns = ''.join(f'<button type="button" data-g="{esc(g)}" style="--h:{h}"{" class=on" if not g else ""}>{esc(t)}<span class="n"></span></button>'
               for g, t, h in [('', 'すべて', 250)] + [(x[0], x[0], HUE.get(x[0], 70)) for x in GROUPS])
body = f'''<div id="sub" hidden></div>
<div id="exrow" hidden></div>
<div class="sbar"><input type="search" id="q" placeholder="作品名・題名で検索">
<button type="button" id="sitebtn" class="sitebtn" aria-expanded="false"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M1.5 3h13M4 8h8M6.5 13h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg><span>絞り込み</span><b id="sitelbl"></b></button></div>
<div id="sitepanel" class="sitepanel" hidden></div>
<div id="siterow" class="siterow" hidden></div>
<div class="opts" hidden><label><input type="checkbox" id="old"> 古い順</label><label><input type="checkbox" id="big"> 伝えた記事の多い順</label><label class="qzl" title="質の低い情報を出すサイトの記事。ふだんの一覧には混ぜない"><input type="checkbox" id="qz"> 隔離した記事だけ見る（<span id="qzn">0</span>件）</label></div>
<div class="cbar"><p class="count" id="count"></p><button type="button" id="hidbtn" class="hidbtn" hidden></button>{ABOUT}</div>
<ul class="ulist" id="list"></ul>
<button class="more" id="more" hidden>さらに表示</button>'''
doc = f'''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(SITE)}</title><meta name="description" content="アニメのニュースを毎日集め、制作決定・キャスト・主題歌・イベント・グッズ・興行収入・受賞・インタビューなどの項目で絞り込める一覧">
{FONTS}<link rel="stylesheet" href="style.css?v={CSS_V}"></head>
<body><div class="wrap">
<header class="head"><h1 class="sitename"><a href="index.html">{esc(SITE)}</a></h1><nav class="seg" id="seg">{btns}</nav></header>
<main>
{body}
</main>
<footer class="site"><p>新聞各紙・ニュースサイトのアニメに関する記事の見出しとリンクを30分ごとに集めて並べています（記事の本文は載せていません）。<a href="old/2026-11-18/">2026年11月18日までの版</a>。制作決定は <a href="https://nzanke.github.io/anime-news/">アニメ制作決定ニュース</a>、インタビュー記事は <a href="https://nzanke.github.io/anime-world/">アニメインタビュー検索</a>。</p></footer>
</div><script>window.NEWS="newsall.json?v={NEWS_V}";window.HUE={json.dumps(HUE, ensure_ascii=False)};window.SITES={json.dumps(SITES, ensure_ascii=False)}</script><script src="news.js?v={NJS_V}"></script><script data-goatcounter="https://nzanke.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script></body></html>
'''
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(doc)
print('組み立て', len(NEWS['items']), '件')
