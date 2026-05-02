/**
 * 贪吃蛇游戏核心逻辑
 * 使用HTML5 Canvas进行渲染
 * 支持三种难度级别：初级、中级、高级
 */

class SnakeGame {
    constructor() {
        // Canvas相关
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 游戏状态
        this.gameState = 'idle'; // idle, playing, paused, gameover
        this.score = 0;
        this.highScore = this.getHighScore();
        
        // 难度设置
        this.difficulty = 'easy';
        this.difficultySpeeds = {
            easy: 150,
            medium: 100,
            hard: 60
        };
        
        // 游戏配置
        this.gridSize = 20;
        this.cols = 25;
        this.rows = 20;
        
        // 蛇相关
        this.snake = [];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        
        // 食物
        this.food = { x: 0, y: 0 };
        this.foodColor = '#e74c3c';
        
        // 动画相关
        this.animationId = null;
        this.lastTime = 0;
        
        // DOM元素
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('highScore');
        this.gameOverlay = document.getElementById('gameOverlay');
        this.overlayText = document.getElementById('overlayText');
        
        // 按钮元素
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resumeBtn = document.getElementById('resumeBtn');
        this.restartBtn = document.getElementById('restartBtn');
        
        // 初始化
        this.init();
    }
    
    /**
     * 初始化游戏
     */
    init() {
        this.resizeCanvas();
        this.updateScoreDisplay();
        this.setupEventListeners();
        this.showOverlay('准备开始');
    }
    
    /**
     * 调整画布大小
     */
    resizeCanvas() {
        const maxWidth = Math.min(window.innerWidth - 40, 500);
        const cellSize = Math.floor(maxWidth / this.cols);
        
        this.canvas.width = this.cols * cellSize;
        this.canvas.height = this.rows * cellSize;
        this.gridSize = cellSize;
    }
    
    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeydown(e));
        
        // 按钮事件
        this.startBtn.addEventListener('click', () => this.startGame());
        this.pauseBtn.addEventListener('click', () => this.pauseGame());
        this.resumeBtn.addEventListener('click', () => this.resumeGame());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        
        // 难度选择
        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setDifficulty(e.target.dataset.level));
        });
        
        // 窗口大小变化
        window.addEventListener('resize', () => this.resizeCanvas());
    }
    
    /**
     * 处理键盘事件
     */
    handleKeydown(e) {
        const keyMap = {
            'ArrowUp': { x: 0, y: -1 },
            'ArrowDown': { x: 0, y: 1 },
            'ArrowLeft': { x: -1, y: 0 },
            'ArrowRight': { x: 1, y: 0 },
            'w': { x: 0, y: -1 },
            's': { x: 0, y: 1 },
            'a': { x: -1, y: 0 },
            'd': { x: 1, y: 0 }
        };
        
        const newDirection = keyMap[e.key];
        
        if (newDirection) {
            e.preventDefault();
            // 防止反向移动
            if (this.gameState === 'playing') {
                if (newDirection.x !== -this.direction.x || newDirection.y !== -this.direction.y) {
                    this.nextDirection = newDirection;
                }
            }
        }
        
        // 空格键暂停/继续
        if (e.key === ' ') {
            e.preventDefault();
            if (this.gameState === 'playing') {
                this.pauseGame();
            } else if (this.gameState === 'paused') {
                this.resumeGame();
            }
        }
    }
    
    /**
     * 设置难度
     */
    setDifficulty(level) {
        if (this.gameState === 'playing') {
            return;
        }
        
        this.difficulty = level;
        
        // 更新UI
        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-level="${level}"]`).classList.add('active');
    }
    
    /**
     * 开始游戏
     */
    startGame() {
        // 初始化蛇
        this.snake = [
            { x: Math.floor(this.cols / 2), y: Math.floor(this.rows / 2) },
            { x: Math.floor(this.cols / 2) - 1, y: Math.floor(this.rows / 2) },
            { x: Math.floor(this.cols / 2) - 2, y: Math.floor(this.rows / 2) }
        ];
        
        // 初始化方向
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        
        // 生成食物
        this.spawnFood();
        
        // 重置分数
        this.score = 0;
        this.updateScoreDisplay();
        
        // 更新状态
        this.gameState = 'playing';
        this.hideOverlay();
        this.updateButtons();
        
        // 开始游戏循环
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    /**
     * 暂停游戏
     */
    pauseGame() {
        if (this.gameState !== 'playing') return;
        
        this.gameState = 'paused';
        this.showOverlay('游戏暂停');
        this.updateButtons();
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
    
    /**
     * 继续游戏
     */
    resumeGame() {
        if (this.gameState !== 'paused') return;
        
        this.gameState = 'playing';
        this.hideOverlay();
        this.updateButtons();
        
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    /**
     * 重新开始游戏
     */
    restartGame() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        this.startGame();
    }
    
    /**
     * 游戏结束
     */
    gameOver() {
        this.gameState = 'gameover';
        
        // 更新最高分
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore(this.highScore);
            this.updateScoreDisplay();
            this.showOverlay(`游戏结束！\n新纪录: ${this.score} 分`);
        } else {
            this.showOverlay(`游戏结束！\n得分: ${this.score} 分`);
        }
        
        this.updateButtons();
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
    
    /**
     * 游戏主循环
     */
    gameLoop(currentTime = performance.now()) {
        if (this.gameState !== 'playing') return;
        
        const deltaTime = currentTime - this.lastTime;
        
        if (deltaTime >= this.difficultySpeeds[this.difficulty]) {
            this.update();
            this.render();
            this.lastTime = currentTime;
        }
        
        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    /**
     * 更新游戏状态
     */
    update() {
        // 更新方向
        this.direction = this.nextDirection;
        
        // 计算新头部位置
        const head = { x: this.snake[0].x, y: this.snake[0].y };
        head.x += this.direction.x;
        head.y += this.direction.y;
        
        // 边界碰撞检测
        if (head.x < 0 || head.x >= this.cols || head.y < 0 || head.y >= this.rows) {
            this.gameOver();
            return;
        }
        
        // 自身碰撞检测
        if (this.checkSelfCollision(head)) {
            this.gameOver();
            return;
        }
        
        // 添加新头部
        this.snake.unshift(head);
        
        // 检测食物碰撞
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.updateScoreDisplay();
            this.spawnFood();
        } else {
            // 移除尾部
            this.snake.pop();
        }
    }
    
    /**
     * 检查自身碰撞
     */
    checkSelfCollision(head) {
        return this.snake.some(segment => segment.x === head.x && segment.y === head.y);
    }
    
    /**
     * 生成食物
     */
    spawnFood() {
        let newFood;
        
        do {
            newFood = {
                x: Math.floor(Math.random() * this.cols),
                y: Math.floor(Math.random() * this.rows)
            };
        } while (this.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
        
        this.food = newFood;
    }
    
    /**
     * 渲染游戏画面
     */
    render() {
        // 清空画布
        this.ctx.fillStyle = '#16213e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格
        this.drawGrid();
        
        // 绘制食物
        this.drawFood();
        
        // 绘制蛇
        this.drawSnake();
    }
    
    /**
     * 绘制网格
     */
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x <= this.cols; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * this.gridSize, 0);
            this.ctx.lineTo(x * this.gridSize, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y <= this.rows; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * this.gridSize);
            this.ctx.lineTo(this.canvas.width, y * this.gridSize);
            this.ctx.stroke();
        }
    }
    
    /**
     * 绘制食物
     */
    drawFood() {
        const x = this.food.x * this.gridSize;
        const y = this.food.y * this.gridSize;
        
        // 绘制发光效果
        const gradient = this.ctx.createRadialGradient(
            x + this.gridSize / 2,
            y + this.gridSize / 2,
            0,
            x + this.gridSize / 2,
            y + this.gridSize / 2,
            this.gridSize
        );
        gradient.addColorStop(0, '#ff6b6b');
        gradient.addColorStop(0.5, '#e74c3c');
        gradient.addColorStop(1, '#c0392b');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(
            x + this.gridSize / 2,
            y + this.gridSize / 2,
            this.gridSize / 2 - 2,
            0,
            Math.PI * 2
        );
        this.ctx.fill();
        
        // 添加闪烁效果
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.beginPath();
        this.ctx.arc(
            x + this.gridSize / 3,
            y + this.gridSize / 3,
            this.gridSize / 6,
            0,
            Math.PI * 2
        );
        this.ctx.fill();
    }
    
    /**
     * 绘制蛇
     */
    drawSnake() {
        this.snake.forEach((segment, index) => {
            const x = segment.x * this.gridSize;
            const y = segment.y * this.gridSize;
            
            // 根据位置计算颜色
            const ratio = index / this.snake.length;
            const hue = 120 - ratio * 30; // 从绿色渐变到黄色
            const alpha = 1 - ratio * 0.3;
            
            // 绘制身体段
            this.ctx.fillStyle = `hsla(${hue}, 70%, 50%, ${alpha})`;
            this.ctx.beginPath();
            
            // 圆角矩形
            const radius = this.gridSize / 4;
            this.ctx.roundRect(x + 2, y + 2, this.gridSize - 4, this.gridSize - 4, radius);
            this.ctx.fill();
            
            // 头部特殊处理
            if (index === 0) {
                this.drawSnakeHead(x, y);
            }
        });
    }
    
    /**
     * 绘制蛇头
     */
    drawSnakeHead(x, y) {
        // 眼睛位置
        const eyeSize = this.gridSize / 6;
        let eye1X, eye1Y, eye2X, eye2Y;
        
        switch (true) {
            case this.direction.x === 1: // 向右
                eye1X = x + this.gridSize * 0.35;
                eye1Y = y + this.gridSize * 0.3;
                eye2X = x + this.gridSize * 0.35;
                eye2Y = y + this.gridSize * 0.6;
                break;
            case this.direction.x === -1: // 向左
                eye1X = x + this.gridSize * 0.65;
                eye1Y = y + this.gridSize * 0.3;
                eye2X = x + this.gridSize * 0.65;
                eye2Y = y + this.gridSize * 0.6;
                break;
            case this.direction.y === 1: // 向下
                eye1X = x + this.gridSize * 0.3;
                eye1Y = y + this.gridSize * 0.65;
                eye2X = x + this.gridSize * 0.6;
                eye2Y = y + this.gridSize * 0.65;
                break;
            default: // 向上
                eye1X = x + this.gridSize * 0.3;
                eye1Y = y + this.gridSize * 0.35;
                eye2X = x + this.gridSize * 0.6;
                eye2Y = y + this.gridSize * 0.35;
        }
        
        // 绘制眼睛
        this.ctx.fillStyle = '#fff';
        this.ctx.beginPath();
        this.ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
        this.ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 瞳孔
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(eye1X + this.direction.x * 2, eye1Y + this.direction.y * 2, eyeSize / 2, 0, Math.PI * 2);
        this.ctx.arc(eye2X + this.direction.x * 2, eye2Y + this.direction.y * 2, eyeSize / 2, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    /**
     * 更新分数显示
     */
    updateScoreDisplay() {
        this.scoreElement.textContent = this.score;
        this.highScoreElement.textContent = this.highScore;
    }
    
    /**
     * 更新按钮状态
     */
    updateButtons() {
        this.startBtn.disabled = this.gameState === 'playing';
        this.pauseBtn.disabled = this.gameState !== 'playing';
        this.resumeBtn.disabled = this.gameState !== 'paused';
    }
    
    /**
     * 显示遮罩层
     */
    showOverlay(text) {
        this.overlayText.innerHTML = text.replace(/\n/g, '<br>');
        this.gameOverlay.style.display = 'flex';
    }
    
    /**
     * 隐藏遮罩层
     */
    hideOverlay() {
        this.gameOverlay.style.display = 'none';
    }
    
    /**
     * 获取最高分
     */
    getHighScore() {
        const saved = localStorage.getItem('snakeHighScore');
        return saved ? parseInt(saved, 10) : 0;
    }
    
    /**
     * 保存最高分
     */
    saveHighScore(score) {
        localStorage.setItem('snakeHighScore', score.toString());
    }
}

// 页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});