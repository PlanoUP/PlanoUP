import { bootDemoFromUrl } from './mode'

// Importado antes de tudo em main.tsx: o roteador lê o endereço quando é criado, então a troca
// `/demo` → `/dashboard` precisa acontecer antes.
bootDemoFromUrl()
