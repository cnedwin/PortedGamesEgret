// Local +X points down the shot trail. Models and particles read the same
// coordinates, including the original level of a shot still in flight.
const sockets = {
  crossbow: [{reach:14,height:35}, {reach:16,height:40}, {reach:18,height:45}],
  trebuchet: [{reach:5,height:35}, {reach:5,height:39}, {reach:5,height:43}],
  fire: [{reach:0,height:32}, {reach:0,height:36}, {reach:0,height:40}],
  gong: [{reach:0,height:19}, {reach:0,height:22}, {reach:0,height:25}]
};

export function towerSocket(kind,level) {
  return sockets[kind][level];
}
