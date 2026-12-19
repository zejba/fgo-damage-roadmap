// 撃破率計算
export function calcPassRate(
  d1: number,
  d2: number,
  d3: number,
  d4: number,
  target: number,
) {
  if ((d1 + d2 + d3 + d4) * 1.099 < target) {
    return 0;
  }
  if ((d1 + d2 + d3 + d4) * 0.9 >= target) {
    return 100;
  }
  const first = [];
  const second = [];
  for (let i = 0.9; i <= 1.099; i += 0.001) {
    for (let j = 0.9; j <= 1.099; j += 0.001) {
      first.push(Math.floor(d1 * i + d2 * j));
      second.push(Math.floor(d3 * i + d4 * j));
    }
  }
  first.sort((a, b) => a - b);
  second.sort((a, b) => a - b);
  let cnt = 0;
  let right = 39999;
  for (let i = 0; i < 40000; i += 1) {
    if (first[i]! >= target) {
      break;
    }
    while (right > 0 && first[i]! + second[right]! >= target) {
      right -= 1;
    }
    cnt += right + 1;
  }
  return Math.round((1600000000 - cnt) / 160000) / 100;
}
