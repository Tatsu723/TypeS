"""React（フロントエンドの章）の図：描き直しの仕組み、データの流れ。"""
from base import *

ORANGE = '#c27400'


def mini_tree(items, new=None):
    """ul と li の小さな木。new 番目の li を強調する"""
    lis = ''.join(
        f'<div class="code small" style="margin:3px 0 0 18px;padding:1px 6px;border-radius:4px;'
        f'{"background:#eafaf0;outline:2px solid " + GREEN if i == new else "background:#fff;outline:1.5px solid #c9ced4"}">li {t}</div>'
        for i, t in enumerate(items))
    return f'<div style="text-align:left"><div class="code small" style="padding:1px 6px;background:#fff;outline:1.5px solid #c9ced4;border-radius:4px;display:inline-block">ul</div>{lis}</div>'


@fig('x09-render', 1160)
def _():
    def card(n, title, inner, cls='card white', w=164):
        return (f'<div class="{cls}" style="width:{w}px;flex-shrink:0;padding:10px 10px;height:250px">'
                f'<div class="row" style="gap:6px;align-items:flex-start"><span class="num" style="width:26px;height:26px;font-size:14px;flex-shrink:0">{n}</span>'
                f'<div class="b small">{title}</div></div><div style="margin-top:8px">{inner}</div></div>')
    a = f'<div style="width:38px;flex-shrink:0;display:flex;justify-content:center">{arrow("right", 34, thick=7, head=14)}</div>'
    c1 = card(1, '状態が変わる', '<div class="code small">setTodos([<br>&nbsp;&nbsp;...todos,<br>&nbsp;&nbsp;新しい ToDo])</div><div class="small muted" style="margin-top:10px">「追加」ボタンが押された</div>', 'card green')
    c2 = card(2, 'コンポーネントを呼び直す', '<div class="code small" style="white-space:nowrap">TodoApp()<br>└ TodoList()<br>&nbsp;&nbsp;└ TodoItem()<br>&nbsp;&nbsp;&nbsp;&nbsp;×3</div><div class="small muted" style="margin-top:10px">子のコンポーネントも呼ばれる</div>')
    c3 = card(3, '新しい JSX の木ができる', mini_tree(['パン', '卵', '米']) + '<div class="small muted" style="margin-top:8px">ただのオブジェクト</div>')
    cmp_ = (f'<div class="row" style="gap:8px;align-items:flex-start"><div><div class="small muted">前回</div>{mini_tree(["パン", "卵"])}</div>'
            f'<div><div class="small muted">今回</div>{mini_tree(["パン", "卵", "米"], new=2)}</div></div>')
    c4 = card(4, '前回の木と比べる', cmp_ + f'<div class="small" style="margin-top:6px;color:{GREEN_TEXT};font-weight:700">違い：li が1つ増えた</div>', 'card blue', 240)
    c5 = card(5, '違いだけを DOM に反映', '<div class="small">本物の画面には、<br><b>li を1つ足す</b>だけ。<br>ほかの要素はそのまま</div><div class="small muted" style="margin-top:10px">DOM の操作は最小限</div>', 'card green')
    return f'<div class="title">状態が変わったときに React がしていること</div><div class="row" style="gap:2px;align-items:center">{c1}{a}{c2}{a}{c3}{a}{c4}{a}{c5}</div>'


@fig('x09-data-flow', 1160)
def _():
    W, H = 1096, 440
    parent = (f'<div class="card green" style="position:absolute;left:330px;top:0;width:430px;padding:12px 16px">'
              f'<div class="code b">TodoApp</div><div class="small" style="margin-top:4px">状態：<span class="code">todos</span>（と、それを変える <span class="code">setTodos</span>）</div></div>')
    add = (f'<div class="card white" style="position:absolute;left:60px;top:270px;width:330px;padding:12px 16px">'
           f'<div class="code b">AddTodo</div><div class="small muted" style="margin-top:4px">props：<span class="code">onAdd</span>（関数）<br>入力欄と「追加」ボタン</div></div>')
    lst = (f'<div class="card white" style="position:absolute;left:700px;top:270px;width:330px;padding:12px 16px">'
           f'<div class="code b">TodoList</div><div class="small muted" style="margin-top:4px">props：<span class="code">todos</span>（配列）<br>一覧を表示するだけ</div></div>')

    def ln(x1, y1, x2, y2, color):
        import math
        ang = math.atan2(y2 - y1, x2 - x1)
        L, hw = 16, 8
        bx_, by_ = x2 - L * math.cos(ang), y2 - L * math.sin(ang)
        p1 = (bx_ + hw * math.sin(ang), by_ - hw * math.cos(ang))
        p2 = (bx_ - hw * math.sin(ang), by_ + hw * math.cos(ang))
        return (f'<line x1="{x1}" y1="{y1}" x2="{bx_}" y2="{by_}" stroke="{color}" stroke-width="4"/>'
                f'<polygon points="{x2},{y2} {p1[0]},{p1[1]} {p2[0]},{p2[1]}" fill="{color}"/>')
    svg = ''.join([
        ln(420, 80, 210, 262, GREEN),   # 親 → AddTodo（onAdd を渡す）
        ln(680, 80, 860, 262, GREEN),   # 親 → TodoList（todos を渡す）
        ln(270, 262, 480, 80, ORANGE),  # AddTodo → 親（onAdd を呼ぶ）
    ])
    labels = (f'<div class="small b" style="position:absolute;left:150px;top:140px;color:{GREEN_TEXT}">① props で<br><span class="code">onAdd</span> を渡す</div>'
              f'<div class="small b" style="position:absolute;left:820px;top:140px;color:{GREEN_TEXT}">① props で<br><span class="code">todos</span> を渡す</div>'
              f'<div class="small b" style="position:absolute;left:390px;top:180px;color:{ORANGE}">② 「追加」が押されたら<br><span class="code">onAdd(title)</span> を呼ぶ<br>→ 親が <span class="code">setTodos</span></div>')
    legend = (f'<div class="row small" style="position:absolute;left:0;top:408px;gap:28px">'
              f'<span><span style="color:{GREEN};font-weight:700">━━▶</span> データは親から子へ（props）</span>'
              f'<span><span style="color:{ORANGE};font-weight:700">━━▶</span> 出来事は子から親へ（関数を呼ぶ）</span>'
              f'<span class="muted">③ 親が描き直され、新しい todos が TodoList に届く</span></div>')
    return (f'<div class="title">データは下へ、出来事は上へ</div><div style="position:relative;width:{W}px;height:{H}px">'
            f'<svg style="position:absolute;left:0;top:0" width="{W}" height="{H}">{svg}</svg>{parent}{add}{lst}{labels}{legend}</div>')


if __name__ == '__main__':
    render(sys.argv[1:] or None)
