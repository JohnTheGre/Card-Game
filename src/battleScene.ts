import Phaser from "phaser";
import Card from "./card";
import CardDatabase from "./cardDatabase";

export default class BattleScene extends Phaser.Scene {

    // only use the first 5 cards for player hand and then the other 5 for the enemy deck
  playerDeck = CardDatabase.slice(0, 5); 
  enemyDeck = CardDatabase.slice(5, 10);

  currentEnemyCard: Card | null = null;
  currentEnemySprite!: Phaser.GameObjects.Image;

  currentTurn: "PLAYER" | "ENEMY" | "END" = "PLAYER";

  attackButton!: Phaser.GameObjects.Text;
  selectedPlayerCard: Card | null = null;
  selectedPlayerSprite!: Phaser.GameObjects.Image;

  constructor() {
    super({ key: "BattleScene" });
  }

  preload() {
    console.log("✅ Preloading");

    this.load.image("battle", "assets/battle.png");

    CardDatabase.forEach(card => {
      this.load.image(card.name, card.image);
    });

    this.load.on("complete", () => {
      console.log("✅ All card images loaded");
    });
  }

  create() {
    console.log("✅ Scene created");

    const { width, height } = this.scale;

    // ===== TITLE =====
    this.add.text(width / 2, 50, "CARD BATTLE FIELD", {
      fontSize: "32px",
      color: "#ffffff",
    }).setOrigin(0.5, 0);

    // ===== MAIN FIELD =====
    this.add.image(width / 2, height / 2, "battle")
      .setDisplaySize(width * 0.95, height * 0.7)
      .setOrigin(0.5, 0.5);

    // ===== PLAYER ZONE =====
    const playerZone = this.add.rectangle(width / 2, height - 100, width * 0.8, 140, 0x1e3d59);
    playerZone.setStrokeStyle(2, 0xffffff);

    this.add.text(50, height - 150, "PLAYER", {
      color: "#ffffff",
      fontSize: "20px"
    });

    // ===== PLAYER HAND =====
    const startX = 200;
    const playerY = height - 120;
    const spacing = 220;

    CardDatabase.slice(0, 5).forEach((cardData, index) => {

      const card = new Card(cardData);

      const cardSprite = this.add.image(
        startX + index * spacing,
        playerY,
        card.name
      );

      cardSprite.setScale(0.6);
      cardSprite.setInteractive({ draggable: true });

      cardSprite.setData("originalX", cardSprite.x);
      cardSprite.setData("originalY", cardSprite.y);

      // CARD CLICK (SELECT)
      cardSprite.on("pointerdown", () => {

        if (this.currentTurn !== "PLAYER") return;

        this.selectedPlayerCard = card;
        this.selectedPlayerSprite = cardSprite;

        if (this.attackButton) this.attackButton.destroy();

        this.attackButton = this.add.text(
          cardSprite.x,
          cardSprite.y - 120,
          "ATTACK",
          {
            fontSize: "22px",
            color: "#ff0000",
            backgroundColor: "#000000"
          }
        )
        .setPadding(10)
        .setOrigin(0.5)
        .setInteractive();

        this.attackButton.on("pointerdown", () => {
          this.playerAttack();
        });

      });

      console.log(`Player ${card.name} - ATK: ${card.attack}, DEF: ${card.defense}`);
    });

    this.input.on("drag", (pointer, gameObject: any, dragX, dragY) => {
      gameObject.x = dragX;
      gameObject.y = dragY;
    });

    // ===== ENEMY ZONE =====
    const enemyZone = this.add.rectangle(width / 2, 100, width * 0.8, 140, 0x3b1c1c);
    enemyZone.setStrokeStyle(2, 0xffffff);

    this.add.text(50, 50, "ENEMY", {
      color: "#ffffff",
      fontSize: "20px"
    });

    // Spawn first enemy card
    this.spawnEnemyCard();
  }

  // ==============================
  // SPAWN ENEMY CARD
  // ==============================
  spawnEnemyCard() {

    if (this.enemyDeck.length === 0) {
      this.endGame("YOU WIN");
      return;
    }

    const index = Math.floor(Math.random() * this.enemyDeck.length);
    const data = this.enemyDeck[index];

    this.currentEnemyCard = new Card(data);

    if (this.currentEnemySprite) {
      this.currentEnemySprite.destroy();
    }

    this.currentEnemySprite = this.add.image(
      this.scale.width / 2,
      120,
      this.currentEnemyCard.name
    );

    this.currentEnemySprite.setScale(0.6);

    console.log(`👿 Enemy card: ${this.currentEnemyCard.name}`);
  }

  // ==============================
  // PLAYER ATTACK
  // ==============================
  playerAttack() {

    if (!this.selectedPlayerCard || !this.currentEnemyCard || this.currentTurn !== "PLAYER") return;

    console.log("⚔️ PLAYER ATTACK");

    if (this.selectedPlayerCard.attack > this.currentEnemyCard.defense) {

      console.log("✅ Enemy card destroyed!");

      this.enemyDeck = this.enemyDeck.filter(card =>
        card.name !== this.currentEnemyCard?.name
      );

      this.currentEnemySprite.destroy();
      this.attackButton.destroy();

      this.spawnEnemyCard();

    } else {

      console.log("❌ Your card was destroyed!");

      this.playerDeck = this.playerDeck.filter(card =>
        card.name !== this.selectedPlayerCard?.name
      );

      this.selectedPlayerSprite.destroy();
      this.attackButton.destroy();
    }

    this.selectedPlayerCard = null;

    this.currentTurn = "ENEMY";

    this.time.delayedCall(1200, () => {
      this.enemyAttack();
    });

  }

  // ==============================
  // ENEMY ATTACK (LOWEST DEF)
  // ==============================
  enemyAttack() {

    if (this.playerDeck.length === 0) {
      this.endGame("YOU LOSE");
      return;
    }

    if (!this.currentEnemyCard) return;

    console.log("👿 ENEMY ATTACK");

    let lowestCardData = this.playerDeck.reduce((lowest, card) =>
      card.defense < lowest.defense ? card : lowest
    );

    if (this.currentEnemyCard.attack > lowestCardData.defense) {

      console.log(`👿 Enemy destroyed ${lowestCardData.name}`);

      this.playerDeck = this.playerDeck.filter(card =>
        card.name !== lowestCardData.name
      );

      // Destroy the sprite on screen
      this.children.list.forEach((obj: any) => {
        if (obj.texture && obj.texture.key === lowestCardData.name) {
          obj.destroy();
        }
      });

    } else {
      console.log("Enemy failed the attack.");
    }

    this.currentTurn = "PLAYER";
  }

  // ==============================
  // END GAME
  // ==============================
  endGame(message: string) {

    this.add.text(
      this.scale.width / 2,
      this.scale.height / 2,
      message,
      { fontSize: "64px", color: "#ff0000" }
    ).setOrigin(0.5);

    this.currentTurn = "END";
  }

}
