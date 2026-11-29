// Deterministic, macroscopic model of nuclear pasta geometries (not nuclear dynamics).
export type PastaShape = 'gnocchi' | 'spaghetti' | 'lasagna';
export type PastaState = 'idle' | 'dropping' | 'failed' | 'ready' | 'completed';
export const PASTA_SHAPES: readonly PastaShape[] = ['gnocchi','spaghetti','lasagna'];
export const PASTA_PIT = { left:1152, right:1664, top:598, base:694 } as const;
export const PASTA_STACK_LAYERS = 4;
export const PASTA_LAYER_HEIGHT = 24;
export const PASTA_LAYER_DELAY_MS = 450;
export const PASTA_FEEDBACK = ['Clumps leave gaps and an uneven surface. Try another shape.', 'Rods pile unevenly in this model. Try another shape.'] as const;
export type PastaPiece = { x:number; y:number; angle:number; width:number; height:number; delay:number };
export function canStartPasta(state:PastaState) { return state==='idle'||state==='failed'; }
export function pastaOutcome(shape:PastaShape):PastaState { return shape==='lasagna'?'ready':'failed'; }
export function canCompletePasta(state:PastaState, grounded:boolean, x:number) { return state==='ready'&&grounded&&x>PASTA_PIT.right+30; }
export function pastaLayout(shape:PastaShape):PastaPiece[] {
  const {left,right,base}=PASTA_PIT;
  if(shape==='lasagna') return Array.from({length:PASTA_STACK_LAYERS},(_,i)=>({x:(left+right)/2,y:base-(i+.5)*PASTA_LAYER_HEIGHT,angle:0,width:right-left,height:PASTA_LAYER_HEIGHT,delay:i*PASTA_LAYER_DELAY_MS}));
  if(shape==='gnocchi') return Array.from({length:26},(_,i)=>{
    const row=i<14?0:1, col=row?i-14:i;
    return {x:left+32+col*34+row*16,y:base-12-row*24-(col%3)*2,angle:0,width:24,height:24,delay:Math.floor(i/3)*130};
  });
  return Array.from({length:18},(_,i)=>{
    const row=Math.floor(i/9),col=i%9;
    return {x:left+38+col*54+(row?8:-4),y:base-24-row*24-(col%3)*2,angle:[-24,18,-12,30,-18,12][i%6],width:58,height:10,delay:Math.floor(i/2)*130};
  });
}
