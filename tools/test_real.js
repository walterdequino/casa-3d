// Check only: drive the controls like a user. MODE comes from the URL hash so one build gives several shots.
// The viewer remembers its state between loads, so every mode but 'keep' starts from Reset.
// 'keep' touches nothing: run it right after another mode to see that mode's view restored.
const $id = id => document.getElementById(id);
const state = () => ['real', 'roof', 'tags'].map(id => +$id(id).checked).join('');
const mode = location.hash.slice(1);
console.log('RESTORED', state(), localStorage.getItem('casa-3d:view'));

if (mode !== 'keep') {
  $id('reset').click();
  $id('real').click();
  const afterReal = state();                       // realistic on -> roof on, tags off
  $id('roof').click();
  const afterRoof = state();                       // roof independently off
  $id('reset').click();
  const afterReset = state();
  console.log('CHECK real', afterReal, 'roofOff', afterRoof, 'reset', afterReset,
    afterReal === '110' && afterRoof === '100' && afterReset === '001' ? 'PASS' : 'FAIL');
}

if (mode === 'roof') $id('roof').click();
if (mode.startsWith('real')) $id('real').click();
if (mode === 'realopen') $id('roof').click();
if (mode === 'realeye') $id('vEye').click();
if (mode === 'realcar') {                          // pan to the carport with the arrow keys, then zoom in
  const key = (code, n) => { for (let i = 0; i < n; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code })); };
  key('ArrowRight', 50); key('ArrowDown', 27);
  for (let i = 0; i < 16; i++) $id('view').dispatchEvent(new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true }));
}
if (mode.startsWith('at=')) {                      // #at=camX,camY,camZ,targetX,targetY,targetZ,roof[,night] (world metres): realistic view
  const v = mode.slice(3).split(',').map(Number);  // from that spot; stored as the remembered view, then reloaded as #keep
  localStorage.setItem('casa-3d:view', JSON.stringify({ pos: v.slice(0, 3), target: v.slice(3, 6), real: true, roof: v[6] === 1, tags: false, night: v[7] === 1 }));
  location.hash = 'keep';
  location.reload();
}
if (mode === 'realfar' || mode === 'realnear') {
  const c = $id('view');
  for (let i = 0; i < (mode === 'realfar' ? 14 : 9); i++) c.dispatchEvent(new WheelEvent('wheel', { deltaY: mode === 'realfar' ? 120 : -120, bubbles: true, cancelable: true }));
}
