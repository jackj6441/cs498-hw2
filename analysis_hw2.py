import time
import uuid

import requests

A = "http://35.184.102.1:8080"
B = "http://34.32.120.202:8080"


def post_json(url, payload):
    t0 = time.perf_counter()
    r = requests.post(url, json=payload, timeout=10)
    dt = (time.perf_counter() - t0) * 1000
    return r, dt


def get(url):
    t0 = time.perf_counter()
    r = requests.get(url, timeout=10)
    dt = (time.perf_counter() - t0) * 1000
    return r, dt

def avg_ms(xs):
    return sum(xs) / len(xs)
def latency_test(base, n=10):
    reg, lst = [], []
    for _ in range(n):
        uname = f"lat_{uuid.uuid4().hex[:10]}"
        r, dt = post_json(f"{base}/register", {"username": uname})
        if r.status_code != 200:
            raise RuntimeError(f"register failed on {base}: {r.status_code} {r.text}")
        reg.append(dt)

    for _ in range(n):
        r, dt = get(f"{base}/list")
        if r.status_code != 200:
            raise RuntimeError(f"list failed on {base}: {r.status_code} {r.text}")
        lst.append(dt)

    return avg_ms(reg), avg_ms(lst)


def clear_all():
    r, _ = post_json(f"{A}/clear", {})
    if r.status_code != 200:
        raise RuntimeError(f"clear failed: {r.status_code} {r.text}")


def eventual_consistency_test(iters=100):
    misses = 0
    for _ in range(iters):
        uname = f"ec_{uuid.uuid4().hex[:10]}"
        r1, _ = post_json(f"{A}/register", {"username": uname})
        if r1.status_code != 200:
            raise RuntimeError(f"register failed: {r1.status_code} {r1.text}")

        r2, _ = get(f"{B}/list")
        if r2.status_code != 200:
            raise RuntimeError(f"list failed: {r2.status_code} {r2.text}")
        users = r2.json().get("users",[])
        if uname not in users:
            misses += 1
    return misses


if __name__ == "__main__":
    clear_all()

    a_reg, a_list = latency_test(A, n=10)
    b_reg, b_list = latency_test(B, n=10)

    clear_all()
    misses = eventual_consistency_test(iters=100)

    print("A /register avg(ms):", round(a_reg, 2))
    print("A /list     avg(ms):", round(a_list, 2))
    print("B /register avg(ms):", round(b_reg, 2))
    print("B /list     avg(ms):", round(b_list, 2))
    print("Eventual consistency misses (100 iters):", misses)
