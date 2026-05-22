const BODY_OPTIONS = [
    'blue_body_circle', 'blue_body_rhombus', 'blue_body_square',
    'green_body_circle', 'green_body_rhombus', 'green_body_square',
    'pink_body_circle', 'pink_body_rhombus', 'pink_body_square',
    'purple_body_circle', 'purple_body_rhombus', 'purple_body_square',
    'red_body_circle',
    'yellow_body_circle', 'yellow_body_rhombus', 'yellow_body_square'
];

const SMILE_FACES = [
    'face_smile_closed_eye',
    'face_smile_open_eye',
    'face_smile_open_eye_2',
    'face_smile_open_eye_3'
];

const FROWN_FACES = [
    'face_frown_closed_eye',
    'face_frown_closed_eye_2',
    'face_frown_open_eye',
    'face_frown_open_eye_2'
];

const PEOPLE_COUNT = 10;
const SPEED_RANGE = { min: 20, max: 80 };
const CLICK_WINDOW_MS = 2000;
const WINS_NEEDED = 10;
const MAX_HEARTS = 3;

const SKY_TOP = 0x87ceeb;
const SKY_BOTTOM = 0xd4eef7;
const CLOUD_COLORS = [0xffffff, 0xf0f8ff, 0xe8f4fd, 0xf5faff];

class Person {
    constructor(scene, x, y, bodyKey, faceKey) {
        this.scene = scene;
        this.isSmiling = true;
        this.originalFaceKey = faceKey;
        this.isChanged = false;

        this.container = scene.add.container(x, y);

        this.bodyImage = scene.add.image(0, 0, bodyKey);
        this.faceImage = scene.add.image(0, 0, faceKey);

        this.container.add([this.bodyImage, this.faceImage]);
        this.container.setSize(this.bodyImage.width, this.bodyImage.height);
        this.container.setInteractive();

        this.vx = Phaser.Math.Between(SPEED_RANGE.min, SPEED_RANGE.max) * (Math.random() < 0.5 ? 1 : -1);
        this.vy = Phaser.Math.Between(SPEED_RANGE.min, SPEED_RANGE.max) * (Math.random() < 0.5 ? 1 : -1);

        this.container.on('pointerdown', () => scene.onPersonClick(this));
    }

    changeToFrown() {
        this.isSmiling = false;
        this.isChanged = true;
        this.faceImage.setTexture(Phaser.Utils.Array.GetRandom(FROWN_FACES));
    }

    restoreSmile() {
        this.isSmiling = true;
        this.isChanged = false;
        this.faceImage.setTexture(this.originalFaceKey);
    }

    flashFail() {
        this.scene.tweens.add({
            targets: this.container,
            alpha: 0.3,
            duration: 100,
            yoyo: true,
            repeat: 2
        });
    }

    playClickJuice() {
        this.scene.tweens.killTweensOf(this.container, 'scaleX');
        this.scene.tweens.killTweensOf(this.container, 'scaleY');
        this.container.setScale(1);
        this.scene.tweens.add({
            targets: this.container,
            scaleX: 1.3,
            scaleY: 1.3,
            duration: 80,
            yoyo: true,
            ease: 'Back.easeOut'
        });

        const worldX = this.container.x;
        const worldY = this.container.y;

        const RAINBOW = [0xff0000, 0xff8800, 0xffff00, 0x00ff00, 0x0088ff, 0x8800ff];
        const particles = this.scene.add.particles(worldX, worldY, 'pixel', {
            speed: { min: 120, max: 300 },
            scale: { start: 1.2, end: 0 },
            angle: { min: 0, max: 360 },
            tint: RAINBOW,
            lifespan: 600,
            quantity: 24,
            emitting: false
        }).setDepth(50);
        particles.explode();
        this.scene.time.delayedCall(600, () => particles.destroy());
    }

    playBounceJuice(side) {
        const worldX = this.container.x;
        const worldY = this.container.y;
        let angleMin, angleMax;

        if (side === 'left') { angleMin = -60; angleMax = 60; }
        else if (side === 'right') { angleMin = 120; angleMax = 240; }
        else if (side === 'top') { angleMin = 30; angleMax = 150; }
        else { angleMin = 210; angleMax = 330; }

        const RAINBOW = [0xff0000, 0xff8800, 0xffff00, 0x00ff00, 0x0088ff, 0x8800ff];
        const particles = this.scene.add.particles(worldX, worldY, 'spark', {
            speed: { min: 60, max: 160 },
            scale: { start: 1.0, end: 0 },
            angle: { min: angleMin, max: angleMax },
            tint: RAINBOW,
            lifespan: 400,
            quantity: 12,
            emitting: false
        }).setDepth(50);
        particles.explode();
        this.scene.time.delayedCall(400, () => particles.destroy());
    }

    update(delta) {
        const dt = delta / 1000;
        let x = this.container.x + this.vx * dt;
        let y = this.container.y + this.vy * dt;
        const halfW = this.bodyImage.width / 2;
        const halfH = this.bodyImage.height / 2;
        let bounceSide = null;

        if (x - halfW < 0) { x = halfW; this.vx *= -1; bounceSide = 'left'; }
        if (x + halfW > 800) { x = 800 - halfW; this.vx *= -1; bounceSide = 'right'; }
        if (y - halfH < 0) { y = halfH; this.vy *= -1; bounceSide = 'top'; }
        if (y + halfH > 600) { y = 600 - halfH; this.vy *= -1; bounceSide = 'bottom'; }

        if (bounceSide) {
            this.scene.tweens.killTweensOf(this.container, 'scaleX');
            this.scene.tweens.killTweensOf(this.container, 'scaleY');
            this.container.setScale(1);
            this.scene.tweens.add({
                targets: this.container,
                scaleX: 1.15,
                scaleY: 0.85,
                duration: 60,
                yoyo: true,
                ease: 'Quad.easeOut'
            });
            this.playBounceJuice(bounceSide);
        }

        this.container.x = x;
        this.container.y = y;
    }
}

class PixelCloud {
    constructor(scene, x, y, scale) {
        this.scene = scene;
        this.pixelSize = 4 * (scale || 1);
        this.pixels = [];
        this.speed = Phaser.Math.Between(5, 15);
        this.baseX = x;
        this.baseY = y;

        const layout = [
            [0,0,1,1,0,0,0],
            [0,1,1,1,1,1,0],
            [1,1,1,1,1,1,1],
            [1,1,1,1,1,1,1],
            [0,1,1,1,1,1,0],
            [0,0,1,1,1,0,0],
            [0,0,0,1,0,0,0],
        ];

        const color = Phaser.Utils.Array.GetRandom(CLOUD_COLORS);
        this.container = scene.add.container(x, y);

        for (let r = 0; r < layout.length; r++) {
            for (let c = 0; c < layout[r].length; c++) {
                if (layout[r][c]) {
                    const px = scene.add.rectangle(
                        (c - 3) * this.pixelSize,
                        (r - 3) * this.pixelSize,
                        this.pixelSize,
                        this.pixelSize,
                        color
                    );
                    this.pixels.push(px);
                    this.container.add(px);
                }
            }
        }

        this.container.setAlpha(Phaser.Math.FloatBetween(0.5, 0.85));
        this.container.setDepth(1);
    }

    update(delta) {
        const dt = delta / 1000;
        this.container.x += this.speed * dt;
        if (this.container.x > 880) {
            this.container.x = -60;
            this.container.y = Phaser.Math.Between(20, 160);
        }
    }
}

class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        BODY_OPTIONS.forEach(key => {
            this.load.image(key, `assets/${key}.png`);
        });

        SMILE_FACES.forEach(name => this.load.image(name, `assets/${name}.png`));
        FROWN_FACES.forEach(name => this.load.image(name, `assets/${name}.png`));

        let g = this.make.graphics({ add: false });
        g.fillStyle(0xffffff, 1);
        g.fillRect(0, 0, 16, 16);
        g.generateTexture('pixel', 16, 16);
        g.destroy();

        g = this.make.graphics({ add: false });
        g.fillStyle(0xffffff, 1);
        g.fillRect(0, 0, 10, 10);
        g.generateTexture('spark', 10, 10);
        g.destroy();
    }

    createSkyBackground() {
        const bg = this.add.graphics().setDepth(0);
        for (let y = 0; y < 600; y++) {
            const t = y / 600;
            const r = Phaser.Math.Interpolation.Linear([(SKY_TOP >> 16) & 0xff, (SKY_BOTTOM >> 16) & 0xff], t);
            const g = Phaser.Math.Interpolation.Linear([(SKY_TOP >> 8) & 0xff, (SKY_BOTTOM >> 8) & 0xff], t);
            const b = Phaser.Math.Interpolation.Linear([SKY_TOP & 0xff, SKY_BOTTOM & 0xff], t);
            bg.fillStyle(Phaser.Display.Color.GetColor(r, g, b));
            bg.fillRect(0, y, 800, 1);
        }

        const pixelSize = 4;
        for (let y = 0; y < 600; y += pixelSize) {
            for (let x = 0; x < 800; x += pixelSize) {
                if (Math.random() < 0.015) {
                    const brightness = Phaser.Math.Between(0, 30);
                    bg.fillStyle(Phaser.Display.Color.GetColor(
                        Math.min(255, ((SKY_TOP >> 16) & 0xff) + brightness),
                        Math.min(255, ((SKY_TOP >> 8) & 0xff) + brightness),
                        Math.min(255, (SKY_TOP & 0xff) + brightness)
                    ), 0.3);
                    bg.fillRect(x, y, pixelSize, pixelSize);
                }
            }
        }

        this.clouds = [];
        for (let i = 0; i < 6; i++) {
            const x = Phaser.Math.Between(-40, 840);
            const y = Phaser.Math.Between(20, 160);
            const scale = Phaser.Math.FloatBetween(0.6, 1.4);
            this.clouds.push(new PixelCloud(this, x, y, scale));
        }
    }

    create() {
        this.people = [];
        this.hearts = MAX_HEARTS;
        this.score = 0;
        this.gameOver = false;
        this.activeChallenge = null;
        this.challengeTimer = null;

        this.createSkyBackground();

        for (let i = 0; i < PEOPLE_COUNT; i++) {
            const bodyKey = Phaser.Utils.Array.GetRandom(BODY_OPTIONS);
            const faceKey = Phaser.Utils.Array.GetRandom(SMILE_FACES);

            const x = Phaser.Math.Between(80, 720);
            const y = Phaser.Math.Between(80, 520);

            const person = new Person(this, x, y, bodyKey, faceKey);
            this.people.push(person);
        }

        this.heartsText = this.add.text(10, 10, '', {
            fontSize: '24px',
            fontFamily: 'Arial',
            color: '#e74c3c',
            padding: { x: 8, y: 4 }
        }).setDepth(100);

        this.scoreText = this.add.text(790, 10, '', {
            fontSize: '20px',
            fontFamily: 'Arial',
            color: '#333333',
            padding: { x: 8, y: 4 }
        }).setOrigin(1, 0).setDepth(100);

        this.promptText = this.add.text(400, 300, '', {
            fontSize: '28px',
            fontFamily: 'Arial',
            color: '#333333',
            backgroundColor: '#ffffffdd',
            align: 'center',
            padding: { x: 20, y: 16 },
            wordWrap: { width: 500 }
        }).setOrigin(0.5).setDepth(200);

        this.centerMessage = this.add.text(400, 280, '', {
            fontSize: '48px',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            color: '#e74c3c',
            stroke: '#ffffff',
            strokeThickness: 4,
            padding: { x: 12, y: 8 }
        }).setOrigin(0.5).setDepth(200);

        this.updateHUD();
        this.showStartPrompt();
    }

    showStartPrompt() {
        this.promptText.setText(
            'Someone will randomly start frowning!\n\n' +
            'Click them within 2 seconds to cheer them up!\n\n' +
            `Restore ${WINS_NEEDED} smiles to win.\n` +
            `You have ${MAX_HEARTS} hearts — don't let them frown!\n\n` +
            'Click anywhere to start!'
        );
        this.input.once('pointerdown', () => {
            this.promptText.setVisible(false);
            this.startChallengeLoop();
        });
    }

    startChallengeLoop() {
        if (this.gameOver) return;
        const delay = Phaser.Math.Between(1500, 3500);
        this.challengeTimer = this.time.delayedCall(delay, () => this.triggerChallenge(), this);
    }

    triggerChallenge() {
        if (this.gameOver) return;

        const smilingPeople = this.people.filter(p => p.isSmiling);
        if (smilingPeople.length === 0) {
            this.startChallengeLoop();
            return;
        }

        const target = Phaser.Utils.Array.GetRandom(smilingPeople);
        target.changeToFrown();
        this.activeChallenge = target;

        this.challengeTimer = this.time.delayedCall(CLICK_WINDOW_MS, () => {
            if (this.activeChallenge === target && target.isChanged) {
                this.onFail(target);
            }
        }, this);
    }

    onPersonClick(person) {
        if (this.gameOver || !person.isChanged) return;

        this.activeChallenge = null;
        this.challengeTimer.remove();

        person.restoreSmile();
        person.playClickJuice();

        this.score++;
        this.updateHUD();
        this.showCenterMessage('😊', 0x27ae60);

        if (this.score >= WINS_NEEDED) {
            this.winGame();
        } else {
            this.startChallengeLoop();
        }
    }

    onFail(person) {
        if (this.gameOver) return;

        person.restoreSmile();
        person.flashFail();

        this.hearts--;
        this.updateHUD();
        this.showCenterMessage('💔', 0xe74c3c);

        if (this.hearts <= 0) {
            this.loseGame();
        } else {
            this.startChallengeLoop();
        }
    }

    showCenterMessage(emoji, color) {
        this.centerMessage.setText(emoji);
        this.centerMessage.setAlpha(1);

        this.tweens.add({
            targets: this.centerMessage,
            y: 200,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this.centerMessage.y = 280;
            }
        });
    }

    updateHUD() {
        const hearts = '♥'.repeat(this.hearts) + '♡'.repeat(MAX_HEARTS - this.hearts);
        this.heartsText.setText(hearts);
        this.scoreText.setText(`Smiles: ${this.score}/${WINS_NEEDED}`);
    }

    winGame() {
        this.gameOver = true;

        this.add.text(400, 260, 'YOU WIN!', {
            fontSize: '72px',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            color: '#f1c40f',
            stroke: '#e67e22',
            strokeThickness: 8,
            shadow: {
                offsetX: 4,
                offsetY: 4,
                color: '#000',
                blur: 8,
                fill: true
            },
            padding: { x: 20, y: 12 }
        }).setOrigin(0.5).setDepth(300);

        this.add.text(400, 340, `You restored ${WINS_NEEDED} smiles!`, {
            fontSize: '28px',
            fontFamily: 'Arial',
            color: '#333333',
            padding: { x: 12, y: 8 }
        }).setOrigin(0.5).setDepth(300);

        const clickToRetry = this.add.text(400, 400, 'Click to play again', {
            fontSize: '20px',
            fontFamily: 'Arial',
            color: '#7f8c8d',
            padding: { x: 12, y: 8 }
        }).setOrigin(0.5).setDepth(300);

        this.tweens.add({
            targets: clickToRetry,
            alpha: 0.3,
            duration: 600,
            yoyo: true,
            repeat: -1
        });

        this.input.once('pointerdown', () => this.scene.restart());
    }

    loseGame() {
        this.gameOver = true;
        this.promptText.setText(
            '💔 Game Over 💔\n\n' +
            `You restored ${this.score} smiles.\n\n` +
            'Click to try again'
        );
        this.promptText.setVisible(true);
        this.input.once('pointerdown', () => this.scene.restart());
    }

    update(_time, delta) {
        if (this.gameOver) return;
        this.people.forEach(person => person.update(delta));
        this.clouds.forEach(cloud => cloud.update(delta));
    }
}
