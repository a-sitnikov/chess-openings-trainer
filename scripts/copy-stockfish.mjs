import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'node_modules', 'stockfish', 'bin')
const dest = join(root, 'public', 'stockfish')
const name = 'stockfish-19-lite-single'

mkdirSync(dest, { recursive: true })
copyFileSync(join(src, `${name}.js`), join(dest, `${name}.js`))
copyFileSync(join(src, `${name}.wasm`), join(dest, `${name}.wasm`))
