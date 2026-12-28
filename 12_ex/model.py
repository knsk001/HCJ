# 架空のアンケート満足度（各100人、単位%）
groups = ["A組", "B組", "C組"]
values = [92, 95, 98]

# 縦軸の開始値を比較する
datasets = {
    "A：基準の表示": 0,
    "B：比較する表示": 80
}
initial_data = "A：基準の表示"

def analyze(start):
    if len(groups) != len(values) or not values:
        raise ValueError("グループ名と割合の個数をそろえる")
    if not 0 <= start < 100 or any(
            not start <= v <= 100 for v in values):
        raise ValueError("縦軸開始値と割合（0～100）を確認する")

    # 元の値から差を求める
    difference = max(values) - min(values)
    rows = []
    for i in range(len(values)):
        rows.append([groups[i], values[i]])

    return {
        "metrics": [["最小（%）", min(values)],
                    ["最大（%）", max(values)],
                    ["差（ポイント）", difference]],
        "headers": ["グループ", "満足度（%）"],
        "rows": rows,
        "chart": {"kind": "bar", "labels": groups,
                  "values": values, "y_min": start,
                  "y_max": 100, "unit": "%"}
    }

# 最初の縦軸で表示用データを計算
result = analyze(datasets[initial_data])
