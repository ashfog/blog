type Scene = { id: string; choices?: { to: string }[] };

// Longest distance from the entry keeps even rejoining paths moving to the right.
// The article schema guarantees a finite, connected DAG before render.
export function routeMap(scenes: Scene[]) {
  const incoming = new Map<string, string[]>(scenes.map(scene => [scene.id, []]));
  for (const scene of scenes) {
    for (const choice of scene.choices ?? []) incoming.get(choice.to)!.push(scene.id);
  }
  const levels = new Map<string, number>();
  function depth(id: string): number {
    if (!levels.has(id)) levels.set(id, Math.max(0, ...incoming.get(id)!.map(from => depth(from) + 1)));
    return levels.get(id)!;
  }
  const columns = scenes.map(scene => depth(scene.id));
  const last = Math.max(...columns);
  return scenes.map((scene, i) => {
    const column = columns[i];
    const siblings = scenes.filter(item => depth(item.id) === column);
    return {
      x: 48 + column * 604 / last,
      y: 18 + (siblings.indexOf(scene) + 1) * 144 / (siblings.length + 1)
    };
  });
}
