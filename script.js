const canvas = document.getElementById('game-canvas');
        const ctx = canvas.getContext('2d');

        // Level Definitions
        const LEVELS = {
            HTML: [
                "Tag Novice", "Structure Starter", "Element Explorer", "Link & Media Rookie",
                "Layout Architect", "Table Tactician", "Form Master", "Attribute Pro",
                "Semantic Sage", "HTML Hero"
            ],
            CSS: [
                "Style Rookie", "Selector Scout", "Color Crafter", "Box Model Novice",
                "Layout Warrior (Flexbox)", "Grid Guardian", "Animation Adept", "Responsive Ranger",
                "Design Prodigy", "CSS Champion"
            ],
            JS: [
                "Syntax Starter", "Variable Voyager", "Function Fighter", "DOM Explorer",
                "Event Enchanter", "Logic Knight", "Async Adventurer", "API Alchemist",
                "Debugging Ninja", "JavaScript Wizard"
            ]
        };

        const PROCRASTINATION = "PROCRASTINATION";

        // Game State
        let gameState = 'HOME';
        let frames = 0;
        let currentSubject = 'HTML';
        let coinsCollected = 0;
        let procrastinationProgress = 0;
        let gameSpeed = 3;
        let levelNotificationTimer = 0;
        let subjectCompleteTimer = 0;
        let currentLevelStartCoins = 0;

        // DOM Elements
        const homeScreen = document.getElementById('home-screen');
        const gameOverScreen = document.getElementById('game-over-screen');
        const victoryScreen = document.getElementById('victory-screen');
        const hud = document.getElementById('hud');
        const homeStartBtn = document.getElementById('home-start-btn');
        const homeBtn = document.getElementById('home-btn');
        const homeFinalBtn = document.getElementById('home-final-btn');
        const retryLevelBtn = document.getElementById('retry-level-btn');
        const restartBtn = document.getElementById('restart-btn');
        const playAgainBtn = document.getElementById('play-again-btn');
        const subjectDisplay = document.getElementById('subject-display');
        const levelDisplay = document.getElementById('level-display');
        const scoreDisplay = document.getElementById('score-display');
        const procrastinationTracker = document.getElementById('procrastination-tracker');
        const nextLetterDisplay = document.getElementById('next-letter');
        const levelNotification = document.getElementById('level-notification');
        const subjectComplete = document.getElementById('subject-complete');
        const gameOverProgress = document.getElementById('game-over-progress');

        // Resize handling
        function resize() {
            canvas.width = canvas.parentElement.clientWidth;
            canvas.height = canvas.parentElement.clientHeight;
        }
        window.addEventListener('resize', resize);
        resize();

        // Game Objects
        const player = {
            x: 50,
            y: 150,
            width: 40,
            height: 40,
            velocity: 0,
            gravity: 0.25,
            jumpStrength: -6,
            color: '#FFC107',

            draw: function () {
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x + this.width / 2, this.y + 10, 10, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillRect(this.x + 10, this.y + 20, 20, 20);
            },

            update: function () {
                this.velocity += this.gravity;
                this.y += this.velocity;

                if (this.y + this.height > canvas.height) {
                    this.y = canvas.height - this.height;
                    this.velocity = 0;
                    gameOver();
                }

                if (this.y < 0) {
                    this.y = 0;
                    this.velocity = 0;
                }
            },

            jump: function () {
                this.velocity = this.jumpStrength;
            }
        };

        const obstacles = {
            list: [],
            word: PROCRASTINATION,

            draw: function () {
                ctx.fillStyle = '#F44336';
                ctx.font = '30px "Press Start 2P"';

                for (let obs of this.list) {
                    ctx.fillText(obs.letter, obs.x, obs.y + 30);
                }
            },

            update: function () {
                if (frames % 120 === 0) {
                    // Spawn the letter based on current procrastination progress
                    const letter = PROCRASTINATION[procrastinationProgress];
                    const y = Math.random() * (canvas.height - 100) + 50;

                    this.list.push({
                        x: canvas.width,
                        y: y,
                        width: 40,
                        height: 40,
                        letter: letter,
                        hit: false
                    });
                }

                for (let i = 0; i < this.list.length; i++) {
                    let obs = this.list[i];
                    obs.x -= gameSpeed;

                    if (!obs.hit && rectIntersect(player.x, player.y, player.width, player.height, obs.x, obs.y, obs.width, obs.height)) {
                        obs.hit = true;
                        hitObstacle(obs.letter);
                    }

                    if (obs.x + obs.width < 0) {
                        this.list.shift();
                        i--;
                    }
                }
            },

            reset: function () {
                this.list = [];
            }
        };

        const coins = {
            list: [],

            draw: function () {
                for (let coin of this.list) {
                    ctx.fillStyle = '#FFD700';
                    ctx.beginPath();
                    ctx.arc(coin.x + coin.width / 2, coin.y + coin.height / 2, coin.width / 2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = '#DAA520';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
            },

            update: function () {
                if (frames % 150 === 0) {
                    const y = Math.random() * (canvas.height - 100) + 50;
                    this.list.push({
                        x: canvas.width + 50,
                        y: y,
                        width: 20,
                        height: 20,
                        collected: false
                    });
                }

                for (let i = 0; i < this.list.length; i++) {
                    let coin = this.list[i];
                    coin.x -= gameSpeed;

                    if (!coin.collected && rectIntersect(player.x, player.y, player.width, player.height, coin.x, coin.y, coin.width, coin.height)) {
                        coin.collected = true;
                        collectCoin();
                    }

                    if (coin.x + coin.width < 0 || coin.collected) {
                        this.list.splice(i, 1);
                        i--;
                    }
                }
            },

            reset: function () {
                this.list = [];
            }
        };

        // Utilities
        function rectIntersect(x1, y1, w1, h1, x2, y2, w2, h2) {
            return x2 < x1 + w1 && x2 + w2 > x1 && y2 < y1 + h1 && y2 + h2 > y1;
        }

        function hitObstacle(letter) {
            const expectedLetter = PROCRASTINATION[procrastinationProgress];
            if (letter === expectedLetter) {
                procrastinationProgress++;
                nextLetterDisplay.innerText = PROCRASTINATION[procrastinationProgress] || 'DONE!';

                if (procrastinationProgress >= PROCRASTINATION.length) {
                    gameOver();
                }
            }
        }

        function collectCoin() {
            coinsCollected++;
            const subjectProgress = coinsCollected - currentLevelStartCoins;
            scoreDisplay.innerText = subjectProgress;

            // Update the milestone display
            updateLevelDisplay();
            showLevelNotification();

            // Check if subject is complete (10 coins)
            if (subjectProgress >= 10) {
                subjectCompleted();
            }
        }

        function showLevelNotification() {
            const subjectProgress = coinsCollected - currentLevelStartCoins;
            const milestoneIndex = Math.min(subjectProgress - 1, 9); // 0-9 for the 10 milestones
            if (milestoneIndex >= 0 && milestoneIndex < 10) {
                const milestoneName = LEVELS[currentSubject][milestoneIndex];
                levelNotification.innerText = `${currentSubject} - Coin ${subjectProgress}/10: ${milestoneName}`;
                levelNotification.classList.remove('hidden');
                levelNotificationTimer = 120;
            }
        }



        function subjectCompleted() {
            subjectComplete.innerText = `🎉 Congrats on Clearing ${currentSubject}! 🎉`;
            subjectComplete.classList.remove('hidden');
            subjectCompleteTimer = 180;

            if (currentSubject === 'HTML') {
                currentSubject = 'CSS';
                currentLevelStartCoins = coinsCollected;
                gameSpeed = 4;
            } else if (currentSubject === 'CSS') {
                currentSubject = 'JS';
                currentLevelStartCoins = coinsCollected;
                gameSpeed = 5;
            } else {
                victory();
            }
        }

        function updateLevelDisplay() {
            subjectDisplay.innerText = currentSubject;
            const subjectProgress = coinsCollected - currentLevelStartCoins;
            const milestoneIndex = Math.min(subjectProgress - 1, 9);
            if (milestoneIndex >= 0 && milestoneIndex < 10) {
                const milestoneName = LEVELS[currentSubject][milestoneIndex];
                levelDisplay.innerText = `${milestoneName}`;
            } else {
                levelDisplay.innerText = `Level: ${currentSubject}`;
            }
        }

        function startGame() {
            player.y = 150;
            player.velocity = 0;
            obstacles.reset();
            coins.reset();

            homeScreen.classList.add('hidden');
            homeScreen.classList.remove('active');
            gameOverScreen.classList.add('hidden');
            victoryScreen.classList.add('hidden');
            hud.classList.remove('hidden');
            procrastinationTracker.classList.remove('hidden');

            updateLevelDisplay();
            scoreDisplay.innerText = '0';
            nextLetterDisplay.innerText = 'P';

            gameState = 'PLAYING';
            loop();
        }

        function retryLevel() {
            coinsCollected = currentLevelStartCoins;
            procrastinationProgress = 0;
            startGame();
        }

        function resetGame() {
            currentSubject = 'HTML';
            coinsCollected = 0;
            currentLevelStartCoins = 0;
            procrastinationProgress = 0;
            gameSpeed = 3;
            frames = 0;
            startGame();
        }

        function goHome() {
            gameState = 'HOME';
            hud.classList.add('hidden');
            procrastinationTracker.classList.add('hidden');
            subjectComplete.classList.add('hidden');
            levelNotification.classList.add('hidden');
            gameOverScreen.classList.add('hidden');
            victoryScreen.classList.add('hidden');
            homeScreen.classList.remove('hidden');
            homeScreen.classList.add('active');

            ctx.fillStyle = '#87CEEB';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        function gameOver() {
            gameState = 'GAMEOVER';
            hud.classList.add('hidden');
            procrastinationTracker.classList.add('hidden');
            subjectComplete.classList.add('hidden');
            levelNotification.classList.add('hidden');
            gameOverScreen.classList.remove('hidden');
            gameOverScreen.classList.add('active');

            const subjectProgress = coinsCollected - currentLevelStartCoins;
            const milestoneIndex = Math.min(Math.max(subjectProgress - 1, 0), 9);
            const milestoneName = LEVELS[currentSubject][milestoneIndex];
            gameOverProgress.innerHTML = `<strong>Procrastination WebDev:</strong><br>${currentSubject} - ${milestoneName} (${subjectProgress}/10 coins)`;
        }

        function victory() {
            gameState = 'VICTORY';
            hud.classList.add('hidden');
            procrastinationTracker.classList.add('hidden');
            subjectComplete.classList.add('hidden');
            levelNotification.classList.add('hidden');
            victoryScreen.classList.remove('hidden');
            victoryScreen.classList.add('active');
        }

        // Input Handling
        window.addEventListener('keydown', function (e) {
            if (e.code === 'Space' && gameState === 'PLAYING') {
                e.preventDefault();
                player.jump();
            }
        });

        canvas.addEventListener('mousedown', function () {
            if (gameState === 'PLAYING') {
                player.jump();
            }
        });

        canvas.addEventListener('touchstart', function (e) {
            e.preventDefault();
            if (gameState === 'PLAYING') {
                player.jump();
            }
        });

        // Button Events
        homeStartBtn.addEventListener('click', resetGame);
        homeBtn.addEventListener('click', goHome);
        homeFinalBtn.addEventListener('click', goHome);
        retryLevelBtn.addEventListener('click', retryLevel);
        restartBtn.addEventListener('click', resetGame);
        playAgainBtn.addEventListener('click', resetGame);

        // Game Loop
        function loop() {
            if (gameState !== 'PLAYING') return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            player.update();
            player.draw();

            obstacles.update();
            obstacles.draw();

            coins.update();
            coins.draw();

            // Handle timers
            if (levelNotificationTimer > 0) {
                levelNotificationTimer--;
                if (levelNotificationTimer === 0) {
                    levelNotification.classList.add('hidden');
                }
            }

            if (subjectCompleteTimer > 0) {
                subjectCompleteTimer--;
                if (subjectCompleteTimer === 0) {
                    subjectComplete.classList.add('hidden');
                    updateLevelDisplay();
                    scoreDisplay.innerText = '0';
                }
            }

            frames++;
            requestAnimationFrame(loop);
        }

        // Initial Draw
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
