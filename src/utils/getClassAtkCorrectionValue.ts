// クラス補正
export function getClassAtkCorrectionValue(servantClass: string) {
  switch (servantClass) {
    case 'berserker':
    case 'ruler':
    case 'avenger':
      return 1100;
    case 'lancer':
      return 1050;
    case 'archer':
      return 950;
    case 'caster':
    case 'assassin':
      return 900;
    default:
      return 1000;
  }
}
