import React, { useState, useEffect, useRef } from 'react';

export default function AnimatedCounter({ value, className = '', isRefund = true }) {
  const [displayValue, setDisplayValue] = useState(value);
  const [pulse, setPulse] = useState(false);
  const [pulseColor, setPulseColor] = useState('text-zinc-100'); // default
  
  const previousValueRef = useRef(value);
  const animationFrameRef = useRef(null);

  useEffect(() => {
    const startVal = previousValueRef.current;
    const endVal = value;
    
    if (startVal === endVal) return;

    // Detect direction of change to determine flash color
    // If it's a refund and it increased -> green (good)
    // If it's a refund and it decreased -> red (less refund)
    // If it's owed and it increased -> red (worse liability)
    // If it's owed and it decreased -> green (less liability)
    const isIncrease = endVal > startVal;
    if (isRefund) {
      setPulseColor(isIncrease ? 'text-emerald-400 font-bold drop-shadow-[0_0_8px_rgba(74,222,128,0.3)]' : 'text-red-500 font-bold');
    } else {
      setPulseColor(isIncrease ? 'text-red-500 font-bold' : 'text-emerald-400 font-bold drop-shadow-[0_0_8px_rgba(74,222,128,0.3)]');
    }

    setPulse(true);

    const duration = 500; // ms
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing out quadratic
      const easeProgress = progress * (2 - progress);
      const currentVal = startVal + (endVal - startVal) * easeProgress;
      
      setDisplayValue(currentVal);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayValue(endVal);
        previousValueRef.current = endVal;
        
        // Timeout to turn off color pulse glow
        setTimeout(() => {
          setPulse(false);
        }, 800);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [value, isRefund]);

  // Clean format ZAR
  const formatted = Math.abs(Math.round(displayValue)).toLocaleString('en-US');

  return (
    <span 
      className={`transition-all duration-300 font-mono ${className} ${
        pulse ? pulseColor : isRefund ? 'text-emerald-400' : 'text-red-500'
      }`}
    >
      R {formatted}
    </span>
  );
}
