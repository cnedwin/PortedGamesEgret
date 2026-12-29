// Each anchorage is composed in quay space. Heading rotates the ship against
// its skyline, pitch opens (or flattens) the water, halfHeight meters the shot.
// Skew is the difference between the line of sight and the quay normal.
export const berths = [
  // Quanzhou, Melaka, Nagasaki, Hội An
  [0.86, 0.135, 8.45, 0.04],
  [1.81, 0.155, 8, -0.06, 0.108, 0.269],
  [-1.19, 0.185, 8.4, 0.08],
  [0.57, 0.121, 7.8, 0.09],
  // Manila to Mozambique
  [1.06, 0.114, 8.7, 0.06],
  [-0.68, 0.183, 9.1, -0.06],
  [1.89, 0.165, 8.4, 0.08],
  [0.58, 0.111, 8.9, -0.07, 0.231],
  [-1.36, 0.14, 9.5, 0.09],
  [0.73, 0.184, 9.3, -0.07],
  [1.97, 0.111, 8.2, 0.07],
  [-0.82, 0.161, 8.4, -0.09],
  // Cape Town to Cartagena
  [1.92, 0.09, 9.7, 0.02, 0.108, 0.217],
  [-0.91, 0.157, 8.7, -0.07],
  [0.64, 0.137, 9.2, 0.09, 0.179],
  [1.27, 0.178, 8.2, -0.06],
  [-1.17, 0.159, 9, 0.06],
  [2.04, 0.113, 8.5, -0.07, 0.163],
  [0.59, 0.153, 8.5, 0.085, 0.177],
  [-0.77, 0.124, 8.8, 0.04, 0.16],
  // Salvador to Papeete
  [0.89, 0.11, 9.6, 0.06],
  [-1.33, 0.122, 10.15, -0.05],
  [1.78, 0.122, 9.3, 0.08],
  [0.63, 0.174, 8.4, -0.07],
  [-0.74, 0.148, 8.8, 0.04],
  [1.11, 0.133, 9.6, -0.05],
  [2.05, 0.181, 8.5, 0.07],
  [-1.04, 0.111, 9.4, -0.06],
].map(([heading, pitch, halfHeight, skew, elevation = 0.108, portraitPitch = 0.325]) => {
  const quay = heading - skew;
  return { heading, pitch, halfHeight, elevation, portraitPitch, quay, right: Math.cos(heading), back: Math.sin(heading) };
});

export function berthShift(aspect) {
  return Math.min(2.5, Math.max(-4.55, (aspect - 1) * 8.45));
}
