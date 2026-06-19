import React, { useEffect, useRef, useState } from 'react';

// Color Palette for Sprite Drawing
const PALETTE = {
  transparent: 'rgba(0,0,0,0)',
  skin: '#ffcca3',
  hair1: '#4a2c11',
  hair2: '#f0c243',
  hair3: '#8c1d1d',
  shirt1: '#1e3c72',
  shirt2: '#2a9d8f',
  shirt3: '#e76f51',
  pants: '#264653',
  shoes: '#1d1d1d',
  deskWood: '#a0522d',
  metal: '#7f8c8d',
  glowingGreen: '#39ff14',
  paper: '#f8f9fa',
  coffeeBrown: '#6f4e37',
  skyBlue: '#87ceeb',
  cloudWhite: '#ffffff',
  nightSky: '#1a1a2e',
  windowBorder: '#2c3e50',
  windowGlow: '#e0f7fa'
};

// 8x8 sprites defined as grids
const SPRITES = {
  worker: {
    stand: [
      "  HHHH  ",
      " HHHHHH ",
      "  SSSS  ",
      "  SSSS  ",
      " LLLLLL ",
      " LLLLLL ",
      " PPPPPP ",
      " F    F "
    ],
    walk1: [
      "  HHHH  ",
      " HHHHHH ",
      "  SSSS  ",
      "  SSSS  ",
      " LLLLLL ",
      " LLLLLL ",
      " PPPPPP ",
      "  F   F "
    ],
    walk2: [
      "  HHHH  ",
      " HHHHHH ",
      "  SSSS  ",
      "  SSSS  ",
      " LLLLLL ",
      " LLLLLL ",
      " PPPPPP ",
      " F   F  "
    ]
  },
  desk: [
    "  GGGG  ", // CRT glowing monitor screen
    " MMMMMMM", // CRT monitor body
    "   M    ", // Stand
    "DDDDDDDD", // Desk surface
    " D    D ", // Legs
    " D    D ",
    " D    D ",
    " D    D "
  ],
  coffeeMachine: [
    "MMMMMMMM",
    "M      M",
    "M  GG  M", // glowing indicators
    "M      M",
    "M  BB  M", // buttons
    "M      M",
    "M  CC  M", // coffee cup being filled
    "MMMMMMMM"
  ],
  printer: [
    " PPPPPP ",
    "PPPPPPPP",
    "P      P",
    "P G  R P", // Green/Red LED
    "P  WW  P", // Output slot with white paper
    "PPPPPPPP",
    "P      P",
    "P      P"
  ],
  serverRack: [
    "MMMMMMMM",
    "M E  Q M", // E: blinking red LED, Q: blinking green LED
    "M U  E M", // U: blinking blue LED
    "M Q  U M",
    "MMMMMMMM",
    "M E  Q M",
    "M U  E M",
    "MMMMMMMM"
  ],
  plant: [
    "  GGGG  ",
    " GGGGGG ",
    "GGGGGGGG",
    " GGGGGG ",
    "  DDDD  ", // D is wood brown
    "  DDDD  ",
    "  DDDD  ",
    "  DDDD  "
  ],
  waterCooler: [
    "  OOOO  ", // O is water blue
    " OOOOOO ",
    " OOOOOO ",
    "  OOOO  ",
    " MMMMMM ",
    " M G  M ",
    " M    M ",
    " MMMMMM "
  ]
};

const TAX_QUOTES = [
  "Did you know the Y2027 TFSA annual limit increased to R46,000?",
  "Calculating Section 6B medical aid credits... 33.3% for disability!",
  "Make sure to log your sandton trip. Current rate is R4.95/km!",
  "Retirement Annuity monetary cap is now R430,000. Big savings!",
  "SARS eFiling auto-assessments... better check the calculations first.",
  "Are you auditing my coffee consumption? It's deductible!",
  "Donations tax annual exemption increased to R150,000.",
  "Section 11F allows up to 27.5% of income to be deducted for RA.",
  "I am compiling my IRP5 form... this printer is so slow!",
  "Estate duty abatement is R3.5 million, portable to surviving spouse.",
  "We are secured with AES-256 local keys. Unseal the vault to see!",
  "Micro business turnover tax qualifies up to R2.3 million now."
];

export default function LandingPage({ onUnsealVault }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [selectedCharacter, setSelectedCharacter] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false; // Keep it crisp pixelated!

    // Handle resizing
    let width = 800;
    let height = 450;
    const handleResize = () => {
      if (containerRef.current) {
        width = containerRef.current.clientWidth;
        height = containerRef.current.clientHeight || 450;
        canvas.width = width;
        canvas.height = height;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    // Initial interactive characters
    const characters = [
      {
        id: 1,
        name: 'David',
        x: 100,
        y: 320,
        targetX: 100,
        speed: 1.2,
        hairColor: PALETTE.hair1,
        shirtColor: PALETTE.shirt1,
        quote: "Unseal the tax vault to audit your return!",
        speechTimer: 200,
        actionState: 'idle',
        actionTimer: 0,
        walkCycle: 0
      },
      {
        id: 2,
        name: 'Faith',
        x: 320,
        y: 320,
        targetX: 600,
        speed: 1.0,
        hairColor: PALETTE.hair2,
        shirtColor: PALETTE.shirt2,
        quote: "Don't forget to log your travel. Deemed cost scale has increased by 15%!",
        speechTimer: 0,
        actionState: 'wandering',
        actionTimer: 0,
        walkCycle: 0
      },
      {
        id: 3,
        name: 'Roy',
        x: 580,
        y: 320,
        targetX: 580,
        speed: 0.8,
        hairColor: PALETTE.hair3,
        shirtColor: PALETTE.shirt3,
        quote: "Printing my financial reports... I hope my RA deduction matches the new R430k cap.",
        speechTimer: 0,
        actionState: 'idle',
        actionTimer: 0,
        walkCycle: 0
      },
      {
        id: 4,
        name: 'Sarah',
        x: 280,
        y: 320,
        targetX: 280,
        speed: 0.9,
        hairColor: PALETTE.hair2,
        shirtColor: '#8e44ad', // purple
        quote: "Auditing community of property splits. Passive income must be divided 50/50!",
        speechTimer: 0,
        actionState: 'idle',
        actionTimer: 80,
        walkCycle: 0
      },
      {
        id: 5,
        name: 'Thabo',
        x: 200,
        y: 320,
        targetX: 230,
        speed: 1.1,
        hairColor: PALETTE.hair1,
        shirtColor: '#2c3e50', // dark slate
        quote: "Blinking lights on the tax server indicate optimal encryption pathways.",
        speechTimer: 0,
        actionState: 'wandering',
        actionTimer: 0,
        walkCycle: 0
      },
      {
        id: 6,
        name: 'Zoe',
        x: 640,
        y: 320,
        targetX: 640,
        speed: 1.0,
        hairColor: '#e67e22', // orange/ginger
        shirtColor: '#27ae60', // green
        quote: "Refilling water. Hydro-balance optimizes ITR12 compilation accuracy!",
        speechTimer: 0,
        actionState: 'idle',
        actionTimer: 50,
        walkCycle: 0
      },
      {
        id: 7,
        name: 'Bruce',
        x: 50,
        y: 320,
        targetX: 700,
        speed: 0.6,
        hairColor: '#bdc3c7', // grey
        shirtColor: '#c0392b', // red suit
        quote: "Keep working team! Section 6B medical aid rebates need 100% precision audit.",
        speechTimer: 0,
        actionState: 'wandering',
        actionTimer: 0,
        walkCycle: 0
      }
    ];

    // Simple clouds
    const clouds = [
      { x: 100, y: 50, speed: 0.2, size: 1.5 },
      { x: 450, y: 80, speed: 0.15, size: 2.0 },
      { x: 750, y: 40, speed: 0.25, size: 1.2 }
    ];

    // Printer paper output height
    let printPaperHeight = 0;
    let coffeeLevel = 0;
    const floorY = 320;

    // Helper to draw a procedural 8x8 sprite grid
    const drawSprite = (spriteGrid, startX, startY, pixelScale, overrides = {}) => {
      const rows = spriteGrid.length;
      const cols = spriteGrid[0].length;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const char = spriteGrid[r][c];
          let color = PALETTE.transparent;

          if (char === 'H') color = overrides.hair || PALETTE.hair1;
          else if (char === 'S') color = PALETTE.skin;
          else if (char === 'L') color = overrides.shirt || PALETTE.shirt1;
          else if (char === 'P') color = PALETTE.pants;
          else if (char === 'F') color = PALETTE.shoes;
          else if (char === 'D') color = PALETTE.deskWood;
          else if (char === 'M') color = PALETTE.metal;
          else if (char === 'G') color = PALETTE.glowingGreen;
          else if (char === 'B') color = '#e76f51'; // red button
          else if (char === 'W') color = PALETTE.paper;
          else if (char === 'C') color = coffeeLevel > 0 ? PALETTE.coffeeBrown : PALETTE.transparent;
          else if (char === 'E') color = Math.floor(Date.now() / 300) % 2 === 0 ? '#ef4444' : '#330505'; // blinking red LED
          else if (char === 'U') color = Math.floor(Date.now() / 400) % 2 === 0 ? '#3b82f6' : '#050533'; // blinking blue LED
          else if (char === 'Q') color = Math.floor(Date.now() / 250) % 2 === 0 ? '#10b981' : '#052205'; // blinking green LED
          else if (char === 'O') color = '#3a86c8'; // water bottle blue

          if (color !== PALETTE.transparent) {
            ctx.fillStyle = color;
            ctx.fillRect(
              Math.floor(startX + c * pixelScale),
              Math.floor(startY + r * pixelScale),
              pixelScale,
              pixelScale
            );
          }
        }
      }
    };

    // Draw speech bubble
    const drawSpeechBubble = (text, charX, charY) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = 'hsl(36, 100%, 55%)'; // accent-red
      ctx.lineWidth = 2;

      const padding = 10;
      ctx.font = '11px "Outfit", Courier, monospace';
      const textWidth = ctx.measureText(text).width;
      const bubbleWidth = Math.max(120, textWidth + padding * 2);
      const bubbleHeight = 40;
      
      const x = Math.min(width - bubbleWidth - 10, Math.max(10, charX - bubbleWidth / 2));
      const y = charY - 70;

      // Draw bubble rect
      ctx.beginPath();
      ctx.roundRect(x, y, bubbleWidth, bubbleHeight, 8);
      ctx.fill();
      ctx.stroke();

      // Triangle pointer
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.beginPath();
      ctx.moveTo(charX - 8, y + bubbleHeight);
      ctx.lineTo(charX + 8, y + bubbleHeight);
      ctx.lineTo(charX, y + bubbleHeight + 10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(charX - 8, y + bubbleHeight);
      ctx.lineTo(charX, y + bubbleHeight + 10);
      ctx.lineTo(charX + 8, y + bubbleHeight);
      ctx.strokeStyle = 'hsl(36, 100%, 55%)';
      ctx.stroke();

      // Draw text
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(text, x + padding, y + 24);
    };

    // Animation Loop
    let animationId;
    const tick = () => {
      // Background base
      ctx.fillStyle = '#0f172a'; // Deep slate dark mode
      ctx.fillRect(0, 0, width, height);

      // --- WINDOW VIEW (SKY & SKYLINE) ---
      const winX = 100;
      const winY = 40;
      const winW = width - 200;
      const winH = 200;

      // Draw Sky Backdrop
      const skyGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
      skyGrad.addColorStop(0, '#102a43'); // Night sky top
      skyGrad.addColorStop(1, '#243b55'); // Soft dawn/sunset bottom
      ctx.fillStyle = skyGrad;
      ctx.fillRect(winX, winY, winW, winH);

      // Draw Pixel Stars
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 20; i++) {
        const starX = winX + ((i * 37) % winW);
        const starY = winY + ((i * 13) % winH);
        ctx.fillRect(starX, starY, 2, 2);
      }

      // Draw Clouds
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      for (const cloud of clouds) {
        cloud.x += cloud.speed;
        if (cloud.x > winX + winW + 40) {
          cloud.x = winX - 80;
        }
        
        // Render blocky clouds
        const cx = Math.floor(cloud.x);
        const cy = cloud.y;
        const scale = 5 * cloud.size;
        ctx.fillRect(cx, cy, scale * 6, scale * 2);
        ctx.fillRect(cx + scale, cy - scale, scale * 4, scale);
        ctx.fillRect(cx + scale * 2, cy + scale * 2, scale * 3, scale);
      }

      // Draw Pixel Skyline Silhouette
      ctx.fillStyle = '#0b0f19'; // Very dark building color
      for (let i = 0; i < 8; i++) {
        const buildW = 40 + (i * 12) % 50;
        const buildH = 80 + (i * 29) % 80;
        const buildX = winX + (i * 65) % (winW - buildW);
        ctx.fillRect(buildX, winY + winH - buildH, buildW, buildH);

        // Little glowing windows on buildings
        ctx.fillStyle = 'rgba(220, 38, 38, 0.4)'; // soft corporate red windows

        for (let wx = buildX + 4; wx < buildX + buildW - 6; wx += 12) {
          for (let wy = winY + winH - buildH + 8; wy < winY + winH - 10; wy += 15) {
            if ((wx + wy) % 3 === 0) {
              ctx.fillRect(wx, wy, 4, 4);
            }
          }
        }
        ctx.fillStyle = '#0b0f19';
      }

      // Window frames (creates window partition look)
      ctx.fillStyle = PALETTE.windowBorder;
      ctx.fillRect(winX, winY, winW, 8); // top border
      ctx.fillRect(winX, winY + winH - 8, winW, 8); // bottom sill
      for (let x = winX; x <= winX + winW; x += winW / 4) {
        ctx.fillRect(x - 4, winY, 8, winH); // pillars
      }

      // --- OFFICE INTERIOR FLOOR ---
      ctx.fillStyle = '#1e293b'; // Slate floor
      ctx.fillRect(0, floorY, width, height - floorY);
      ctx.fillStyle = '#334155'; // Floor baseboard line
      ctx.fillRect(0, floorY, width, 6);

      // --- STATIONARY SPRITES ---
      // Potted Plant 1
      drawSprite(SPRITES.plant, 10, floorY - 32, 4);

      // Desks with Computers
      drawSprite(SPRITES.desk, 80, floorY - 32, 4);

      // Server Rack
      drawSprite(SPRITES.serverRack, 230, floorY - 32, 4);

      // Desks with Computers
      drawSprite(SPRITES.desk, 380, floorY - 32, 4);
      
      // Printer
      drawSprite(SPRITES.printer, 550, floorY - 32, 4);

      // Water Cooler
      drawSprite(SPRITES.waterCooler, 615, floorY - 32, 4);

      // Coffee Machine Station
      drawSprite(SPRITES.coffeeMachine, 680, floorY - 32, 4);

      // Potted Plant 2
      drawSprite(SPRITES.plant, 750, floorY - 32, 4);
      
      // Animated Paper feed
      if (printPaperHeight > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(560, floorY - 14, 12, printPaperHeight);
        printPaperHeight = Math.max(0, printPaperHeight - 0.05);
      }

      // Slowly increment coffee level if filling
      if (coffeeLevel > 0 && coffeeLevel < 6) {
        coffeeLevel += 0.05;
      }

      // --- ANIMATED CHARACTERS ---
      for (const char of characters) {
        // Wandering logic
        if (char.actionState === 'wandering') {
          const dx = char.targetX - char.x;
          if (Math.abs(dx) > 2) {
            char.x += Math.sign(dx) * char.speed;
            char.walkCycle += 0.15;
          } else {
            // Reached target, switch to random action
            char.actionState = 'idle';
            char.actionTimer = 60 + Math.random() * 120;
          }
        } else if (char.actionState === 'idle') {
          char.actionTimer--;
          if (char.actionTimer <= 0) {
            // Decide next action: wander, go print, get coffee, get water, check server
            const dice = Math.random();
            if (dice < 0.35) {
              char.actionState = 'wandering';
              char.targetX = 50 + Math.random() * (width - 150);
            } else if (dice < 0.5) {
              // Walk to coffee machine
              char.actionState = 'wandering';
              char.targetX = 680;
            } else if (dice < 0.65) {
              // Walk to printer
              char.actionState = 'wandering';
              char.targetX = 535;
            } else if (dice < 0.8) {
              // Walk to water cooler
              char.actionState = 'wandering';
              char.targetX = 600;
            } else {
              // Walk to server rack
              char.actionState = 'wandering';
              char.targetX = 215;
            }
          }
        }

        // Coffee Machine Trigger
        if (Math.abs(char.x - 680) < 10 && char.actionState === 'idle') {
          // Fill coffee cup!
          coffeeLevel = 0.1;
          char.quote = "Aha! Local coffee stimulates tax intelligence. 33.3% productivity boost.";
          char.speechTimer = 180;
        }

        // Printer Trigger
        if (Math.abs(char.x - 535) < 10 && char.actionState === 'idle' && printPaperHeight <= 0) {
          printPaperHeight = 10;
          char.quote = "Printed IRP5 compiled with 100% accuracy. Ready to link to eFiling.";
          char.speechTimer = 180;
        }

        // Water Cooler Trigger
        if (Math.abs(char.x - 600) < 10 && char.actionState === 'idle') {
          char.quote = "Cool clear water. Hydration is key to resolving double-taxation disputes.";
          char.speechTimer = 180;
        }

        // Server Rack Trigger
        if (Math.abs(char.x - 215) < 10 && char.actionState === 'idle') {
          char.quote = "Validating cryptographic signatures. SHA-256 integrity checks: 100% Secure.";
          char.speechTimer = 180;
        }

        // Speech timer reduction
        if (char.speechTimer > 0) char.speechTimer--;

        // Determine sprite stance based on movement
        const dx = char.targetX - char.x;
        let activeSprite = SPRITES.worker.stand;
        if (char.actionState === 'wandering' && Math.abs(dx) > 2) {
          activeSprite = Math.floor(char.walkCycle) % 2 === 0 ? SPRITES.worker.walk1 : SPRITES.worker.walk2;
        }

        // Render Character
        drawSprite(activeSprite, char.x, floorY - 32, 4, {
          hair: char.hairColor,
          shirt: char.shirtColor
        });

        // Speech bubble display
        if (char.speechTimer > 0) {
          drawSpeechBubble(char.quote, char.x + 16, floorY - 32);
        }
      }

      // Render Selected Indicator
      if (selectedCharacter) {
        const char = characters.find(c => c.id === selectedCharacter.id);
        if (char) {
          ctx.strokeStyle = 'hsl(36, 100%, 55%)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 2]);
          ctx.strokeRect(char.x - 4, floorY - 36, 40, 40);
          ctx.setLineDash([]);
        }
      }

      animationId = requestAnimationFrame(tick);
    };

    tick();

    // Canvas click handler
    const handleCanvasClick = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Check if character is clicked
      let clickedChar = null;
      for (const char of characters) {
        // Sprite bounds: width approx 32px, height 32px
        if (clickX >= char.x - 10 && clickX <= char.x + 42 && clickY >= floorY - 36 && clickY <= floorY + 10) {
          clickedChar = char;
          break;
        }
      }

      if (clickedChar) {
        // Stop character and make them talk
        clickedChar.actionState = 'idle';
        clickedChar.actionTimer = 150;
        clickedChar.speechTimer = 220;
        clickedChar.quote = TAX_QUOTES[Math.floor(Math.random() * TAX_QUOTES.length)];
        setSelectedCharacter(clickedChar);
      } else {
        setSelectedCharacter(null);
      }
    };

    canvas.addEventListener('click', handleCanvasClick);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      if (canvas) {
        canvas.removeEventListener('click', handleCanvasClick);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="retro-landing-container" style={{ position: 'relative', width: '100%', height: '80vh', minHeight: '520px', borderRadius: '16px', overflow: 'hidden', border: '3px solid rgba(255,255,255,0.06)', backgroundColor: '#0f172a', marginBottom: '30px' }}>
      
      {/* Canvas */}
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />

      {/* CRT Overlay scanlines */}
      <div className="crt-overlay" style={{ pointerEvents: 'none', position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))', backgroundSize: '100% 4px, 6px 100%', opacity: 0.15 }} />

      {/* HUD Glassmorphic card overlay */}
      <div className="retro-hud-card" style={{
        position: 'absolute',
        top: '30px',
        right: '30px',
        maxWidth: '360px',
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(12px)',
        border: '2px solid hsl(36, 100%, 55%)',
        borderRadius: '12px',
        padding: '24px',
        color: '#ffffff',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
        zIndex: 10,
        fontFamily: '"Outfit", sans-serif'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'hsl(36, 100%, 55%)' }}>
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span style={{ fontSize: '0.8rem', letterSpacing: '2px', textTransform: 'uppercase', color: 'hsl(36, 100%, 55%)', fontWeight: 'bold' }}>Secure Node</span>
        </div>

        <h1 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', marginBottom: '8px', lineHeight: 1.2 }}>
          EasyTax<span style={{ color: 'hsl(36, 100%, 55%)' }}>SA</span>
        </h1>
        <p style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '20px', lineHeight: 1.5 }}>
          The South African Revenue Service (SARS) Tax Engine. Audited with 100% precision for the 2025/26 and 2026/27 tax years.
        </p>

        <div style={{ padding: '12px', backgroundColor: 'rgba(255, 255, 255, 0.03)', borderRadius: '8px', fontSize: '0.75rem', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '6px', borderLeft: '3px solid hsl(142, 70%, 50%)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Active Cryptography:</span>
            <span style={{ color: '#4ade80' }}>AES-256 GCM</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>SARS Shared Protocol:</span>
            <span style={{ color: '#4ade80' }}>v4.2 Connected</span>
          </div>
        </div>

        <button 
          onClick={onUnsealVault}
          className="btn btn-primary" 
          style={{ width: '100%', padding: '12px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 0 15px rgba(240, 194, 67, 0.3)' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          Unseal Tax Vault
        </button>

        {selectedCharacter && (
          <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '15px', animation: 'fadeIn 0.3s' }}>
            <span style={{ fontSize: '0.7rem', color: 'hsl(36, 100%, 55%)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Selected Inspector</span>
            <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '6px' }}>{selectedCharacter.name}</strong>
            <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)', fontStyle: 'italic', margin: 0 }}>
              "{selectedCharacter.quote}"
            </p>
          </div>
        )}
      </div>

      {/* Floating retro helper */}
      <div style={{ position: 'absolute', bottom: '15px', left: '20px', fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.4)', zIndex: 5, fontFamily: 'monospace' }}>
        👾 Click on pixel inspectors to query tax regulations
      </div>
    </div>
  );
}
