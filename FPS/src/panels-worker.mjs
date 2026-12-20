import { buildPanels } from './panel-layout.mjs';
import { packPanel, unpackPanel } from './panel-data.mjs';

self.onmessage = ({ data: { role, source, normals } }) => {
  const materials = normals.map(normalMap => ({ normalMap }));
  const transfers = new Set(), result = [];
  for (const [key, mesh] of buildPanels(role, unpackPanel(source, materials)))
    result.push([key, packPanel(mesh, materials, transfers)]);
  self.postMessage(result, [...transfers]);
};
