// Centre each borrowed table (including its four benches) on its blocked
// 2x2 footprint. The two exports have a half-tile horizontal registration
// difference but their event grids are identical.
export const innTables = [
  { x:19.5, z:17.5, source:[19.514,17.596], top:.89 },
  { x:19.5, z:22.5, source:[19.975,23.592], top:.925 },
  { x:24.5, z:22.5, source:[26.028,23.339], top:.925 },
];

// The four sitting poses face the tea. Offset the root slightly in front
// of the bench to allow for the hips sitting behind the root in this clip.
const benches = [
  [-.92, .21, Math.PI/2],
  [-.21,-.79, 0],
  [ .92,-.21,-Math.PI/2],
  [ .21, .79, Math.PI],
];

export function arrangeInnTables(scene, sceneId) {
  if (sceneId !== 61 && sceneId !== 1) return;
  const river = sceneId === 1;
  const seats = new Map();
  scene.traverse(node => {
    if (!node.name?.startsWith('Desk_03')) return;
    const [x,y,z] = node.position;
    const i = innTables.findIndex(({source}) => Math.abs(source[0]+(river ? .5 : 0)-x)<.02 && Math.abs(source[1]-z)<.02);
    if (i<0) return;
    const table = innTables[i];
    node.setPosition(table.x,y,table.z);
    const keys = river ? (i === 0 ? [3,4,5,6] : i === 1 ? [11,12,13,14] : [])
      : (i === 0 ? ['duan-yu'] : i === 2 ? ['patron-1','patron-3','patron-2','patron-4'] : []);
    keys.forEach((key,index) => {
      const [dx,dz,yaw] = benches[index];
      const position = [table.x+dx,river ? .008 : .084,table.z+dz];
      seats.set(river ? 'heluo-patron-'+key : key, {position,yaw});
    });
  });
  return person => {
    if (person.moving || person.pose !== 'sit') return;
    const seat = seats.get(person.key);
    // Keep the original grid authoritative for events that move or disappear.
    if (seat && Math.round(seat.position[0]) === person.x && Math.round(seat.position[2]) === person.y) return seat;
  };
}
