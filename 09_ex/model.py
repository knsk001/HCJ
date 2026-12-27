# 架空の生徒10人の通学時間（分）
# BはAの35分だけを120分に変えたデータ
datasets = {
    "A：通常のデータ": [20, 10, 30, 15, 25, 20, 35, 15, 20, 25],
    "B：長い通学時間を含む": [20, 10, 30, 15, 25, 20, 120, 15, 20, 25]
}
initial_data = "A：通常のデータ"

# 平均値、中央値、最頻値を求める関数
def analyze(data):
    ordered = sorted(data)
    n = len(ordered)

    # 平均値：合計 ÷ 個数
    average = sum(ordered) / n

    # 中央値：並べ替えたときの中央
    if n % 2 == 1:
        median = ordered[n // 2]
    else:
        median = (ordered[n // 2 - 1] + ordered[n // 2]) / 2

    # 値ごとの度数を数える
    counts = {}
    for value in ordered:
        counts[value] = ordered.count(value)

    # 最頻値：最も多く現れる値（同じ最多度数ならすべて）
    modes = []
    highest = max(counts.values())
    for value in counts:
        if counts[value] == highest and highest > 1:
            modes.append(value)

    return average, median, modes, ordered, list(counts.items())

# 最初のデータで分析を実行
average, median, modes, ordered, frequencies = analyze(datasets[initial_data])
