/**
 * ダッシュボードのタイルに載せる、分野ごとの小さなイラスト。
 * 「この分野では何をやるのか」がひと目で分かるよう、学ぶものそのもの（エディタ、ターミナル、ブラウザ、DB…）を描く。
 * 色は CSS（.il-*）で付けるので、ライト／ダークの両方に合う。viewBox は 160×90。
 */
export function FieldIllustration({ title }: { title: string }) {
  const Scene = SCENES[title];
  if (!Scene) return null;
  return (
    <svg className="field-illust" viewBox="0 0 160 90" aria-hidden="true" focusable="false">
      <Scene />
    </svg>
  );
}

/** ウィンドウの枠（左上に3つの丸） */
function Win({ x, y, w, h, dark = false }: { x: number; y: number; w: number; h: number; dark?: boolean }) {
  return (
    <g>
      <rect className={dark ? 'il-dark' : 'il-paper'} x={x} y={y} width={w} height={h} rx="5" />
      <circle className="il-dot-r" cx={x + 7} cy={y + 6} r="1.8" />
      <circle className="il-dot-y" cx={x + 12.5} cy={y + 6} r="1.8" />
      <circle className="il-dot-g" cx={x + 18} cy={y + 6} r="1.8" />
    </g>
  );
}

const mono = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 7.5 } as const;
const sans = { fontSize: 7.5, fontWeight: 700 } as const;

const SCENES: Record<string, () => React.JSX.Element> = {
  // 型を書きながらコードを書く：エディタに型注釈と、型チェックが通った印
  TypeScript編: () => (
    <>
      <Win x={22} y={10} w={116} h={70} />
      <text className="il-key" x={30} y={30} style={mono}>
        let
      </text>
      <text className="il-text" x={46} y={30} style={mono}>
        n:
      </text>
      <rect className="il-accent-soft" x={58} y={23.5} width={32} height={9} rx="2" />
      <text className="il-accent-text" x={61} y={30} style={mono}>
        number
      </text>
      <rect className="il-line" x={30} y={40} width={58} height={4} rx="2" />
      <rect className="il-line" x={38} y={50} width={70} height={4} rx="2" />
      <rect className="il-line" x={38} y={60} width={44} height={4} rx="2" />
      <rect className="il-line" x={30} y={70} width={20} height={4} rx="2" />
      <circle className="il-ok" cx={122} cy={64} r="10" />
      <path className="il-white-stroke" d="M117 64l3.5 3.5 6.5-7" />
    </>
  ),
  // コマンドと Git：ターミナルと、枝分かれして合流するコミットの列
  開発の土台: () => (
    <>
      <Win x={10} y={14} w={84} h={62} dark />
      <text className="il-ok-text" x={17} y={34} style={mono}>
        $
      </text>
      <text className="il-on-dark" x={25} y={34} style={mono}>
        git commit
      </text>
      <text className="il-ok-text" x={17} y={46} style={mono}>
        $
      </text>
      <text className="il-on-dark" x={25} y={46} style={mono}>
        npm run dev
      </text>
      <rect className="il-ok" x={17} y={53} width={5} height={8} />
      <path className="il-branch" d="M108 70V20M108 58c0-10 28-8 28-20V28" />
      <circle className="il-accent" cx={108} cy={70} r="4.5" />
      <circle className="il-accent" cx={108} cy={45} r="4.5" />
      <circle className="il-accent" cx={108} cy={20} r="4.5" />
      <circle className="il-warn" cx={136} cy={38} r="4.5" />
      <circle className="il-warn" cx={136} cy={24} r="4.5" />
    </>
  ),
  // HTML と CSS とブラウザ：タグと、箱を並べたレイアウト
  Webの基礎: () => (
    <>
      <Win x={14} y={8} w={132} h={74} />
      <text className="il-key" x={22} y={30} style={mono}>
        {'<h1>'}
      </text>
      <rect className="il-line" x={46} y={25} width={36} height={5} rx="2" />
      <text className="il-key" x={84} y={30} style={mono}>
        {'</h1>'}
      </text>
      <rect className="il-accent-soft" x={22} y={38} width={56} height={36} rx="3" />
      <rect className="il-accent" x={28} y={44} width={30} height={4} rx="2" />
      <rect className="il-line" x={28} y={53} width={42} height={3} rx="1.5" />
      <rect className="il-line" x={28} y={60} width={36} height={3} rx="1.5" />
      <rect className="il-warn-soft" x={84} y={38} width={54} height={16} rx="3" />
      <rect className="il-ok-soft" x={84} y={58} width={54} height={16} rx="3" />
    </>
  ),
  // 画面のデザイン：ワイヤーフレームと色見本、カーソル
  デザイン: () => (
    <>
      <rect className="il-paper" x={20} y={8} width={74} height={74} rx="6" />
      <rect className="il-accent-soft" x={27} y={15} width={60} height={26} rx="3" />
      <path className="il-accent-stroke" d="M33 36l10-11 8 8 6-5 10 8" />
      <circle className="il-accent" cx={78} cy={22} r="3" />
      <rect className="il-line" x={27} y={47} width={44} height={4} rx="2" />
      <rect className="il-line" x={27} y={55} width={56} height={3} rx="1.5" />
      <rect className="il-accent" x={27} y={64} width={28} height={10} rx="5" />
      <circle className="il-accent" cx={114} cy={24} r="9" />
      <circle className="il-warn" cx={136} cy={24} r="9" />
      <circle className="il-ok" cx={114} cy={48} r="9" />
      <circle className="il-dark" cx={136} cy={48} r="9" />
      <path className="il-cursor" d="M118 62l0 19 5-5 4 8 4-2-4-8 7 0z" />
    </>
  ),
  // フロントエンドとバックエンド：ブラウザとサーバーが JSON をやりとりする
  Webアプリ: () => (
    <>
      <Win x={8} y={18} w={58} h={54} />
      <rect className="il-accent" x={15} y={32} width={26} height={4} rx="2" />
      <rect className="il-line" x={15} y={41} width={40} height={3} rx="1.5" />
      <rect className="il-line" x={15} y={48} width={34} height={3} rx="1.5" />
      <rect className="il-accent-soft" x={15} y={56} width={22} height={9} rx="4.5" />
      <path className="il-arrow" d="M72 36h28M96 32l4 4-4 4" />
      <path className="il-arrow" d="M100 54H72M76 50l-4 4 4 4" />
      <rect className="il-warn-soft" x={72} y={40} width={28} height={10} rx="3" />
      <text className="il-warn-text" x={75} y={47.5} style={{ ...mono, fontSize: 6.5 }}>
        JSON
      </text>
      <rect className="il-dark" x={108} y={16} width={44} height={18} rx="3" />
      <rect className="il-dark" x={108} y={37} width={44} height={18} rx="3" />
      <rect className="il-dark" x={108} y={58} width={44} height={18} rx="3" />
      <circle className="il-ok" cx={116} cy={25} r="2.2" />
      <circle className="il-ok" cx={116} cy={46} r="2.2" />
      <circle className="il-ok" cx={116} cy={67} r="2.2" />
      <rect className="il-on-dark-line" x={124} y={24} width={22} height={2.5} rx="1.2" />
      <rect className="il-on-dark-line" x={124} y={45} width={22} height={2.5} rx="1.2" />
      <rect className="il-on-dark-line" x={124} y={66} width={22} height={2.5} rx="1.2" />
    </>
  ),
  // データを表に入れて取り出す：DB の円柱と表
  データベース: () => (
    <>
      <path className="il-accent" d="M14 22v44c0 5 11 9 24 9s24-4 24-9V22z" />
      <ellipse className="il-accent-light" cx={38} cy={22} rx={24} ry={9} />
      <path className="il-white-stroke" d="M14 37c0 5 11 9 24 9s24-4 24-9M14 52c0 5 11 9 24 9s24-4 24-9" />
      <path className="il-arrow" d="M68 45h14M78 41l4 4-4 4" />
      <rect className="il-paper" x={88} y={14} width={62} height={62} rx="4" />
      <rect className="il-accent-soft" x={88} y={14} width={62} height={13} rx="4" />
      <path className="il-grid" d="M88 40h62M88 53h62M88 66h62M108 14v62M128 14v62" />
      <rect className="il-line" x={92} y={31} width={12} height={4} rx="2" />
      <rect className="il-line" x={112} y={31} width={12} height={4} rx="2" />
      <rect className="il-warn" x={132} y={44} width={12} height={4} rx="2" />
      <rect className="il-line" x={92} y={57} width={12} height={4} rx="2" />
    </>
  ),
  // 世界に公開して守る：クラウドへアップロード、地球、鍵
  公開と運用: () => (
    <>
      <path className="il-accent-soft" d="M42 64a16 16 0 0 1-2-32 22 22 0 0 1 42-4 17 17 0 0 1 3 36z" />
      <path className="il-accent-stroke-thick" d="M61 58V36M53 44l8-8 8 8" />
      <circle className="il-paper" cx={118} cy={34} r="18" />
      <path className="il-globe" d="M100 34h36M118 16c6 5 8 11 8 18s-2 13-8 18c-6-5-8-11-8-18s2-13 8-18z" />
      <path className="il-ok" d="M118 56l14 5v9c0 8-6 13-14 16-8-3-14-8-14-16v-9z" />
      <path className="il-white-stroke" d="M112 70l4 4 8-8" />
    </>
  ),
  // デスクトップとスマホのアプリ
  ネイティブアプリ: () => (
    <>
      <Win x={10} y={12} w={92} h={62} />
      <rect className="il-accent-soft" x={16} y={22} width={22} height={46} rx="3" />
      <rect className="il-line" x={44} y={24} width={50} height={4} rx="2" />
      <rect className="il-line" x={44} y={33} width={40} height={3} rx="1.5" />
      <rect className="il-line" x={44} y={40} width={46} height={3} rx="1.5" />
      <rect className="il-accent" x={44} y={56} width={24} height={9} rx="4.5" />
      <rect className="il-dark" x={112} y={10} width={38} height={72} rx="7" />
      <rect className="il-paper" x={115} y={17} width={32} height={58} rx="3" />
      <rect className="il-accent" x={119} y={22} width={10} height={10} rx="3" />
      <rect className="il-warn" x={133} y={22} width={10} height={10} rx="3" />
      <rect className="il-ok" x={119} y={36} width={10} height={10} rx="3" />
      <rect className="il-accent-light" x={133} y={36} width={10} height={10} rx="3" />
    </>
  ),
  // CPU とメモリ：中で 0 と 1 が流れる
  コンピュータの基礎知識: () => (
    <>
      <path className="il-pin" d="M30 18v-8M42 18v-8M54 18v-8M30 72v8M42 72v8M54 72v8M15 33H7M15 45H7M15 57H7M69 33h8M69 45h8M69 57h8" />
      <rect className="il-dark" x={15} y={18} width={54} height={54} rx="6" />
      <rect className="il-accent" x={27} y={30} width={30} height={30} rx="3" />
      <text className="il-white-text" x={32} y={48.5} style={sans}>
        CPU
      </text>
      <path className="il-arrow" d="M84 45h12M92 41l4 4-4 4" />
      <rect className="il-ok-soft" x={102} y={14} width={48} height={62} rx="4" />
      <text className="il-ok-text" x={107} y={28} style={mono}>
        0101
      </text>
      <text className="il-ok-text" x={107} y={40} style={mono}>
        1100
      </text>
      <text className="il-ok-text" x={107} y={52} style={mono}>
        0011
      </text>
      <text className="il-ok-text" x={107} y={64} style={mono}>
        1010
      </text>
    </>
  ),
  // AI と相談しながら作る：会話の吹き出しときらめき
  AIの活用: () => (
    <>
      <path className="il-paper" d="M14 14h70a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H32l-10 8v-8h-8a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" />
      <rect className="il-line" x={18} y={23} width={52} height={4} rx="2" />
      <rect className="il-line" x={18} y={32} width={36} height={4} rx="2" />
      <path className="il-accent" d="M76 40h64a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6h-8v8l-10-8H76a6 6 0 0 1-6-6V46a6 6 0 0 1 6-6z" />
      <text className="il-white-text" x={80} y={54} style={{ ...mono, fontWeight: 700 }}>
        {'{ }'}
      </text>
      <rect className="il-white" x={98} y={49} width={38} height={4} rx="2" />
      <rect className="il-white" x={80} y={60} width={46} height={4} rx="2" />
      <path className="il-warn" d="M124 8l2.6 6.4L133 17l-6.4 2.6L124 26l-2.6-6.4L115 17l6.4-2.6z" />
      <path className="il-warn" d="M142 22l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z" />
    </>
  ),
};
