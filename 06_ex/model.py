# 天体名と重力加速度（m/s²）
places = {
    "地球": 9.81,
    "月": 1.62,
    "火星": 3.71,
    "水星": 3.70,
    "金星": 8.87,
    "木星": 24.79
}

# 最初に表示する天体と初速度（m/s）
initial_place = "月"
initial_speed = 3

# ジャンプの高さ（m）を求める関数
def height(v, g):
    return v ** 2 / (2 * g)


# シミュレーションを行う関数
def simulate(place, v):
    g = places[place]
    earth = height(v, 9.81)
    jump = height(v, g)
    ratio = jump / earth
    return earth, jump, ratio

# 最初の条件でシミュレーションを実行
earth, jump, ratio = simulate(initial_place, initial_speed)
