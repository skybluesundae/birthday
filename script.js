const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const endingPopup = document.getElementById("endingPopup");
const closePopupBtn = document.getElementById("closePopup");


function goToMenu() {
    window.location.href = "index.html";
}
ctx.imageSmoothingEnabled = false;

closePopupBtn.addEventListener("click", goToMenu);

endingPopup.addEventListener("click", (e) => {
    if (e.target === endingPopup) {
        goToMenu();
    }
});

/* ======================
   GAME STATE
====================== */
let gameState = "RUNNING"; // RUNNING, FADING_OUT, FADING_IN, MEETING
let spriteSwapped = false;

/* ======================
   FADE SYSTEM
====================== */
let fadeAlpha = 0;
const fadeSpeed = 0.04;

/* ======================
   WORLD
====================== */
let cameraX = 0;
const SCALE = 3;

/* ======================
   PLAYER
====================== */
const player = {
    width: 60 * SCALE,
    height: 70 * SCALE,
    x: canvas.width / 3,
    y: 0,

    baseSpeed: 2.8,
    speed: 2.8,

    velocityY: 0,
    gravity: 0.22,
    jumpPower: -12,
    maxFallSpeed: 6.5,
    airControlBoost: 1.8,

    onGround: false,

    normalImage: null,
    revealImage: null,
    currentImage: null
};

player.y = canvas.height - player.height;

/* ======================
   IMAGES
====================== */
const caveBg = new Image();
caveBg.src = "images/cave.png";

const geralt = new Image();
geralt.src = "images/geralt3.png";

const geraltReveal = new Image();
geraltReveal.src = "images/geraltroses.png";

const obstacleImg = new Image();
obstacleImg.src = "images/obstacle.png";

const yenImg = new Image();
yenImg.src = "images/yennefercake.png";

player.normalImage = geralt;
player.revealImage = geraltReveal;
player.currentImage = geralt;

/* ======================
   OBSTACLES
====================== */
const baseObstaclePositions = [2000, 3800, 5600, 7400, 9200];
let obstacles = [];

function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

function generateObstacles() {
    obstacles = baseObstaclePositions.map(base => ({
        x: base + randomBetween(-100, 100),
        scale: 1.5
    }));
}

generateObstacles();

/* ======================
   YEN
====================== */
const yen = {
    worldX: 11000,
    height: player.height * 0.7,
    width: player.width*0.9,
    alpha: 0,
    fadeSpeed: 0.05
};

/* ======================
   INPUT
====================== */
const keys = {};

document.addEventListener("keydown", e => {
    keys[e.key] = true;

    if (e.code === "Space" && player.onGround && gameState === "RUNNING") {
        player.velocityY = player.jumpPower;
        player.onGround = false;
    }
});

document.addEventListener("keyup", e => {
    keys[e.key] = false;
});

/* ======================
   RESET GAME
====================== */
function resetGame() {
    cameraX = 0;
    player.y = canvas.height - player.height;
    player.velocityY = 0;
    player.onGround = true;
    player.currentImage = player.normalImage;
    spriteSwapped = false;
    yen.alpha = 0;
    generateObstacles();
}

/* ======================
   UPDATE
====================== */
function update() {

    if (gameState === "RUNNING") {

        const distance = yen.worldX - cameraX;

        player.speed = distance < 1000
            ? player.baseSpeed * Math.max(0.5, distance / 1000)
            : player.baseSpeed;

        const horizontalBoost = player.onGround ? 1 : player.airControlBoost;

        if (keys["ArrowRight"])
            cameraX += player.speed * horizontalBoost;

        if (keys["ArrowLeft"])
            cameraX -= player.speed;

        cameraX = Math.max(0, cameraX);

        // Gravity
        player.velocityY += player.gravity;

        if (player.velocityY > player.maxFallSpeed)
            player.velocityY = player.maxFallSpeed;

        player.y += player.velocityY;

        const groundLevel = canvas.height - player.height;

        if (player.y >= groundLevel) {
            player.y = groundLevel;
            player.velocityY = 0;
            player.onGround = true;
        }

        // Obstacles
        obstacles.forEach(obs => {
            const screenX = obs.x - cameraX;

            const drawWidth = obstacleImg.width * obs.scale;
            const drawHeight = obstacleImg.height * obs.scale;
            const obstacleY = groundLevel + 25;

            const obstacleRect = {
                x: screenX + 20,
                y: obstacleY + 20,
                width: drawWidth - 40,
                height: drawHeight - 25
            };

            if (
                player.x < obstacleRect.x + obstacleRect.width &&
                player.x + player.width > obstacleRect.x &&
                player.y < obstacleRect.y + obstacleRect.height &&
                player.y + player.height > obstacleRect.y
            ) {
                gameState = "FADING_OUT";
            }
        });

        // YEN
        const yenScreenX = yen.worldX - cameraX;

        if (yenScreenX < canvas.width) {
            yen.alpha += yen.fadeSpeed;
            if (yen.alpha > 1) yen.alpha = 1;

            if (yen.alpha > 0.3 && !spriteSwapped) {
                player.currentImage = player.revealImage;
                spriteSwapped = true;
            }
        }

        if ( yen.alpha > 0.95 && yenScreenX <= player.x + player.width - 10 ) {
                gameState = "MEETING";
                endingPopup.style.display = "flex";
            }
    }

    /* ===== Fade Logic ===== */

    if (gameState === "FADING_OUT") {
        fadeAlpha += fadeSpeed;
        if (fadeAlpha >= 1) {
            fadeAlpha = 1;
            resetGame();
            gameState = "FADING_IN";
        }
    }

    if (gameState === "FADING_IN") {
        fadeAlpha -= fadeSpeed;
        if (fadeAlpha <= 0) {
            fadeAlpha = 0;
            gameState = "RUNNING";
        }
    }
}

/* ======================
   DRAW
====================== */
function drawCave() {
    if (!caveBg.complete) return;

    const scale = canvas.height / caveBg.height;
    const scaledWidth = Math.ceil(caveBg.width * scale);
    const offset = Math.floor(cameraX % scaledWidth);
    const startX = -offset;

    for (let x = startX; x < canvas.width + scaledWidth; x += scaledWidth) {
        ctx.drawImage(caveBg, x, 0, scaledWidth, canvas.height);
    }
}

function drawObstacles() {
    if (!obstacleImg.complete) return;

    const groundLevel = canvas.height - player.height;

    obstacles.forEach(obs => {
        const screenX = obs.x - cameraX;
        const drawWidth = obstacleImg.width * obs.scale;
        const drawHeight = obstacleImg.height * obs.scale;

        ctx.drawImage(
            obstacleImg,
            screenX,
            groundLevel + 25,
            drawWidth,
            drawHeight
        );
    });
}

function drawYen() {
    if (!yenImg.complete) return;

    const yenScreenX = yen.worldX - cameraX;
    const groundLevel = canvas.height - player.height;
    const yenY = player.y + 25 ;

    ctx.save();
    ctx.globalAlpha = yen.alpha;

    ctx.drawImage(
        yenImg,
        yenScreenX,
        yenY,
        yen.width,
        yen.height
    );

    ctx.restore();
}

function drawPlayer() {
    if (!player.currentImage.complete) return;

    ctx.drawImage(
        player.currentImage,
        player.x,
        player.y,
        player.width,
        player.height
    );
}

function drawFade() {
    if (fadeAlpha <= 0) return;

    ctx.fillStyle = `rgba(0,0,0,${fadeAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    update();

    drawCave();

    if (gameState !== "MEETING") {
        drawObstacles();
        drawYen();
        drawPlayer();
    }

    drawFade();

    requestAnimationFrame(gameLoop);
}

gameLoop();