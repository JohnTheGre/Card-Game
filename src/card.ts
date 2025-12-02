export default class Card {
  name: string;
  animal: string;
  attack: number;
  defense: number;
  image: string;

  constructor(data: any) {
    this.name = data.name;
    this.animal = data.animal;
    this.attack = data.attack;
    this.defense = data.defense;
    this.image = data.image;
  }
}
    