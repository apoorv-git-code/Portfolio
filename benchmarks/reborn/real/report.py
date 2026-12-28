"""Render the aggregate table and forest plot, or check tracked copies in CI."""
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
NAMES = {
    "overlap": "Skill overlap", "bm25": "BM25", "lsa": "LSA",
    "hybrid": "Hybrid", "reborn": "Reborn",
    "bm25_allow_unknown": "Allow unknown", "bm25_require_known": "Listed match only",
}


def render(data):
    table = ["| Method | Hits | P@5 | Recall@5 | NDCG@5 | Fill | Empty |",
             "|---|---:|---:|---:|---:|---:|---:|"]
    comparisons = []
    if NAMES.keys() != data["metrics"].keys():
        raise ValueError("Unexpected set of methods")
    for key, name in NAMES.items():
        row = data["metrics"][key]
        hits = data["audit"][key + "_hits"]
        empty = data["audit"][key + "_empty"]
        table.append(f"| {name} | {hits} | {row['precision']:.2%} | {row['recall']:.2%} | "
                     f"{row['ndcg']:.4f} | {row['fill']:.2%} | {empty} |")
        if key != "bm25":
            comparisons.append((name, data["precision_difference_vs_bm25"][key]))
    comparisons.append(("Listed vs allow", data["strict_minus_allow_unknown"]))
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 385">',
           '<rect width="860" height="385" fill="#f7fafc"/>',
           '<g font-family="Arial,sans-serif" font-size="15" fill="#152e45">',
           '<text x="20" y="30" font-size="20" font-weight="bold">Precision@5 difference in percentage points</text>',
           '<text x="20" y="55">Paired 95% intervals against BM25. Last row compares the two contract policies.</text>']
    for tick in [-1, 0, 1, 2]:
        x = 340 + 140*tick
        color = "#52677a" if tick == 0 else "#d4e0eb"
        svg.extend([f'<path d="M{x} 76V345" stroke="{color}"/>',
                    f'<text x="{x}" y="368" text-anchor="middle">{tick}</text>'])
    for i, (name, row) in enumerate(comparisons):
        y = 96 + i*38
        low, high = [100*v or 0 for v in row["ci95"]]
        d = row["delta"]*100
        color = "#9e4810" if i == 6 else "#006963"
        svg.extend([f'<text x="20" y="{y+5}">{name}</text>',
                    f'<path d="M{340+140*low:.2f} {y}H{340+140*high:.2f}" stroke="{color}" stroke-width="3"/>',
                    f'<circle cx="{340+140*d:.2f}" cy="{y}" r="6" fill="{color}"/>',
                    f'<text x="654" y="{y+5}">{d:+.2f}  [{low:.2f}, {high:.2f}]</text>'])
    return "\n".join(table), "\n".join(svg + ["</g></svg>", ""])


if __name__ == "__main__":
    table, plot = render(json.loads((HERE / "results.json").read_text()))
    if "--check" in sys.argv:
        if table not in (HERE / "README.md").read_text(encoding="utf8") or plot != (HERE / "intervals.svg").read_text():
            raise SystemExit("Table or plot differs from results.json")
    else:
        print(table)
        (HERE / "intervals.svg").write_text(plot, encoding="utf8")
