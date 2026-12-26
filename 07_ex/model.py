import random

# 面の数と最初の試行回数
sides = 6
initial_trials = 60

# サイコロを振り、度数と相対度数を求める関数
def simulate(n, sides):
    counts = [0] * sides

    # n回サイコロを振る
    for i in range(n):
        dice = random.randint(1, sides)
        counts[dice - 1] += 1

    # 各目の相対度数（%）を求める
    rates = [0] * sides
    for i in range(sides):
        rates[i] = counts[i] / n * 100

    # 理論上の確率（%）
    theory = 100 / sides
    return counts, rates, theory

# 最初の条件でシミュレーションを実行
counts, rates, theory = simulate(initial_trials, sides)
