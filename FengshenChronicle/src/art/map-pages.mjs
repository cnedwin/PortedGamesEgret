// Keep the terrain and depth-sorted obstacle pages identical in both rendering paths.
export function* mapPages(landscape, id, map, canvas) {
  const ground = canvas(map.width, map.height);
  landscape.paintGround(ground.getContext('2d'), id, map);
  yield { image: ground, width: ground.width, height: ground.height };
  for (const [i, obstacle] of map.obstacles.entries()) {
    const {width, height, kind} = obstacle;
    const extra = kind === 'tree' ? Math.max(130, height) : 100;
    const image = canvas(width + 100, height + extra + 40);
    const pivotX = image.width / 2, pivotY = image.height - 22;
    const context = image.getContext('2d');
    context.translate(pivotX, pivotY);
    landscape.paintStructure(context, kind, width, height, i, id);
    yield { image, x: obstacle.x + width / 2, y: obstacle.y + height, pivotX, pivotY, kind };
  }
}
