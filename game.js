// Variables globales
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gameContainer = document.getElementById('gameContainer');
const scoreValue = document.getElementById('scoreValue');
const timerValue = document.getElementById('timerValue');
const highScoreValue = document.getElementById('highScoreValue');
const jumpSound = document.getElementById('jumpSound');
const coinSound = document.getElementById('coinSound');
const gameOverSound = document.getElementById('gameOverSound');

const canvasWidth = 1481.6;
const canvasHeight = 756;

canvas.width = canvasWidth;
canvas.height = canvasHeight;

let gameInterval;
let obstacles = [];
let platforms = [];
let score = 0;
let highScore = localStorage.getItem('highScore') || 0;
let isGameRunning = true;
let gameSpeed = 8; 
let speedIncreaseInterval;
let obstacleInterval;
let timerInterval;
let gameTime = 0;
const gravity = 1.2;
const lift = -25;

const minObstacleSpacing = 700; 
const minPlatformSpacing = 700; 

const background = new Image();
background.src = './images/backgame.jpg'; // Ruta relativa para la imagen de fondo

function updateHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('highScore', highScore);
    }
    highScoreValue.innerText = highScore;
}

// Clase Star (personaje principal)
class Star {
    constructor() {
        this.x = 50;
        this.y = canvas.height - 200;
        this.width = 135;
        this.height = 200;
        this.gravity = gravity;
        this.lift = lift;
        this.velocity = 0;
        this.jumpCount = 0;
        this.image = new Image();
        this.image.src = './images/star.png'; // Ruta relativa para la imagen del personaje
    }

    show() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }

    update() {
        this.velocity += this.gravity;
        this.y += this.velocity;
        if (this.y + this.height > canvas.height - 10) {
            this.y = canvas.height - this.height - 10;
            this.velocity = 0;
            this.jumpCount = 0;
        }
        if (this.y < 0) {
            this.y = 0;
            this.velocity = 0;
        }
    }

    jump() {
        if (this.jumpCount < 2) {
            this.velocity = this.lift;
            this.jumpCount++;
            jumpSound.volume = 1.0; 
            jumpSound.play();
        }
    }

    duck() {
        if (this.y + this.height < canvas.height - 10) {
            this.velocity = this.lift * -1.5; 
        }
    }
}

// Clase Obstacle (obstáculos)
class Obstacle {
    constructor(color) {
        this.x = canvas.width;
        this.y = canvas.height - 150 - 10;
        this.color = color;
        this.image = new Image();
        this.image.src = `./images/${color}Obstacle.png`; // Ruta relativa para la imagen del obstáculo

        if (color === 'black') {
            this.width = 132.3;
            this.height = 144;
        } else if (color === 'green') {
            this.width = 145.8;
            this.height = 150.3;
        } else if (color === 'red') {
            this.width = 108.9;
            this.height = 132.3;
        } else if (color === 'yellow') {
            this.width = 104.4;
            this.height = 153.9;
        } else if (color === 'blue') {
            this.image.onload = () => {
                this.width = this.image.width * 0.9;
                this.height = this.image.height * 0.9;
            };
        }
    }

    show() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }

    update() {
        this.x -= gameSpeed;
    }
}

// Clase Platform (plataformas)
class Platform {
    constructor() {
        this.x = canvas.width;
        this.y = canvas.height - 370;
        this.width = 225;
        this.height = 40.5;
        this.speed = gameSpeed;
    }

    show() {
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    update() {
        this.x -= this.speed;
    }
}

// Función para iniciar el juego
function startGame() {
    gameContainer.style.display = 'block';
    score = 0;
    gameTime = 0;
    obstacles = [];
    platforms = [];
    gameSpeed = 8;
    star = new Star();
    updateHighScore();
    gameLoop();
    gameInterval = setInterval(gameLoop, 1000 / 60);
    speedIncreaseInterval = setInterval(increaseSpeed, 100);
    obstacleInterval = setInterval(generateObstacles, 2000);
    timerInterval = setInterval(updateTimer, 1000);
}

function endGame() {
    clearInterval(gameInterval);
    clearInterval(speedIncreaseInterval);
    clearInterval(obstacleInterval);
    clearInterval(timerInterval);
    isGameRunning = false;
    updateHighScore();
    gameOverSound.volume = 1.0;
    gameOverSound.play();
}

function increaseSpeed() {
    if (gameTime > 10) {
        gameSpeed += 4 / (4000 / 100);
    }
}

function updateTimer() {
    gameTime++;
    timerValue.innerText = gameTime;
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
    star.update();
    star.show();
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].update();
        obstacles[i].show();

        if (obstacles[i].x + obstacles[i].width < 0) {
            obstacles.splice(i, 1);
            score++;
            scoreValue.innerText = score;
        }

        if (detectCollision(star, obstacles[i])) {
            if (obstacles[i].color === 'blue') {
                obstacles.splice(i, 1);
                score += 10;
                scoreValue.innerText = score;
                coinSound.volume = 1.0;
                coinSound.play();
            } else {
                star.velocity = star.lift;
                endGame();
            }
        }
    }

    if (Math.random() < 0.02) {
        if (platforms.length === 0 || canvas.width - platforms[platforms.length - 1].x > minPlatformSpacing) {
            platforms.push(new Platform());
        }
    }

    for (let i = platforms.length - 1; i >= 0; i--) {
        platforms[i].update();
        platforms[i].show();

        if (platforms[i].x + platforms[i].width < 0) {
            platforms.splice(i, 1);
        }

        if (detectPlatformCollision(star, platforms[i])) {
            if (star.y + star.height > platforms[i].y && star.velocity > 0) {
                star.y = platforms[i].y - star.height;
                star.velocity = 0;
                star.jumpCount = 0;
            }
        }
    }
}

function generateObstacles() {
    const colors = ['green', 'black', 'red', 'yellow', 'blue'];
    const numberOfObstacles = Math.floor(Math.random() * 3) + 1;
    let lastX = canvas.width;
    let previousColor = null;

    for (let i = 0; i < numberOfObstacles; i++) {
        let color;
        do {
            color = colors[Math.floor(Math.random() * colors.length)];
        } while (color === previousColor);
        previousColor = color;

        const obstacle = new Obstacle(color);
        obstacle.x = lastX + Math.random() * (700 - minObstacleSpacing) + minObstacleSpacing;
        lastX = obstacle.x + obstacle.width;
        obstacles.push(obstacle);
    }
}

function detectCollision(star, obstacle) {
    return (
        star.x + star.width > obstacle.x &&
        star.x < obstacle.x + obstacle.width &&
        star.y + star.height > obstacle.y &&
        star.y < obstacle.y + obstacle.height
    );
}

function detectPlatformCollision(star, platform) {
    return (
        star.x + star.width > platform.x &&
        star.x < platform.x + platform.width &&
        star.y + star.height > platform.y &&
        star.y < platform.y + platform.height &&
        star.y + star.height - star.velocity <= platform.y
    );
}

let star = new Star();

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        star.jump();
    }
    if (e.code === 'ArrowDown') {
        star.duck();
    }
});

// Iniciar el juego automáticamente al cargar la página
startGame();

function resizeCanvas() {
    const scaleFactor = Math.min(window.innerWidth / canvasWidth, window.innerHeight / canvasHeight);
    const offsetX = (window.innerWidth - canvasWidth * scaleFactor) / 2;
    const offsetY = (window.innerHeight - canvasHeight * scaleFactor) / 2;

    canvas.style.transformOrigin = 'center center';
    canvas.style.transform = `scale(${scaleFactor})`;
    canvas.style.left = `${offsetX}px`;
    canvas.style.top = `${offsetY}px`;

    gameContainer.style.width = `${canvasWidth}px`;
    gameContainer.style.height = `${canvasHeight}px`;
    gameContainer.style.left = `${offsetX}px`;
    gameContainer.style.top = `${offsetY}px`;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
