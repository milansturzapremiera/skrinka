import fs from 'node:fs/promises'
import sharp from 'sharp'

await fs.mkdir('public/models', { recursive: true })
const source = await fs.readFile('Skrinka.glb')
if (source.toString('utf8', 0, 4) !== 'glTF') throw new Error('Invalid GLB')
const jsonLength = source.readUInt32LE(12)
const gltf = JSON.parse(source.toString('utf8', 20, 20 + jsonLength))
const binary = source.subarray(28 + jsonLength)
const woodImage = gltf.images[1]
const woodView = gltf.bufferViews[woodImage.bufferView]
await sharp(binary.subarray(woodView.byteOffset || 0, (woodView.byteOffset || 0) + woodView.byteLength)).resize(160,160,{fit:'cover'}).jpeg({quality:85}).toFile('public/models/wood-swatch.jpg')
for (const material of gltf.materials || []) {
  // SketchUp exports wood as 50% metal. Wood and printed images are dielectrics.
  material.pbrMetallicRoughness.metallicFactor = 0
  material.pbrMetallicRoughness.roughnessFactor = material.name === 'DREVO' ? 0.62 : 0.8
  delete material.alphaMode
  delete material.extensions?.KHR_materials_pbrSpecularGlossiness
  if (material.extensions && !Object.keys(material.extensions).length) delete material.extensions
}
for (const field of ['extensionsUsed', 'extensionsRequired']) {
  if (gltf[field]) gltf[field] = gltf[field].filter(x => x !== 'KHR_materials_pbrSpecularGlossiness')
}
const encoded = Buffer.from(JSON.stringify(gltf))
const padded = Buffer.alloc(Math.ceil(encoded.length / 4) * 4, 0x20)
encoded.copy(padded)
const remainder = source.subarray(20 + jsonLength)
const header = Buffer.alloc(20)
header.write('glTF')
header.writeUInt32LE(2, 4)
header.writeUInt32LE(20 + padded.length + remainder.length, 8)
header.writeUInt32LE(padded.length, 12)
header.writeUInt32LE(0x4e4f534a, 16)
await fs.writeFile('public/models/skrinka.glb', Buffer.concat([header, padded, remainder]))
await fs.mkdir('public/icons', { recursive: true })
for (const [filename, px] of [['icon-192.png',192],['icon-512.png',512],['maskable-512.png',512],['apple-touch-icon.png',180]]) await sharp('public/icon.svg').resize(px,px).png().toFile(`public/icons/${filename}`)
console.log('Prepared supplied GLB, corrected dielectric materials, and generated PWA icons.')
