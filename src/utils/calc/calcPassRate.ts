import { f32 } from './float32bit';

// 撃破率計算
export function calcPassRate(
  card1: (randomModifier: number) => number,
  card2: (randomModifier: number) => number,
  card3: (randomModifier: number) => number,
  card4: (randomModifier: number) => number,
  target: number
) {
  const first = [];
  const second = [];
  for (let i = 900; i <= 1099; i += 1) {
    for (let j = 900; j <= 1099; j += 1) {
      const i_32 = f32(i / 1000);
      const j_32 = f32(j / 1000);
      const card1Damage = card1(i_32);
      const card2Damage = card2(j_32);
      const card3Damage = card3(i_32);
      const card4Damage = card4(j_32);
      first.push(card1Damage + card2Damage);
      second.push(card3Damage + card4Damage);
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
