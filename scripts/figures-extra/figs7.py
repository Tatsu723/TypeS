"""通信の階層モデル（TCP/IP・OSI）と、ストリームの図。"""
from base import *

ORANGE = '#c27400'
L_COLORS = ['#eafaf0', '#ebf2f9', '#fff8e6', '#f3eefc']  # アプリケーション・トランスポート・インターネット・リンク
L_BORDER = ['#7fd9a5', '#9cc0e6', '#e8c37a', '#c3aee8']


# ---------- x24 TCP/IP モデル（4階層）とカプセル化 ----------
@fig('x24-tcpip-model', 1160)
def _():
    layers = [('アプリケーション層', 'HTTP・DNS・SMTP など', '何を、どんな形でやり取りするか', 'メッセージ'),
              ('トランスポート層', 'TCP・UDP', 'どのプログラム（ポート）に、確実に届けるか', 'セグメント'),
              ('インターネット層', 'IP', 'どの住所（IP アドレス）のコンピュータに届けるか', 'パケット'),
              ('リンク層', 'イーサネット・Wi-Fi', '隣の機器まで、電気や電波でどう運ぶか', 'フレーム')]
    rows = ''
    for i, (name, proto, role, unit) in enumerate(layers):
        rows += (f'<div class="row" style="gap:12px;background:{L_COLORS[i]};border:1.5px solid {L_BORDER[i]};border-radius:10px;padding:10px 14px;margin-bottom:8px;height:66px">'
                 f'<span class="num">{4 - i}</span><div style="width:190px;white-space:nowrap"><div class="b">{name}</div><div class="small code muted">{proto}</div></div>'
                 f'<div class="small" style="flex:1">{role}</div></div>')
    left = f'<div style="width:580px;flex-shrink:0"><div class="sub">4つの層と役割</div>{rows}</div>'

    def seg(t, color, w, border):
        return f'<span class="code small center" style="display:inline-block;width:{w}px;background:{color};border:1.5px solid {border};padding:9px 0;border-radius:6px">{t}</span>'
    data = seg('データ（HTML など）', L_COLORS[0], 200, L_BORDER[0])
    h_tcp = seg('TCP', L_COLORS[1], 56, L_BORDER[1])
    h_ip = seg('IP', L_COLORS[2], 48, L_BORDER[2])
    h_eth = seg('Eth', L_COLORS[3], 50, L_BORDER[3])
    t_eth = seg('', L_COLORS[3], 18, L_BORDER[3])
    enc = [
        ('メッセージ', f'{data}'),
        ('セグメント', f'{h_tcp}{data}'),
        ('パケット', f'{h_ip}{h_tcp}{data}'),
        ('フレーム', f'{h_eth}{h_ip}{h_tcp}{data}{t_eth}'),
    ]
    erows = ''.join(f'<div class="row" style="gap:10px;height:66px;margin-bottom:8px;padding:10px 0"><div class="small b" style="width:80px">{u}</div>'
                    f'<div style="display:flex;gap:2px;justify-content:flex-end;width:360px">{bars}</div></div>' for u, bars in enc)
    right = (f'<div style="width:450px;flex-shrink:0"><div class="sub">送るとき：各層が「ヘッダー」を付けて包む</div>{erows}'
             f'<div class="small muted">ヘッダーには、その層の情報（ポート番号、IP アドレスなど）が書かれている。<br>受け取った側は、下の層から順にヘッダーを外していく。</div></div>')
    mid = f'<div style="margin-top:150px">{line_arrow("down", 220, GREEN)}</div>'
    return f'<div class="title">TCP/IP モデル（4 階層）</div><div class="row" style="align-items:flex-start;gap:16px">{left}{mid}{right}</div>'


# ---------- x24 OSI 参照モデル（7階層）と TCP/IP モデルの対応 ----------
@fig('x24-osi-tcpip', 1160)
def _():
    osi = [('7', 'アプリケーション層', 'アプリが使うサービス', 'HTTP、DNS、SMTP'),
           ('6', 'プレゼンテーション層', 'データの表し方（文字コード・圧縮・暗号化）', 'UTF-8、JPEG、（TLS）'),
           ('5', 'セッション層', '通信の開始から終了までの管理', '（TLS のセッション）'),
           ('4', 'トランスポート層', 'プログラム間の通信、確実に届ける', 'TCP、UDP'),
           ('3', 'ネットワーク層', '別のネットワークへ道を選んで届ける', 'IP、ルーター'),
           ('2', 'データリンク層', '同じネットワークの隣の機器へ届ける', 'イーサネット、Wi-Fi'),
           ('1', '物理層', '0 と 1 を電気・光・電波にする', 'LAN ケーブル、光ファイバー')]
    tcpip = [('アプリケーション層', 3, 0), ('トランスポート層', 1, 1), ('インターネット層', 1, 2), ('リンク層', 2, 3)]
    H = 58
    orows = ''.join(f'<div class="row" style="gap:10px;height:{H - 6}px;margin-bottom:6px;background:#fff;border:1.5px solid #dee1e4;border-radius:8px;padding:0 12px">'
                    f'<span class="num" style="width:28px;height:28px;font-size:15px">{n}</span><div class="b" style="width:200px;white-space:nowrap">{name}</div>'
                    f'<div class="small" style="flex:1">{role}</div><div class="small code muted" style="width:220px">{ex}</div></div>' for n, name, role, ex in osi)
    left = f'<div style="width:800px;flex-shrink:0"><div class="sub">OSI 参照モデル（7 階層）</div>{orows}</div>'
    trows = ''.join(f'<div class="center" style="height:{H * k - 6}px;margin-bottom:6px;background:{L_COLORS[c]};border:1.5px solid {L_BORDER[c]};border-radius:8px;display:flex;align-items:center;justify-content:center">'
                    f'<div class="b">{name}</div></div>' for name, k, c in tcpip)
    right = f'<div style="width:250px;flex-shrink:0"><div class="sub">TCP/IP モデル（4 階層）</div>{trows}</div>'
    note = ('<div class="small muted" style="margin-top:12px">OSI 参照モデルは、通信の機能を整理して学ぶための「ものさし」。実際のインターネットは TCP/IP モデルの 4 階層で作られていて、'
            'OSI の 5〜7 層の仕事は、HTTP などのアプリケーション層のプロトコルがまとめて受け持つ。</div>')
    return f'<div class="title">OSI 参照モデルと TCP/IP モデルの対応</div><div class="row" style="align-items:flex-start;gap:18px">{left}{right}</div>{note}'


# ---------- x25 ストリーム ----------
@fig('x25-streams', 1160)
def _():
    def src(t, d, cls='card white'):
        return f'<div class="{cls}" style="padding:8px 12px;width:250px"><div class="b small">{t}</div><div class="small muted">{d}</div></div>'
    ins = (f'<div class="col" style="gap:8px">{src("ファイル", "先頭から順に読む")}{src("キーボード（ターミナル）", "打った文字が順に届く")}'
           f'{src("ほかのプロセス（パイプ）", "前のコマンドの出力が届く")}{src("ネットワーク（TCP の接続）", "サーバーから届いた分から読む")}{src("入出力デバイス", "マイク・マウス・センサーなど")}</div>')
    outs = (f'<div class="col" style="gap:8px">{src("ファイル", "最後に書き足していく")}{src("画面（ターミナル）", "書いた分から表示される")}'
            f'{src("ほかのプロセス（パイプ）", "次のコマンドが読む")}{src("ネットワーク（TCP の接続）", "相手に送られる")}{src("入出力デバイス", "スピーカー・プリンターなど")}</div>')
    bytes_ = ''.join(f'<span class="code small" style="display:inline-block;border:1.5px solid {GREEN};background:#eafaf0;border-radius:4px;padding:1px 4px;margin:0 1px">{b}</span>' for b in ['48', '65', '6c', '6c'])
    prog = (f'<div class="card green center" style="width:260px;padding:14px"><div class="b">プログラム</div>'
            f'<div class="small" style="margin-top:6px">「<b>読む</b>」「<b>書く</b>」だけを使う。<br>相手が何かは知らなくてよい</div>'
            f'<div class="small muted" style="margin-top:10px">0 番から読み、1 番に書く</div></div>')
    flow = f'<div class="col center" style="gap:4px;width:160px">{line_arrow("right", 130, GREEN)}<div>{bytes_}</div><div class="small muted">バイトが順に流れる</div></div>'
    flow2 = f'<div class="col center" style="gap:4px;width:130px">{line_arrow("right", 110, BLUE)}<div class="small muted">書いた分から<br>流れ出る</div></div>'
    return (f'<div class="title">ストリーム：相手が何でも「順に読む・順に書く」</div>'
            f'<div class="row" style="align-items:center;gap:8px"><div><div class="sub">読む相手（入力）</div>{ins}</div>{flow}{prog}{flow2}'
            f'<div><div class="sub">書く相手（出力）</div>{outs}</div></div>')


if __name__ == '__main__':
    render(sys.argv[1:] or None)
