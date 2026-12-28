# 架空の生徒20人の家庭学習時間（分）
times = [5, 8, 10, 12, 15, 18, 19, 20, 21, 22,
         25, 26, 28, 29, 30, 31, 34, 37, 40, 45]

# 比較する階級幅（分）
datasets = {
    "A：基準の条件": 10,
    "B：比較する条件": 5
}
initial_data = "A：基準の条件"

def analyze(width):
    if not isinstance(width, int) or not 1 <= width <= 50:
        raise ValueError("階級幅は1～50の整数")
    if not times or len(times) > 100 or any(
            not isinstance(t, int) or not 0 <= t < 50 for t in times):
        raise ValueError("学習時間は0～49分、100人まで")

    labels = []
    counts = []
    rows = []

    # 階級ごとに該当する人数を数える
    for lower in range(0, 50, width):
        upper = lower + width
        count = 0
        for t in times:
            if lower <= t < upper:
                count += 1
        labels.append(str(lower) + "～" + str(upper))
        counts.append(count)
        rows.append([str(lower) + "以上 " + str(upper) + "未満", count])

    return {
        "metrics": [["階級幅（分）", width],
                    ["階級数", len(counts)],
                    ["合計人数", sum(counts)]],
        "headers": ["階級（分）", "度数（人）"],
        "rows": rows,
        "chart": {"kind": "histogram", "labels": labels,
                  "values": counts, "y_min": 0,
                  "y_max": len(times), "unit": "人"}
    }

# 最初の条件で実際に集計する
result = analyze(datasets[initial_data])
