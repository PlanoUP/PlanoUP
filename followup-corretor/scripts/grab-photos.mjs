// Temporário: baixa fotos do Pexels (licença livre) durante o build e expõe em base64 para conferência.
import { mkdirSync, writeFileSync } from 'node:fs'
const PHOTOS = {
  'casa-fachada': 2102587,
  'casa-sala': 1571460,
  'casa-cozinha': 1080721,
  'casa-quarto': 271624,
  'apto-predio': 19963723,
  'terreno': 15554147,
  'casa-noite': 106399,
  'casa-jardim': 259588,
}
mkdirSync('public/_grab', { recursive: true })
for (const [name, id] of Object.entries(PHOTOS)) {
  const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1100`
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 FollowupBuild' } })
    if (!res.ok) throw new Error(String(res.status))
    const buf = Buffer.from(await res.arrayBuffer())
    writeFileSync(`public/_grab/${name}.txt`, buf.toString('base64'))
    console.log('ok', name, buf.length)
  } catch (e) {
    console.log('fail', name, String(e))
  }
}
