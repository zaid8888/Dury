// Store catalog paths without a host prefix. Apply Vite's base only at the browser boundary.
const base=import.meta.env.BASE_URL.replace(/\/$/,'')

export function appPath(path:string){
  return path.startsWith('/')&&!path.startsWith('//')?base+path:path
}

export function currentRoute(){
  const path=window.location.pathname
  const relative=path.startsWith(base+'/')?path.slice(base.length):'/'
  return relative.replace(/\/+$/,'')||'/'
}
