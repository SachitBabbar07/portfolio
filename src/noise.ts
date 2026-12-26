// A seamless noise field shared by the lighting pass and the drifting banks of mist.
export function cloudField() {
  const n = 256,
    data = new Float32Array(n * n)
  let seed = 117
  for (let size = 4; size <= n; size *= 2) {
    const g = new Float32Array(size * size)
    for (let i = 0; i < g.length; i++) {
      seed = (seed * 16807) % 2147483647
      g[i] = seed / 2147483647
    }
    const smooth = (t: number) => t * t * (3 - 2 * t)
    const blend = (a: number, b: number, t: number) => a + (b - a) * t
    for (let i = 0; i < n * n; i++) {
      const u = ((i % n) * size) / n,
        v = (Math.floor(i / n) * size) / n
      const x = Math.floor(u),
        y = Math.floor(v)
      const dx = smooth(u - x)
      const row = (k: number) => blend(g[k * size + x], g[k * size + ((x + 1) % size)], dx)
      data[i] += blend(row(y), row((y + 1) % size), smooth(v - y)) * (4 / size) ** 0.73
    }
  }
  return Uint8ClampedArray.from(data, (value) => 128 + (value - 1.2) * 265)
}
export function mistTile(field: Uint8ClampedArray, color: number[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(256, 256)
  field.forEach((v, i) => {
    const x = (i % 256) / 128 - 1,
      y = Math.floor(i / 256) / 128 - 1
    const gain = Math.max(0, 1 - x * x - y * y)
    img.data.set([color[0], color[1], color[2], v * gain * gain], i * 4)
  })
  ctx.putImageData(img, 0, 0)
  return canvas
}
