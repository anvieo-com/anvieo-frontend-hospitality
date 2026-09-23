import React, { useState } from 'react';
import { useSpring, animated } from 'react-spring';

const AnimatedBox = () => {
  const [isHovering, setIsHovering] = useState(false);

  // Menggunakan useSpring untuk mendefinisikan nilai animasi
  const props = useSpring({
    from: { opacity: 0, transform: 'translateY(0px)' },
    to: {
      opacity: isHovering ? 1 : 0.5,
      transform: isHovering ? 'translateY(-50px) scale(1.2)' : 'translateY(0px) scale(1)',
      backgroundColor: isHovering ? '#4CAF50' : '#2196F3',
    },
    config: { tension: 260, friction: 26 } // Mengatur kurva animasi
  });

  return (
    <div 
      style={{ 
        width: '150px', 
        height: '150px', 
        cursor: 'pointer', 
        transition: 'background-color 0.3s' 
      }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <animated.div style={props}>
        {/* Konten di dalam kotak animasi */}
      </animated.div>
    </div>
  );
};

export default AnimatedBox;