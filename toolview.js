// A single chapter opened inside one study tool (mind map, 3D model or diagram) — nothing else on the page.
export async function render(root, [kind, sid, cid], params) {
  const C = await import('./chapter.js');
  return C.render(root, [sid, cid], { ...params, tool: kind });
}
