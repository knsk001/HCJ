# 架空の5日間の家庭学習時間（分）
datasets = {
    "A：ばらつきが小さい": [18, 19, 20, 21, 22],
    "B：ばらつきが大きい": [0, 10, 20, 30, 40]
}
initial_data = "A：ばらつきが小さい"

# 平均、範囲、分散、標準偏差を求める
def analyze(data):
    if not data or len(data) > 50 or any(
            not isinstance(v, int) or not 0 <= v <= 50 for v in data):
        raise ValueError("学習時間は0～50分の整数、50件まで")
    n = len(data)
    average = sum(data) / n
    spread = max(data) - min(data)

    # 平均値からの差を2乗し、合計する
    total = 0
    rows = []
    labels = []
    for i, value in enumerate(data):
        diff = value - average
        total += diff ** 2
        label = str(i + 1) + "日目"
        labels.append(label)
        rows.append([label, value, round(diff, 2),
                     round(diff ** 2, 2)])

    variance = total / n
    sd = variance ** 0.5

    # 計算結果を表示用にまとめる
    return {
        "metrics": [["平均値", round(average, 2)],
                    ["範囲", spread],
                    ["分散", round(variance, 2)],
                    ["標準偏差", round(sd, 2)]],
        "headers": ["日", "時間(分)", "平均との差", "差の2乗"],
        "rows": rows,
        "chart": {"kind": "bar", "labels": labels,
                  "values": data, "y_min": 0,
                  "y_max": 50, "unit": "分"}
    }

# 最初の条件で実際に計算する
result = analyze(datasets[initial_data])
