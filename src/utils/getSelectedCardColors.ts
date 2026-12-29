import { Card, CardColor } from '../data/types';

export function getSelectedCardColors(selectedCards: [Card, Card, Card]): [CardColor, CardColor, CardColor] {
  return selectedCards.map((selectedCard) => {
    if (selectedCard.category === 'extra') {
      throw new Error('invalid card type');
    }
    return selectedCard.color;
  }) as [CardColor, CardColor, CardColor];
}
