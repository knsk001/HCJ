import random

# モデルの条件と、最初に表示する値
days = 365
initial_people = 40
initial_trials = 100

# 1試行：架空のクラスを1つ作る
def create_class(people):
    birthdays = []
    for i in range(people):
        birthday = random.randint(1, days)
        birthdays.append(birthday)
    return birthdays

# 重複があれば、集合にしたとき個数が減る
def has_match(birthdays):
    return len(set(birthdays)) < len(birthdays)

# 発展課題：一致する理論上の確率（%）
def theory(people):
    return None

# クラスを何度も作り、一致がある回数を数える
def simulate(people, trials):
    matched = 0

    for i in range(trials):
        sample = create_class(people)
        if has_match(sample):
            matched += 1

    unmatched = trials - matched
    rate = matched / trials * 100

    # 最後のクラスで一致した誕生日番号
    duplicates = []
    for birthday in sample:
        if sample.count(birthday) > 1:
            duplicates.append(birthday)

    return matched, unmatched, rate, sample, duplicates, theory(people)

# 最初の条件でシミュレーションを実行
matched, unmatched, rate, sample, duplicates, probability = simulate(initial_people, initial_trials)
