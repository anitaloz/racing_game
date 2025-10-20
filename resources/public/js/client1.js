class RacingClient {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.ws = null;
        this.playerId = null;
        this.gameState = { players: {} };

        console.log('🚗 RacingClient initializing...');

        // Глобальные переменные для отладки
        window.gameClient = this;
        window.debugInfo = () => {
            return {
                playerId: this.playerId,
                wsReadyState: this.ws ? this.ws.readyState : 'no ws',
                gameState: this.gameState
            };
        };

        this.connect();
        this.setupControls();
        this.gameLoop();
    }

    connect() {
        const wsUrl = 'ws://localhost:8080/ws';
        console.log('🔗 Connecting to:', wsUrl);

        this.ws = new WebSocket(wsUrl);

        this.ws.onmessage = (event) => {
            console.log('📨 RAW WebSocket message received:');
            console.log('📦 Event data:', event);
            console.log('📦 Data type:', typeof event.data);
            console.log('📦 Data content:', event.data);

            try {
                const data = JSON.parse(event.data);
                console.log('✅ Successfully parsed JSON:', data);
                this.handleMessage(data);
            } catch (e) {
                console.error('❌ ERROR parsing JSON:', e);
                console.error('📦 Raw data that failed:', event.data);
            }
        };

        this.ws.onopen = () => {
            console.log('✅ WebSocket connected, readyState:', this.ws.readyState);
            document.getElementById('status').textContent = 'Connected - Sending join...';

            // Ждем немного перед отправкой join
            setTimeout(() => {
                console.log('📤 Sending join command...');
                this.send({ type: 'join', name: 'Player' });
            }, 100);
        };

        this.ws.onclose = (event) => {
            console.log('❌ WebSocket disconnected:', event);
            document.getElementById('status').textContent = 'Disconnected';
        };

        this.ws.onerror = (error) => {
            console.error('💥 WebSocket error:', error);
            document.getElementById('status').textContent = 'Connection Error';
        };
    }

    handleMessage(data) {
        console.log('🎯 Handling message, type:', data.type);
        console.log('📦 Full message data:', data);

        switch(data.type) {
            case 'welcome':
                console.log('🎉 WELCOME MESSAGE RECEIVED!');
                this.playerId = data.playerId;
                console.log('🎮 Player ID set to:', this.playerId);
                console.log('📦 Welcome message content:', data);
                document.getElementById('status').textContent = 'Playing - ID: ' + this.playerId.substring(0, 8);
                break;

            case 'game-state':
                console.log('🔄 Game state update received');
                this.gameState = data.state;
                console.log('📊 Players in state:', Object.keys(this.gameState.players || {}));

                if (this.playerId && this.gameState.players[this.playerId]) {
                    const player = this.gameState.players[this.playerId];
                    console.log('🎯 My player data:', {
                        speed: player.speed,
                        tires: player.tires,
                        x: player.x,
                        y: player.y
                    });
                }

                this.updateUI();
                break;

            default:
                console.log('❓ Unknown message type:', data.type);
        }
    }

    send(command) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            console.log('📤 Sending command:', command);
            this.ws.send(JSON.stringify(command));
            return true;
        } else {
            console.warn('⚠️ WebSocket not ready, command not sent:', command);
            console.log('WebSocket state:', this.ws ? this.ws.readyState : 'no ws');
            return false;
        }
    }
//(require '[racing-game.core :as game])
//     (game/-main)
    setupControls() {
        console.log('🎛️ Setting up controls...');

        // Кнопки
        const setupButton = (id, type) => {
            document.getElementById(id).onclick = () => {
                console.log(`🖱️ Button ${id} clicked, sending:`, type);
                this.send({ type: type });
            };
        };

        setupButton('accelerate', 'accelerate');
        setupButton('brake', 'brake');
        setupButton('left', 'steer-left');
        setupButton('right', 'steer-right');
        setupButton('reset', 'reset');

        // Клавиатура
        document.addEventListener('keydown', (e) => {
            let command = null;

            switch(e.key) {
                case 'ArrowUp':
                    command = 'accelerate';
                    break;
                case 'ArrowDown':
                    command = 'brake';
                    break;
                case 'ArrowLeft':
                    command = 'steer-left';
                    break;
                case 'ArrowRight':
                    command = 'steer-right';
                    break;
                case 'r': case 'R':
                    command = 'reset';
                    break;
            }

            if (command) {
                console.log(`⌨️ Key ${e.key} pressed, sending:`, command);
                if (this.send({ type: command })) {
                    e.preventDefault();
                }
            }
        });

        console.log('✅ Controls setup complete');
    }

    updateUI() {
        console.log('🔄 Updating UI...');
        console.log('🔍 Current playerId:', this.playerId);

        if (!this.playerId) {
            console.log('❌ playerId is undefined! Cannot update UI');

            // Попробуем восстановить из storage
            this.playerId = localStorage.getItem('racingPlayerId');
            if (this.playerId) {
                console.log('✅ Recovered playerId from storage:', this.playerId);
            } else {
                console.log('❌ No playerId in storage either');
                return;
            }
        }

        const player = this.gameState.players[this.playerId];
        console.log('🔍 Player object:', player);

        if (!player) {
            console.log('❌ Player not found in game state');
            console.log('🔍 Available players:', Object.keys(this.gameState.players || {}));
            return;
        }

        // Speed
        const speedElement = document.getElementById('speed');
        const speedValue = Math.round(player.speed || 0);
        console.log('📈 Setting speed:', speedValue);
        if (speedElement) {
            speedElement.textContent = speedValue.toString();
            console.log('✅ Speed updated');
        }

        // Tires
        const tiresElement = document.getElementById('tires');
        const tiresValue = Math.round(player.tires || 100);
        console.log('⛽ Setting tires:', tiresValue);
        if (tiresElement) {
            tiresElement.textContent = tiresValue.toString();
            console.log('✅ Tires updated');
        }

        // Lap
        const lapElement = document.getElementById('lap');
        const lapValue = player.lap || 0;
        console.log('🏁 Setting lap:', lapValue);
        if (lapElement) {
            lapElement.textContent = lapValue.toString();
            console.log('✅ Lap updated');
        }

        console.log('✅ UI update complete');
    }

    render() {
        // Очистка canvas
        this.ctx.fillStyle = '#27ae60';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Рендерим трек
        this.ctx.strokeStyle = '#34495e';
        this.ctx.lineWidth = 50;
        this.ctx.strokeRect(25, 25, this.canvas.width - 50, this.canvas.height - 50);
// Рендерим овальный трек
        this.ctx.strokeStyle = '#34495e';
        this.ctx.lineWidth = 50;

        this.ctx.beginPath();
        this.ctx.ellipse(
            this.canvas.width / 2,     // центр X
            this.canvas.height / 2,    // центр Y
            this.canvas.width / 2 - 100,  // радиус X
            this.canvas.height / 2 - 100, // радиус Y
            0,                        // вращение
            0,                        // начальный угол
            Math.PI * 2               // конечный угол
        );
        this.ctx.stroke();


// Сложный гоночный трек
//             // Рендерим сложный трек
//             this.ctx.strokeStyle = '#34495e';
//             this.ctx.lineWidth = 40;
//             this.ctx.lineJoin = 'round';
//             this.ctx.lineCap = 'round';
//
//             const padding = 60;
//             const width = this.canvas.width - padding * 2;
//             const height = this.canvas.height - padding * 2;
//
//             this.ctx.beginPath();
//
//             // Стартовая прямая (низ)
//             this.ctx.moveTo(padding + width * 0.3, padding + height);
//
//             // Правый длинный поворот
//             this.ctx.bezierCurveTo(
//                 padding + width * 0.4, padding + height * 0.8,
//                 padding + width * 0.7, padding + height * 0.7,
//                 padding + width, padding + height * 0.6
//             );
//
//             // Верхняя прямая
//             this.ctx.lineTo(padding + width, padding + height * 0.4);
//
//             // Левый верхний поворот
//             this.ctx.bezierCurveTo(
//                 padding + width * 0.8, padding + height * 0.3,
//                 padding + width * 0.6, padding + height * 0.2,
//                 padding + width * 0.4, padding + height * 0.3
//             );
//
//             // С-образный поворот
//             this.ctx.bezierCurveTo(
//                 padding + width * 0.2, padding + height * 0.4,
//                 padding + width * 0.1, padding + height * 0.6,
//                 padding + width * 0.2, padding + height * 0.8
//             );
//
//             // Завершение круга
//             this.ctx.lineTo(padding + width * 0.3, padding + height);
//
//             this.ctx.stroke();
//
//             // Разметка стартовой линии
//             this.ctx.strokeStyle = '#ffffff';
//             this.ctx.lineWidth = 4;
//             this.ctx.setLineDash([10, 10]);
//             this.ctx.beginPath();
//             this.ctx.moveTo(padding + width * 0.3, padding + height - 20);
//             this.ctx.lineTo(padding + width * 0.4, padding + height - 20);
//             this.ctx.stroke();
//             this.ctx.setLineDash([]);



            // Рендерим игроков
        const players = this.gameState.players || {};
        Object.values(players).forEach(player => {
            this.renderPlayer(player);
        });
    }

    renderPlayer(player) {
        if (!player || player.x === undefined || player.y === undefined) return;

        this.ctx.save();
        this.ctx.translate(player.x, player.y);
        this.ctx.rotate((player.angle || 0) * Math.PI / 180);

        // Машинка
        this.ctx.fillStyle = player.color || '#e74c3c';
        this.ctx.fillRect(-15, -8, 30, 16);

        // Колёса
        this.ctx.fillStyle = '#2c3e50';
        this.ctx.fillRect(-12, -10, 6, 6);
        this.ctx.fillRect(6, -10, 6, 6);
        this.ctx.fillRect(-12, 4, 6, 6);
        this.ctx.fillRect(6, 4, 6, 6);

        this.ctx.restore();

        // Имя игрока
        this.ctx.fillStyle = 'white';
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(player.name || `Player+${player.playerId}`, player.x, player.y - 20);
    }

    gameLoop() {
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Запуск клиента когда страница загружена
window.addEventListener('load', () => {
    console.log('🏁 Page loaded, starting game...');
    new RacingClient();
});