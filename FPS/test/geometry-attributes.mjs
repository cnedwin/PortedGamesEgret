// Read attributes in draw order so seam duplicates are compared with the exact
// source corner they replace, including the original component type and sign of zero.
export function triangleCorners({ data, itemSize }, indices) {
  const result = new data.constructor(indices.length * itemSize);
  for (let corner = 0; corner < indices.length; corner++) {
    const offset = indices[corner] * itemSize;
    for (let i = 0; i < itemSize; i++) result[corner * itemSize + i] = data[offset + i];
  }
  return result;
}
