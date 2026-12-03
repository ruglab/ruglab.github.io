export function insideRug(u, v, shape = 'rectangle') {
  if (u < 0 || v < 0 || u > 1 || v > 1) return false;
  const x = Math.abs(u * 2 - 1), y = Math.abs(v * 2 - 1);
  if (shape === 'round' || shape === 'oval') return x * x + y * y <= 1;
  if (shape === 'octagon') return x + y <= 1.55;
  return true;
}

export function rugOutline(shape, samples = 96) {
  if (shape === 'round' || shape === 'oval') return Array.from({length:samples}, (_,i) => {
    const a = i / samples * Math.PI * 2;
    return {x:0.5 + Math.cos(a)*0.5, y:0.5 + Math.sin(a)*0.5};
  });
  if (shape === 'octagon') return [{x:.225,y:0},{x:.775,y:0},{x:1,y:.225},{x:1,y:.775},{x:.775,y:1},{x:.225,y:1},{x:0,y:.775},{x:0,y:.225}];
  return [{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
}
