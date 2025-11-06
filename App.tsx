import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameState, Ant, Splat, Bullet } from './types';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  LIVES_START, 
  ANT_SPAWN_INTERVAL, 
  ANT_SPEED_MIN, 
  ANT_SPEED_MAX, 
  ANT_WIDTH, 
  ANT_HEIGHT, 
  SCORE_PER_ANT, 
  SPLAT_DURATION, 
  SPLAT_RADIUS,
  GUN_RADIUS,
  BULLET_RADIUS,
  BULLET_SPEED
} from './constants';

const App: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<GameState>(GameState.Start);
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(LIVES_START);

    const ants = useRef<Ant[]>([]);
    const splats = useRef<Splat[]>([]);
    const bullets = useRef<Bullet[]>([]);
    const mousePosition = useRef<{ x: number; y: number }>({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2});
    const lastSpawnTime = useRef<number>(0);
    const animationFrameId = useRef<number>(0);
    const gameTime = useRef<number>(0);

    const resetGame = useCallback(() => {
        setScore(0);
        setLives(LIVES_START);
        ants.current = [];
        splats.current = [];
        bullets.current = [];
        lastSpawnTime.current = 0;
        gameTime.current = 0;
        setGameState(GameState.Playing);
    }, []);
    
    const handleMouseMove = useCallback((event: MouseEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        mousePosition.current = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        };
    }, []);

    const handleCanvasClick = useCallback((event: MouseEvent) => {
        if (gameState === GameState.Start || gameState === GameState.GameOver) {
            resetGame();
            return;
        }

        if (gameState === GameState.Playing) {
            const gunX = CANVAS_WIDTH / 2;
            const gunY = CANVAS_HEIGHT / 2;
            
            const angle = Math.atan2(mousePosition.current.y - gunY, mousePosition.current.x - gunX);

            bullets.current.push({
                id: Date.now() + Math.random(),
                x: gunX,
                y: gunY,
                angle,
                speed: BULLET_SPEED,
                radius: BULLET_RADIUS,
            });
        }
    }, [gameState, resetGame]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const spawnAnt = () => {
            const edge = Math.floor(Math.random() * 4);
            let x, y;
            if (edge === 0) { // Top
                x = Math.random() * CANVAS_WIDTH;
                y = -ANT_HEIGHT;
            } else if (edge === 1) { // Right
                x = CANVAS_WIDTH + ANT_WIDTH;
                y = Math.random() * CANVAS_HEIGHT;
            } else if (edge === 2) { // Bottom
                x = Math.random() * CANVAS_WIDTH;
                y = CANVAS_HEIGHT + ANT_HEIGHT;
            } else { // Left
                x = -ANT_WIDTH;
                y = Math.random() * CANVAS_HEIGHT;
            }

            const centerX = CANVAS_WIDTH / 2;
            const centerY = CANVAS_HEIGHT / 2;
            const angle = Math.atan2(centerY - y, centerX - x);
            const speed = ANT_SPEED_MIN + Math.random() * (ANT_SPEED_MAX - ANT_SPEED_MIN);

            ants.current.push({
                id: Date.now() + Math.random(),
                x,
                y,
                width: ANT_WIDTH,
                height: ANT_HEIGHT,
                speed,
                angle,
                radius: Math.max(ANT_WIDTH, ANT_HEIGHT) / 2,
            });
        };

        const drawBackground = (ctx: CanvasRenderingContext2D) => {
            const lightGreen = "#a3d9a5";
            const darkGreen = "#76c893";
            const tileSize = 50;
            for (let i = 0; i < CANVAS_WIDTH / tileSize; i++) {
                for (let j = 0; j < CANVAS_HEIGHT / tileSize; j++) {
                    ctx.fillStyle = (i + j) % 2 === 0 ? lightGreen : darkGreen;
                    ctx.fillRect(i * tileSize, j * tileSize, tileSize, tileSize);
                }
            }
        };
        
        const drawGun = (ctx: CanvasRenderingContext2D) => {
            const centerX = CANVAS_WIDTH / 2;
            const centerY = CANVAS_HEIGHT / 2;
            
            // Base of the gun (the "picnic basket")
            ctx.fillStyle = "#d2b48c"; // Tan
            ctx.strokeStyle = "#8b4513"; // SaddleBrown
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(centerX, centerY, GUN_RADIUS, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Turret barrel
            const angleToMouse = Math.atan2(mousePosition.current.y - centerY, mousePosition.current.x - centerX);
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.rotate(angleToMouse);
            ctx.fillStyle = "#4a4a4a"; // Dark gray
            ctx.strokeStyle = "#2f2f2f"; // Darker gray
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.rect(0, -6, GUN_RADIUS + 10, 12);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        };
        
        const drawBullet = (ctx: CanvasRenderingContext2D, bullet: Bullet) => {
            ctx.fillStyle = "#fefcbf"; // Light yellow
            ctx.strokeStyle = "#f9d71c"; // Goldenrod
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        };

        const drawAnt = (ctx: CanvasRenderingContext2D, ant: Ant) => {
            ctx.save();
            ctx.translate(ant.x, ant.y);
            ctx.rotate(ant.angle);

            const bodyColor = '#3a2d27'; // Dark brown
            const legColor = '#1e1e1e'; // Almost black

            const headRadius = ant.width * 0.2;
            const thoraxRadius = ant.width * 0.22;
            const abdomenRadiusX = ant.width * 0.35;
            const abdomenRadiusY = ant.width * 0.25;

            const headX = ant.width * 0.3;
            const thoraxX = 0;
            const abdomenX = -ant.width * 0.3;

            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.ellipse(abdomenX, 0, abdomenRadiusX, abdomenRadiusY, 0, 0, 2 * Math.PI);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(thoraxX, 0, thoraxRadius, 0, 2 * Math.PI);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(headX, 0, headRadius, 0, 2 * Math.PI);
            ctx.fill();

            ctx.strokeStyle = legColor;
            ctx.lineWidth = 2;
            const legLength = ant.width * 0.7;
            const legAngles = [Math.PI / 4, Math.PI / 2, Math.PI * 0.75];

            for (let angle of legAngles) {
                ctx.beginPath();
                ctx.moveTo(thoraxX, 0);
                ctx.lineTo(thoraxX + legLength * Math.cos(angle), -legLength * Math.sin(angle));
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(thoraxX, 0);
                ctx.lineTo(thoraxX + legLength * Math.cos(-angle), -legLength * Math.sin(-angle));
                ctx.stroke();
            }
            
            const antennaeLength = headRadius * 1.5;
            const antennaeAngle = Math.PI / 4;
            ctx.beginPath();
            ctx.moveTo(headX, 0);
            ctx.lineTo(headX + antennaeLength * Math.cos(antennaeAngle), -antennaeLength * Math.sin(antennaeAngle));
            ctx.moveTo(headX, 0);
            ctx.lineTo(headX + antennaeLength * Math.cos(-antennaeAngle), -antennaeLength * Math.sin(-antennaeAngle));
            ctx.stroke();

            ctx.restore();
        };

        const drawSplat = (ctx: CanvasRenderingContext2D, splat: Splat) => {
            ctx.fillStyle = "rgba(200, 0, 0, 0.7)";
            ctx.beginPath();
            splat.shape.forEach((point, i) => {
                const x = splat.x + Math.cos(point.angle) * point.radius;
                const y = splat.y + Math.sin(point.angle) * point.radius;
                if(i === 0) ctx.moveTo(x,y);
                else ctx.lineTo(x,y);
            });
            ctx.closePath();
            ctx.fill();
        };

        const drawHUD = (ctx: CanvasRenderingContext2D) => {
            ctx.font = "bold 24px 'Courier New', monospace";
            ctx.fillStyle = "white";
            ctx.strokeStyle = "black";
            ctx.lineWidth = 4;
            
            const scoreText = `Score: ${score}`;
            ctx.strokeText(scoreText, 20, 40);
            ctx.fillText(scoreText, 20, 40);

            for (let i = 0; i < lives; i++) {
                drawHeart(ctx, CANVAS_WIDTH - 40 - i * 45, 35, 30, 30);
            }
        };

        const drawHeart = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) => {
             ctx.save();
             ctx.beginPath();
             const topCurveHeight = height * 0.3;
             ctx.moveTo(x, y + topCurveHeight);
             ctx.bezierCurveTo(x, y, x - width / 2, y, x - width / 2, y + topCurveHeight);
             ctx.bezierCurveTo(x - width / 2, y + (height + topCurveHeight) / 2, x, y + (height + topCurveHeight) / 2, x, y + height);
             ctx.bezierCurveTo(x, y + (height + topCurveHeight) / 2, x + width / 2, y + (height + topCurveHeight) / 2, x + width / 2, y + topCurveHeight);
             ctx.bezierCurveTo(x + width / 2, y, x, y, x, y + topCurveHeight);
             ctx.closePath();
             ctx.fillStyle = '#ff4b4b';
             ctx.strokeStyle = '#c21807';
             ctx.lineWidth = 2;
             ctx.fill();
             ctx.stroke();
             ctx.restore();
        };
        
        const drawTextScreen = (ctx: CanvasRenderingContext2D, title: string, subtitle: string, finalScore?: number) => {
             ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
             ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

             ctx.font = "bold 60px 'Courier New', monospace";
             ctx.fillStyle = "white";
             ctx.textAlign = "center";
             ctx.fillText(title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 60);

             if (finalScore !== undefined) {
                 ctx.font = "30px 'Courier New', monospace";
                 ctx.fillText(`Final Score: ${finalScore}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
             }

             ctx.font = "24px 'Courier New', monospace";
             ctx.fillText(subtitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 60);
        }

        const gameLoop = (timestamp: number) => {
            gameTime.current = timestamp;
            ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            drawBackground(ctx);
            drawGun(ctx);

            if (gameState === GameState.Playing) {
                // Spawn new ants
                if (timestamp - lastSpawnTime.current > ANT_SPAWN_INTERVAL) {
                    spawnAnt();
                    lastSpawnTime.current = timestamp;
                }
                
                // Update and draw splats
                for (let i = splats.current.length - 1; i >= 0; i--) {
                    const splat = splats.current[i];
                    if (Date.now() - splat.creationTime > SPLAT_DURATION) {
                        splats.current.splice(i, 1);
                    } else {
                        drawSplat(ctx, splat);
                    }
                }

                // Update and draw ants
                for (let i = ants.current.length - 1; i >= 0; i--) {
                    const ant = ants.current[i];
                    ant.x += Math.cos(ant.angle) * ant.speed;
                    ant.y += Math.sin(ant.angle) * ant.speed;

                    const distToCenter = Math.sqrt((ant.x - CANVAS_WIDTH / 2) ** 2 + (ant.y - CANVAS_HEIGHT / 2) ** 2);
                    if (distToCenter < GUN_RADIUS) {
                        ants.current.splice(i, 1);
                        setLives(prevLives => prevLives - 1);
                    } else {
                        drawAnt(ctx, ant);
                    }
                }

                // Update, draw, and check collision for bullets
                for (let i = bullets.current.length - 1; i >= 0; i--) {
                    const bullet = bullets.current[i];
                    bullet.x += Math.cos(bullet.angle) * bullet.speed;
                    bullet.y += Math.sin(bullet.angle) * bullet.speed;
                    
                    let bulletRemoved = false;

                    // Check for collision with ants
                    for (let j = ants.current.length - 1; j >= 0; j--) {
                        const ant = ants.current[j];
                        const distance = Math.sqrt((bullet.x - ant.x)**2 + (bullet.y - ant.y)**2);

                        if (distance < bullet.radius + ant.radius) {
                            const newSplat: Splat = {
                                x: ant.x,
                                y: ant.y,
                                radius: SPLAT_RADIUS,
                                creationTime: Date.now(),
                                shape: Array.from({length: 8}, () => ({
                                    radius: SPLAT_RADIUS * (0.5 + Math.random() * 0.5),
                                    angle: Math.random() * Math.PI * 2
                                }))
                            };
                            splats.current.push(newSplat);
                            
                            ants.current.splice(j, 1);
                            bullets.current.splice(i, 1);
                            bulletRemoved = true;
                            setScore(prev => prev + SCORE_PER_ANT);
                            break; 
                        }
                    }

                    if (bulletRemoved) continue;

                    if (bullet.x < 0 || bullet.x > CANVAS_WIDTH || bullet.y < 0 || bullet.y > CANVAS_HEIGHT) {
                        bullets.current.splice(i, 1);
                    } else {
                        drawBullet(ctx, bullet);
                    }
                }
                
                drawHUD(ctx);
                
                if (lives <= 0) {
                    setGameState(GameState.GameOver);
                }

            } else {
                // Draw static elements for non-playing states
                ants.current.forEach(ant => drawAnt(ctx, ant));
                splats.current.forEach(splat => drawSplat(ctx, splat));
                bullets.current.forEach(bullet => drawBullet(ctx, bullet));
                drawHUD(ctx);

                if (gameState === GameState.Start) {
                    drawTextScreen(ctx, "Ant Annihilator", "Click to Start");
                } else if (gameState === GameState.GameOver) {
                    drawTextScreen(ctx, "GAME OVER", "Click to Play Again", score);
                }
            }
            
            animationFrameId.current = requestAnimationFrame(gameLoop);
        };

        animationFrameId.current = requestAnimationFrame(gameLoop);
        canvas.addEventListener('mousedown', handleCanvasClick);
        canvas.addEventListener('mousemove', handleMouseMove);

        return () => {
            cancelAnimationFrame(animationFrameId.current);
            canvas.removeEventListener('mousedown', handleCanvasClick);
            canvas.removeEventListener('mousemove', handleMouseMove);
        };
    }, [gameState, score, lives, handleCanvasClick, handleMouseMove]);

    return (
        <div className="bg-gray-800 min-h-screen flex items-center justify-center p-4">
            <div className="text-center">
                <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 font-mono">Ant Annihilator</h1>
                <canvas 
                    ref={canvasRef}
                    width={CANVAS_WIDTH}
                    height={CANVAS_HEIGHT}
                    className="border-4 border-gray-900 rounded-lg shadow-2xl cursor-crosshair"
                />
            </div>
        </div>
    );
};

export default App;
