import {PROJECT_URL} from './config.js'
const storageKey='qehwa.session:'+new URL('./',import.meta.url).pathname+':'+PROJECT_URL
export const hasSession=()=>Boolean(localStorage.getItem(storageKey))
export async function apiFetch(path,options={}){
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(PROJECT_URL))throw Error('Set your Supabase Project URL in docs/config.js first.')
 const token=localStorage.getItem(storageKey), headers=new Headers(options.headers)
 if(token)headers.set('x-cafe-session',token)
 let response
 try{response=await fetch(PROJECT_URL.replace(/\/$/,'')+'/functions/v1/cafe/'+path,{...options,headers,credentials:'omit',cache:'no-store'})}catch{throw Error('Cannot reach the café. Check the connection and CAFE_ORIGIN in Supabase.')}
 let data;try{data=await response.json()}catch{throw Error('The café function did not return JSON. Check its name and deployment.')}
 if(response.status===401&&!data.guest)throw Error('Supabase rejected the request. Check the café function’s JWT verification setting.')
 if(data.session==='deleted'||(data.guest&&response.status===401&&token===localStorage.getItem(storageKey)))localStorage.removeItem(storageKey)
 else if(data.session)localStorage.setItem(storageKey,data.session)
 return {ok:response.ok,status:response.status,json:async()=>data}
}
