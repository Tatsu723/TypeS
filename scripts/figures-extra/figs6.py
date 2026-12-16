"""演習章の「完成イメージ」の図。
本文に載せた JSX と CSS をそのまま HTML に写し、ブラウザ・デスクトップアプリの枠に入れて書き出す。"""
from base import *


def browser(url, inner, width):
    return f'''<div style="width:{width}px;border:1px solid #c9ced4;border-radius:12px;overflow:hidden;box-shadow:0 8px 28px rgb(16 42 80 / .14);background:#fff">
      <div style="background:#eef1f4;padding:10px 14px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #dde2e7">
        <div style="display:flex;gap:7px"><span style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></span><span style="width:12px;height:12px;border-radius:50%;background:#febc2e"></span><span style="width:12px;height:12px;border-radius:50%;background:#28c840"></span></div>
        <div style="flex:1;background:#fff;border-radius:999px;padding:4px 16px;font-size:14px;color:#4b5563;font-family:sans-serif">🔒 {url}</div></div>
      {inner}</div>'''


def window(title, inner, width, height):
    return f'''<div style="width:{width}px;height:{height}px;border:1px solid #c9ced4;border-radius:12px;overflow:hidden;box-shadow:0 8px 28px rgb(16 42 80 / .14);background:#fff;display:flex;flex-direction:column">
      <div style="background:#eceef1;padding:9px 14px;display:flex;align-items:center;border-bottom:1px solid #dde2e7;position:relative">
        <div style="display:flex;gap:7px"><span style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></span><span style="width:12px;height:12px;border-radius:50%;background:#febc2e"></span><span style="width:12px;height:12px;border-radius:50%;background:#28c840"></span></div>
        <div style="position:absolute;left:0;right:0;text-align:center;font-size:14px;color:#374151;font-family:sans-serif;font-weight:600">{title}</div></div>
      <div style="flex:1;position:relative">{inner}</div></div>'''


def markers(shot, points):
    """画面の上に、説明の番号の丸を重ねる。points: [(番号, left, top)]"""
    dots = ''.join(f'<span class="num" style="position:absolute;left:{x}px;top:{y}px;box-shadow:0 0 0 3px #fff">{n}</span>' for n, x, y in points)
    return f'<div style="position:relative">{shot}{dots}</div>'


def callout(n, text):
    return f'<div class="row" style="gap:10px;align-items:flex-start"><span class="num">{n}</span><div class="small">{text}</div></div>'


# ---------- x33 演習：簡単なWebアプリ（ひとことメモ） ----------
MEMO_CSS = '''
.memo { font-family: sans-serif; color: #111; }
.memo .page { max-width: 560px; margin: 28px auto 32px; padding: 0 16px; }
.memo h1 { font-size: 32px; margin: 0 0 18px; }
.memo .form { display: flex; gap: 8px; }
.memo .form input { flex: 1; padding: 8px 12px; font-size: 16px; }
.memo .count { color: #666; font-size: 14px; text-align: right; margin: 8px 0; }
.memo .list { list-style: none; padding: 0; margin: 0; }
.memo .item { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; padding: 12px 0; border-bottom: 1px solid #ddd; font-size: 16px; }
.memo .item time { color: #888; font-size: 13px; }
'''


@fig('x33-preview', 1100)
def _():
    memos = [('レポートの締め切りは金曜日', '2026/12/16 14:05:12'),
             ('駅前に新しいパン屋ができていた', '2026/12/16 12:31:40'),
             ('牛乳を買う', '2026/12/15 21:08:03')]
    items = ''.join(f'<li class="item"><span>{t}</span><time>{d}</time><button>削除</button></li>' for t, d in memos)
    typing = '明日は8時に集合'
    app = (f'<style>{MEMO_CSS}</style><div class="memo"><main class="page"><h1>ひとことメモ</h1>'
           f'<form class="form" onsubmit="return false"><input value="{typing}"><button>投稿</button></form>'
           f'<p class="count">{len(typing)} / 140</p><ul class="list">{items}</ul></main></div>')
    shot = markers(browser('my-memo.sato.workers.dev', app, 660), [(1, 20, 150), (2, 606, 184), (3, 20, 228), (4, 606, 230)])
    notes = f'''<div class="col" style="gap:16px;width:360px;margin-top:40px">
      {callout(1, '入力欄にメモを書いて<b>投稿</b>を押すと、API（<code>POST /api/memos</code>）に送られ、一覧の<b>先頭</b>に追加される')}
      {callout(2, '入力中の文字数を表示。空のときは投稿ボタンが押せない。141 文字以上は画面でも API でも受け付けない')}
      {callout(3, 'メモは新しい順に並ぶ。投稿した日時も表示する')}
      {callout(4, '<b>削除</b>を押すと、API（<code>DELETE /api/memos/:id</code>）で消して、一覧からも取り除く')}
      <div class="small muted">見た目は CSS Modules で最小限だけ整えたものです。色や余白は自由に変えて構いません。</div></div>'''
    return f'<div class="title">完成イメージ：ひとことメモ</div><div class="row" style="align-items:flex-start;gap:36px">{shot}{notes}</div>'


# ---------- x34 演習：簡単なネイティブアプリ（メモ帳） ----------
PAD_CSS = '''
.pad { position: absolute; inset: 0; display: flex; flex-direction: column; font-family: sans-serif; }
.pad .toolbar { display: flex; gap: 8px; align-items: center; padding: 8px; border-bottom: 1px solid #ddd; }
.pad .message { color: #666; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pad textarea { flex: 1; border: none; padding: 16px; font-size: 16px; line-height: 1.7; resize: none; outline: none; font-family: sans-serif; }
.pad .status { padding: 6px 12px; font-size: 13px; color: #555; background: #f5f5f5; border-top: 1px solid #ddd; }
'''


@fig('x34-preview', 1100)
def _():
    text = '買い物リスト\n・牛乳\n・食パン\n・洗剤\n\n来週の予定\n月：ゼミの発表\n水：サークルの会議'
    lines = len([l for l in text.split('\n')])
    chars = len(text)
    app = (f'<style>{PAD_CSS}</style><main class="pad"><div class="toolbar"><button>開く</button><button>保存</button>'
           f'<button>名前を付けて保存</button><span class="message">/Users/sato/Documents/memo.txt を開きました</span></div>'
           f'<textarea>{text}</textarea><div class="status">memo.txt（未保存） ／ {lines} 行 ／ {chars} 文字</div></main>')
    shot = markers(window('● memo.txt - Memo Pad', app, 640, 440), [(1, 188, 2), (2, 226, 64), (3, 300, 200), (4, 284, 408)])
    notes = f'''<div class="col" style="gap:16px;width:380px;margin-top:30px">
      {callout(1, 'ウィンドウのタイトルにファイル名を表示。保存していない変更があると、先頭に <b>●</b> が付く')}
      {callout(2, '<b>開く</b>・<b>保存</b>・<b>名前を付けて保存</b>で、OS のファイル選択ダイアログが開く')}
      {callout(3, '大きな入力欄。<code>Ctrl + S</code>（macOS は <code>⌘ + S</code>）でも保存できる')}
      {callout(4, '下の帯に、Rust のコマンドで数えた<b>行数と文字数</b>を表示。書くたびに更新される')}
      <div class="small muted">macOS で動かしたときのイメージです。Windows や Linux では、ウィンドウの枠やボタンの見た目が OS に合わせて変わります。</div></div>'''
    return f'<div class="title">完成イメージ：メモ帳（Memo Pad）</div><div class="row" style="align-items:flex-start;gap:36px">{shot}{notes}</div>'


if __name__ == '__main__':
    render(sys.argv[1:] or None)
