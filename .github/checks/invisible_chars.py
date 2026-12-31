#!/usr/bin/env python3
"""見えない文字が続けて並ぶファイルがあれば失敗する検査（2026-12-31、MJ の決定）。

悪い命令を見えない文字に置き換えてコードに隠す攻撃（GlassWorm）は、人が差分を読んでも、
部品の弱点の知らせ（Dependabot）でも見つけられない。攻撃では見えない文字が長く続くので、
3 字以上続いたら止める。絵文字や漢字の異体字で使う 1〜2 字の並びは止めない。

使い方：python3 -I .github/checks/invisible_chars.py             git で管理している全ファイルを見る
        python3 -I .github/checks/invisible_chars.py --self-test  検査そのものの試験
1 字ずつ離して隠したもの、\\u で始まる文字の番号で書いたもの、入れた部品の中身は見ない。
"""
import re
import subprocess
import sys

LIMIT = 3
RANGES = [
    (0x00AD, 0x00AD), (0x034F, 0x034F), (0x115F, 0x1160), (0x17B4, 0x17B5), (0x180B, 0x180F),
    (0x200B, 0x200F), (0x202A, 0x202E), (0x2060, 0x206F), (0x3164, 0x3164),
    (0xE000, 0xF8FF),      # 私用領域（決まった形が無い文字）
    (0xFE00, 0xFE0F),      # 異体字セレクタ
    (0xFEFF, 0xFEFF), (0xFFA0, 0xFFA0),
    (0xE0000, 0xE0FFF),    # タグ文字と、異体字セレクタの補助
    (0xF0000, 0x10FFFF),   # 私用領域の補助
]
PATTERN = re.compile("[" + "".join(f"{chr(a)}-{chr(b)}" for a, b in RANGES) + "]{%d,}" % LIMIT)


def find(data):
    """見えない文字の並びを（行、続く字数、最初の文字の番号）で返す。"""
    text = data.decode("utf-8", errors="replace")
    return [(text.count("\n", 0, m.start()) + 1, len(m[0]), f"U+{ord(m[0][0]):04X}") for m in PATTERN.finditer(text)]


def self_test():
    vs, sup = chr(0xFE0F), chr(0xE0100)
    hidden = "".join(chr(0xE0100 + b - 16) if b >= 16 else chr(0xFE00 + b) for b in b"alert(1)")
    stop = [f"eval(d(`{hidden}`))", "x" + sup * 3, "a" + chr(0x200B) * 3, chr(0xE001) * 4, "\n\n" + chr(0xE0041) * 5]
    ok = ["看護記録", f"注意 {chr(0x26A0)}{vs}", f"辻{sup}さん", f"{chr(0x2764)}{vs}{chr(0x200D)}{chr(0x1F525)}", chr(0xFEFF) + "名前,値"]
    bad = [s for s in stop if not find(s.encode())] + [s for s in ok if find(s.encode())]
    assert not bad, [ascii(s) for s in bad]
    assert find(stop[4].encode()) == [(3, 5, "U+E0041")]
    print(f"検査の試験：止める例 {len(stop)} 件、止めない例 {len(ok)} 件、合格")


def main():
    if sys.argv[1:] == ["--self-test"]:
        return self_test()
    entries = subprocess.run(["git", "ls-files", "-s", "-z"], check=True, capture_output=True).stdout.split(b"\0")
    seen, bad = 0, 0
    for entry in filter(None, entries):
        meta, path = entry.split(b"\t", 1)
        if meta[:6] in (b"120000", b"160000"):  # リンクと、別のリポジトリへの参照
            continue
        with open(path, "rb") as f:
            hits = find(f.read())
        seen += 1
        for line, length, first in hits[:5]:
            bad += 1
            name = ascii(path.decode("utf-8", errors="replace"))
            print(f"::error::見えない文字が {length} 字続いています：{name} の {line} 行目（最初の文字 {first}）。隠された命令の疑いがあります。マージせず、入れた人と出どころを確かめてください。")
    print(f"見えない文字の検査：{seen} ファイルを見ました。止める並びは {bad} か所です。")
    if not seen:
        sys.exit("::error::見たファイルが 0 件です。検査が働いていません。")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
